(() => {
  'use strict';

  const id='beanPhototropism';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const limit=48, step=4, playbackRate=6, doorSeconds=.86;
  const ease=x=>x*x*(3-2*x);
  let mounted=false, renderScene, ui, phase, hours, closing, saved=[];
  let playing=false, frame=0, lastTime=null, closingStarted=null;

  const css=document.createElement('style');
  css.textContent=`
    #lab[data-bean-phototropism] .surface{padding:6px;min-width:0}
    #lab[data-bean-phototropism] #drawing{display:block;width:100%;height:auto;max-height:75dvh;border-radius:12px;background:#e4f0eb}
    #lab[data-bean-phototropism] button{min-width:44px;min-height:44px}
    #lab[data-bean-phototropism] button:disabled{opacity:.46;cursor:not-allowed}
    .phg-controls{display:grid;gap:8px}
    .phg-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .phg-controls button:not(.touch-stepper button){
      margin:0;border:1px solid #bbd3cc;border-radius:10px;background:#eff7f3;color:#2a5757;padding:6px 9px;
      font-size:14px;line-height:1.25}
    .phg-controls button[data-phg-action=start],.phg-controls button[data-phg-action=play]{
      background:#185f57;color:#fff;border-color:#185f57;font-weight:700}
    .phg-time{padding:7px 9px;border:1px solid #d5e6de;background:#f7fbf8;border-radius:10px}
    .phg-time label{display:flex;justify-content:space-between;gap:8px;margin:0;color:#29544f;font-weight:720}
    .phg-time output{white-space:nowrap}
    .phg-note,.phg-summary{margin:0;padding:8px 10px;border-radius:9px;background:#e5f2eb;color:#245049;font-size:14px;line-height:1.4}
    .phg-summary{margin-top:8px}
    .phg-readings{margin:0;font-size:14px}
    .phg-readings div{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;padding:5px 0;border-bottom:1px solid #d8e8df}
    .phg-readings dd{margin:0;text-align:right;font-weight:720}
    .phg-results{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
    .phg-results caption{text-align:left;margin-bottom:4px;font-weight:700}
    .phg-results th,.phg-results td{padding:4px 3px;border:1px solid #d8e7df}
    @media(min-width:850px){#lab[data-bean-phototropism] .panel{grid-template-columns:minmax(0,1fr) minmax(265px,316px);gap:10px}}
  `;
  document.head.append(css);

  function observe(){
    const growth=hours/limit;
    const bend=60*ease(growth);
    const angle=Math.round(bend);
    return {time:Math.round(hours),growth,bend,angle,
      a:angle>0?'Cong về cửa sổ bên hông':'Thẳng đứng',
      b:'Thẳng đứng'};
  }

  function render(){
    const m=observe();
    const ready=phase==='ready';
    const closed=phase==='closing'?closing:ready&&hours<limit?1:0;
    const title=phase==='setup'?'Hai cây đậu sau một tuần ươm':phase==='closing'?'Đang đóng hai hộp':
      hours>=limit?'Mở hộp sau hai ngày':'Quan sát qua mặt cắt hộp kín';
    renderScene({growth:m.growth,bend:m.bend,closed,light:ready?(hours>=limit ? .65 : 1):0,
      phase:title,clock:ready?m.time+' giờ':'Chuẩn bị hai chậu như nhau'});
    const readings={a:ready?m.a+' · '+m.angle+'°':'—',b:ready?m.b+' · 0°':'—'};
    for(const key of ['a','b'])if(ui[key].textContent!==readings[key])ui[key].textContent=readings[key];
    const slider=String(Math.round(m.time/step)*step);
    if(ui.range.value!==slider)ui.range.value=slider;
    const time=m.time+' giờ';
    if(ui.time.value!==time)ui.time.value=time;
    ui.lower.disabled=!ready||playing||hours<=0;
    ui.higher.disabled=!ready||playing||hours>=limit;
    record.disabled=!ready||playing||saved.at(-1)?.time===m.time;
  }

  function updateControls(){
    ui.start.disabled=phase!=='setup';
    ui.range.disabled=phase!=='ready';
    ui.play.disabled=phase!=='ready';
    ui.play.textContent=playing?'Tạm dừng':hours>=limit?'Chạy lại':'Tua nhanh';
    ui.note.textContent=phase==='setup'?'Cây đã được ươm một tuần với điều kiện tương tự. Đóng cả hai hộp để bắt đầu.':
      phase==='closing'?'Hai nắp đang đóng. Ánh sáng sẽ đi vào qua các cửa sổ.':
      hours>=limit?'Đã đủ hai ngày. Quan sát ngọn hai cây khi mở hộp.':
      'Hộp được vẽ dạng mặt cắt để quan sát. Ánh sáng trong mô phỏng đi qua cửa sổ ở bên hông hoặc trên nóc.';
    render();
  }

  function stop(){
    cancelAnimationFrame(frame);
    playing=false;
    lastTime=null;
  }

  function closeDoors(now){
    if(!mounted||cur?.id!==id||phase!=='closing')return;
    if(closingStarted===null)closingStarted=now;
    const progress=Math.min(1,(now-closingStarted)/1000/doorSeconds);
    closing=ease(progress);
    if(progress===1){phase='ready';updateControls();return;}
    render();
    frame=requestAnimationFrame(closeDoors);
  }

  function tick(now){
    if(!mounted||cur?.id!==id||!playing)return;
    if(lastTime!==null)hours=Math.min(limit,hours+(now-lastTime)/1000*playbackRate);
    lastTime=now;
    if(hours>=limit){stop();updateControls();return;}
    render();
    frame=requestAnimationFrame(tick);
  }

  function togglePlay(){
    if(playing){
      stop();
      hours=Math.round(hours);
    }else{
      if(hours>=limit)hours=0;
      playing=true;
      frame=requestAnimationFrame(tick);
    }
    updateControls();
  }

  function setTime(value){
    stop();
    hours=Math.max(0,Math.min(limit,value));
    updateControls();
  }

  function reset(){
    stop();
    hours=0;
    closing=0;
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
    records.innerHTML=`<table class="phg-results"><caption>Hướng ngọn cây đậu</caption>
      <thead><tr><th scope="col">Giờ</th><th scope="col">Hộp A</th><th scope="col">Hộp B</th></tr></thead>
      <tbody>${saved.map(({time,a,b,angle})=>`<tr><td>${time}</td><td>${a} · ${angle}°</td><td>${b} · 0°</td></tr>`).join('')}</tbody></table>`;
    const {time,angle}=saved.at(-1);
    ui.summary.hidden=false;
    ui.summary.textContent=angle>0?
      'Sau '+time+' giờ, ngọn cây A cong về cửa sổ bên hông với góc nghiêng '+angle+'° trong mô phỏng. Ngọn cây B vươn thẳng về cửa sổ trên nóc.':
      'Ở mốc '+time+' giờ, hai ngọn đều gần thẳng đứng.';
  }

  function mountControls(){
    controls.innerHTML=`<div class="phg-controls">
      <button type="button" data-phg-action="start">Đóng hộp và chiếu sáng</button>
      <div class="phg-time">
        <label for="phg-time-range">Thời gian chiếu sáng <output for="phg-time-range">0 giờ</output></label>
        <div class="touch-stepper">
          <button type="button" data-phg-step="down" aria-label="Giảm 4 giờ">−</button>
          <input id="phg-time-range" type="range" min="0" max="${limit}" step="${step}" value="0">
          <button type="button" data-phg-step="up" aria-label="Tăng 4 giờ">+</button>
        </div>
      </div>
      <div class="phg-row">
        <button type="button" data-phg-action="play">Tua nhanh</button>
        <button type="button" data-phg-action="reset">Đặt lại lượt</button>
      </div>
      <p class="phg-note" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="phg-readings">
      <div><dt>Ngọn cây A</dt><dd data-phg-reading="a">—</dd></div>
      <div><dt>Ngọn cây B</dt><dd data-phg-reading="b">—</dd></div>
    </dl><p class="phg-summary" data-report-summary hidden></p>`;
    const q=selector=>controls.querySelector(selector);
    ui={
      start:q('[data-phg-action=start]'),range:$('phg-time-range'),time:q('output'),
      lower:q('[data-phg-step=down]'),higher:q('[data-phg-step=up]'),play:q('[data-phg-action=play]'),note:q('[role=status]'),
      a:readout.querySelector('[data-phg-reading=a]'),b:readout.querySelector('[data-phg-reading=b]'),
      summary:readout.querySelector('[data-report-summary]')
    };
    ui.start.onclick=()=>{
      phase='closing';
      closingStarted=null;
      updateControls();
      frame=requestAnimationFrame(closeDoors);
    };
    ui.play.onclick=togglePlay;
    q('[data-phg-action=reset]').onclick=reset;
    ui.range.oninput=()=>setTime(ui.range.valueAsNumber);
    ui.lower.onclick=()=>setTime(ui.range.valueAsNumber-step);
    ui.higher.onclick=()=>setTime(ui.range.valueAsNumber+step);
  }

  function clean(){
    if(!mounted)return;
    stop();
    mounted=false;
    delete lab.dataset.beanPhototropism;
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
    lab.dataset.beanPhototropism='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 1080 660');
    scene.setAttribute('aria-label','Hai chậu đậu trong hộp bìa, nhận ánh sáng từ cửa sổ bên hông hoặc trên nóc');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeBeanPhototropismScene(scene);
    mountControls();
    saved=[];
    record.textContent='Ghi quan sát';
    $('hint').textContent='Chỉ thay hướng chiếu sáng. Sau 48 giờ, so sánh hướng vươn của hai ngọn cây.';
    reset();
    showRecords();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(record.disabled)return;
    saved.push(observe());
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
