(() => {
  'use strict';

  const id='rootHydrotropism';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const limit=5, firstObservation=3, daysPerSecond=.65, wateringSeconds=1.2, liftSeconds=.74;
  const ease=t=>t*t*(3-2*t);
  const number=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
  let mounted=false, renderScene, ui, phase, days, waterSetup, lift, motion, saved=[];
  let playing=false, frame=0, lastTime=null, began=null;

  const css=document.createElement('style');
  css.textContent=`
    #lab[data-root-hydrotropism] .surface{padding:6px;min-width:0}
    #lab[data-root-hydrotropism] #drawing{display:block;width:100%;height:auto;max-height:75dvh;
      border-radius:12px;background:#e4f0eb}
    #lab[data-root-hydrotropism] button{min-width:44px;min-height:44px}
    #lab[data-root-hydrotropism] button:disabled{opacity:.47;cursor:not-allowed}
    .hyd-controls{display:grid;gap:8px}
    .hyd-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .hyd-controls button:not(.touch-stepper button){margin:0;border:1px solid #bbd3cb;border-radius:10px;
      background:#eef7f2;color:#275456;padding:6px 9px;font-size:14px;line-height:1.25}
    .hyd-controls button[data-hyd-action=start],.hyd-controls button[data-hyd-action=play]{
      background:#195f56;color:#fff;border-color:#195f56;font-weight:700}
    .hyd-time{padding:7px 9px;border:1px solid #d7e7e1;background:#f8fcf9;border-radius:10px}
    .hyd-time label{display:flex;justify-content:space-between;gap:8px;margin:0;color:#28574e;font-weight:720}
    .hyd-time output{white-space:nowrap}
    .hyd-note,.hyd-summary{margin:0;padding:8px 10px;border-radius:9px;background:#e4f2ec;color:#244e47;
      font-size:14px;line-height:1.4}
    .hyd-summary{margin-top:8px}
    .hyd-readings{margin:0;font-size:14px}
    .hyd-readings div{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;padding:5px 0;border-bottom:1px solid #d9e8e0}
    .hyd-readings dd{margin:0;text-align:right;font-weight:720}
    .hyd-results{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
    .hyd-results caption{text-align:left;margin-bottom:4px;font-weight:700}
    .hyd-results th,.hyd-results td{padding:4px 3px;border:1px solid #d8e7df}
    @media(min-width:850px){#lab[data-root-hydrotropism] .panel{grid-template-columns:minmax(0,1fr) minmax(265px,316px);gap:10px}}
  `;
  document.head.append(css);

  function observation(){
    const time=Math.floor(days*10+1e-8)/10;
    return {time,a:'Mọc chủ yếu xuống dưới',b:'Cong về phía cốc giấy'};
  }

  function render(){
    const ready=phase==='ready';
    const lifted=lift===1&&!motion;
    const m=observation();
    const dayPart=days-Math.floor(days);
    const water=ready ? .94-dayPart*.49 : waterSetup*.94;
    const rightMoisture=Math.sqrt(days/limit)*.83+.17;
    const observations=lifted?[m.a,m.b]:ready?['Độ ẩm gần đồng đều','Ẩm hơn ở gần cốc giấy']:['',''];
    const stage=phase==='setup'?'Chuẩn bị hai cây non':phase==='watering'?'Tưới đều A · Châm nước cốc B':
      lifted?'So sánh hướng mọc của rễ':motion==='up'?'Nhấc cây theo phương thẳng đứng':
      motion==='down'?'Đặt cây lại vào hộp':'Quan sát qua mặt cắt mùn cưa';
    renderScene({growth:days/limit,lift,water,moisture:{ready:ready?1:waterSetup,spread:rightMoisture},
      sprinkle:phase==='watering'?Math.sin(Math.PI*waterSetup)*.82:0,
      stage,clock:ready?number.format(m.time)+' ngày':'Hai hộp cùng chứa mùn cưa',observations});
    const values={a:lifted?m.a:'—',b:lifted?m.b:'—'};
    for(const key of ['a','b'])if(ui[key].textContent!==values[key])ui[key].textContent=values[key];
    const thumb=String(m.time);
    if(ui.range.value!==thumb)ui.range.value=thumb;
    const time=number.format(m.time)+' ngày';
    if(ui.time.value!==time)ui.time.value=time;
    const canAdjust=ready&&!motion&&lift===0&&!playing;
    ui.lower.disabled=!canAdjust||days<=0;
    ui.higher.disabled=!canAdjust||days>=limit;
    record.disabled=!lifted||saved.at(-1)?.time===m.time;
  }

  function updateControls(){
    const ready=phase==='ready'&&!motion;
    ui.start.disabled=phase!=='setup';
    ui.range.disabled=!ready||lift!==0;
    ui.play.disabled=!ready||lift!==0;
    ui.lift.disabled=!ready||playing||days<firstObservation;
    ui.lift.textContent=lift===1?'Đặt cây lại':'Gạt mùn cưa và nhấc cây';
    ui.play.textContent=playing?'Tạm dừng':days>=limit?'Chạy lại':'Tua nhanh';
    ui.note.textContent=phase==='setup'?'Tưới đều hộp A. Với hộp B, châm nước vào cốc giấy đặt cạnh cây.':
      phase==='watering'?'Nước đang thấm vào mùn cưa theo hai cách cấp nước.':
      lift===1?'So sánh rễ chính ở hai hộp rồi ghi quan sát.':
      motion==='up'?'Cây được nhấc thẳng lên để quan sát hướng mọc của rễ.':
      motion==='down'?'Đặt cây lại để tiếp tục theo dõi.':
      days>=firstObservation&&!playing?'Đã qua ít nhất 3 ngày. Gạt mùn cưa và nhấc thẳng cây để quan sát rễ.':
      'Mỗi ngày mô phỏng tưới đều A và châm cốc B. Chờ 3–5 ngày để quan sát rễ.';
    render();
  }

  function stop(){
    cancelAnimationFrame(frame);
    playing=false;
    lastTime=null;
  }

  function waterPlants(now){
    if(!mounted||cur?.id!==id||phase!=='watering')return;
    if(began===null)began=now;
    waterSetup=Math.min(1,(now-began)/1000/wateringSeconds);
    if(waterSetup===1){phase='ready';updateControls();return;}
    render();
    frame=requestAnimationFrame(waterPlants);
  }

  function grow(now){
    if(!mounted||cur?.id!==id||!playing)return;
    if(lastTime!==null)days=Math.min(limit,days+(now-lastTime)/1000*daysPerSecond);
    lastTime=now;
    if(days>=limit){stop();updateControls();return;}
    render();
    frame=requestAnimationFrame(grow);
  }

  function movePlant(now){
    if(!mounted||cur?.id!==id||!motion)return;
    if(began===null)began=now;
    const progress=Math.min(1,(now-began)/1000/liftSeconds);
    lift=motion==='up'?ease(progress):1-ease(progress);
    if(progress===1){motion=null;updateControls();return;}
    render();
    frame=requestAnimationFrame(movePlant);
  }

  function togglePlay(){
    if(playing){
      stop();
    }else{
      if(days>=limit)days=0;
      playing=true;
      frame=requestAnimationFrame(grow);
    }
    updateControls();
  }

  function setDay(value){
    stop();
    days=Math.max(0,Math.min(limit,value));
    updateControls();
  }

  function reset(){
    stop();
    days=0;
    lift=0;
    motion=null;
    waterSetup=0;
    phase='setup';
    updateControls();
  }

  function showRecords(){
    if(!saved.length){
      records.textContent='Chưa ghi kết quả đo.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="hyd-results"><caption>Hướng rễ khi nhấc cây</caption>
      <thead><tr><th scope="col">Ngày</th><th scope="col">Hộp A</th><th scope="col">Hộp B</th></tr></thead>
      <tbody>${saved.map(({time,a,b})=>`<tr><td>${number.format(time)}</td><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
    const {time}=saved.at(-1);
    ui.summary.hidden=false;
    ui.summary.textContent='Sau '+number.format(time)+' ngày, rễ chính ở hộp A chủ yếu mọc xuống dưới. Rễ ở hộp B cong về phía mùn cưa ẩm gần cốc giấy.';
  }

  function mountControls(){
    controls.innerHTML=`<div class="hyd-controls">
      <button type="button" data-hyd-action="start">Tưới A và châm nước cốc B</button>
      <div class="hyd-time">
        <label for="hyd-time-range">Thời gian sinh trưởng <output for="hyd-time-range">0 ngày</output></label>
        <div class="touch-stepper">
          <button type="button" data-hyd-step="down" aria-label="Giảm 1 ngày">−</button>
          <input id="hyd-time-range" type="range" min="0" max="${limit}" step="0.1" value="0">
          <button type="button" data-hyd-step="up" aria-label="Tăng 1 ngày">+</button>
        </div>
      </div>
      <div class="hyd-row">
        <button type="button" data-hyd-action="play">Tua nhanh</button>
        <button type="button" data-hyd-action="reset">Đặt lại lượt</button>
      </div>
      <button type="button" data-hyd-action="lift">Gạt mùn cưa và nhấc cây</button>
      <p class="hyd-note" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="hyd-readings">
      <div><dt>Rễ hộp A</dt><dd data-hyd-reading="a">—</dd></div>
      <div><dt>Rễ hộp B</dt><dd data-hyd-reading="b">—</dd></div>
    </dl><p class="hyd-summary" data-report-summary hidden></p>`;
    const q=selector=>controls.querySelector(selector);
    ui={
      start:q('[data-hyd-action=start]'),range:$('hyd-time-range'),time:q('output'),play:q('[data-hyd-action=play]'),
      lift:q('[data-hyd-action=lift]'),lower:q('[data-hyd-step=down]'),higher:q('[data-hyd-step=up]'),note:q('[role=status]'),
      a:readout.querySelector('[data-hyd-reading=a]'),b:readout.querySelector('[data-hyd-reading=b]'),
      summary:readout.querySelector('[data-report-summary]')
    };
    ui.start.onclick=()=>{
      phase='watering';
      began=null;
      updateControls();
      frame=requestAnimationFrame(waterPlants);
    };
    ui.lift.onclick=()=>{
      motion=lift===1?'down':'up';
      began=null;
      updateControls();
      frame=requestAnimationFrame(movePlant);
    };
    ui.play.onclick=togglePlay;
    q('[data-hyd-action=reset]').onclick=reset;
    ui.range.oninput=()=>setDay(ui.range.valueAsNumber);
    ui.lower.onclick=()=>setDay(ui.range.valueAsNumber-1);
    ui.higher.onclick=()=>setDay(ui.range.valueAsNumber+1);
  }

  function clean(){
    if(!mounted)return;
    stop();
    mounted=false;
    delete lab.dataset.rootHydrotropism;
    delete lab.dataset.labReportId;
    record.disabled=false;
    record.textContent=previous.recordLabel;
    scene.setAttribute('viewBox','0 0 640 420');
    if(previous.label===null)scene.removeAttribute('aria-label');
    else scene.setAttribute('aria-label',previous.label);
    renderScene=null;
    ui=null;
  }

  window.draw=function(){
    if(cur?.id!==id){clean();return previous.draw.apply(this,arguments);}
    if(mounted)return;
    mounted=true;
    lab.dataset.rootHydrotropism='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 1120 662');
    scene.setAttribute('aria-label','Hai cây non trong hộp mùn cưa. Hộp A tưới đều, hộp B có cốc giấy thấm nước ở một bên');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeRootHydrotropismScene(scene);
    mountControls();
    saved=[];
    record.textContent='Ghi quan sát';
    $('hint').textContent='Giữ điều kiện chăm sóc giống nhau. Đặt nguồn nước ở một bên hộp B rồi so sánh hướng mọc của rễ.';
    reset();
    showRecords();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(record.disabled)return;
    saved.push(observation());
    showRecords();
    render();
  };
  window.resetData=function(){
    if(cur?.id!==id)return previous.resetData.apply(this,arguments);
    saved=[];
    showRecords();
    render();
  };
})();
