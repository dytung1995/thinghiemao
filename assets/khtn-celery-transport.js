(() => {
  'use strict';

  const id='celeryWaterTransport';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const maxMinutes=60, stepMinutes=5, minutesPerSecond=8;
  const cuts={
    base:{name:'Gốc cuống',arrival:.12,scale:1.03},
    mid:{name:'Giữa cuống',arrival:.48,scale:.96},
    top:{name:'Gần lá',arrival:.67,scale:.87}
  };
  let mounted=false, renderScene, ui, minutes, lens, cut, observed, saved=[];
  let playing=false, frame=0, lastTime=null;
  const clamp=value=>Math.max(0,Math.min(1,value));

  const css=document.createElement('style');
  css.textContent=`
    #lab[data-celery-transport] .surface{padding:6px;min-width:0}
    #lab[data-celery-transport] #drawing{display:block;width:100%;height:auto;max-height:75dvh;
      border-radius:12px;background:#e7f1ea}
    #lab[data-celery-transport] button{min-width:44px;min-height:44px}
    #lab[data-celery-transport] button:disabled{opacity:.48;cursor:not-allowed}
    .cel-controls{display:grid;gap:8px}
    .cel-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .cel-cuts{grid-template-columns:repeat(3,minmax(0,1fr))}
    .cel-cuts[hidden]{display:none}
    .cel-row button{margin:0;border:1px solid #b8d2cc;border-radius:10px;padding:6px 8px;
      color:#245657;background:#edf7f3;font-size:14px;line-height:1.25}
    .cel-row button[aria-pressed=true],.cel-row [data-cel-play]{background:#185e58;color:#fff;border-color:#185e58}
    .cel-setting{padding:7px 9px;border:1px solid #d5e5e0;background:#f6fbf9;border-radius:10px}
    .cel-setting label{display:flex;justify-content:space-between;gap:6px;margin:0;font-weight:720;color:#305959}
    .cel-setting output{white-space:nowrap}
    .cel-status,.cel-summary{margin:0;padding:8px 10px;border-radius:9px;background:#e4f2ed;color:#24504b;
      font-size:14px;line-height:1.4}
    .cel-summary{margin-top:8px}
    .cel-readings{margin:0;font-size:14px}
    .cel-readings div{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;padding:5px 0;
      border-bottom:1px solid #d9e8e3}
    .cel-readings dd{margin:0;text-align:right;font-weight:700}
    [data-cel-reading="a"]{color:#922d43}
    [data-cel-reading="b"]{color:#165e79}
    .cel-table{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
    .cel-table caption{text-align:left;font-weight:700;margin-bottom:4px}
    .cel-table th,.cel-table td{padding:4px 3px;border:1px solid #d8e7e1}
    @media(min-width:850px){#lab[data-celery-transport] .panel{grid-template-columns:minmax(0,1fr) minmax(267px,314px);gap:10px}}
  `;
  document.head.append(css);

  function observation(){
    // The timing is illustrative. Both cups use the same advance model.
    const front=clamp(minutes/55);
    const staining=clamp((front-cuts[cut].arrival)*7.5);
    const cutColored=staining>.15;
    let place='';
    if(front>=.84)place='ở gân lá';
    else if(front>=.60)place='ở cuống và các nhánh';
    else if(front>=.44)place='ở giữa cuống';
    else if(front>=.10)place='ở gốc cuống';
    if(lens)place=cutColored?'ở các bó mạch':'';
    const label=lens?cuts[cut].name:'Cuống và lá';
    const key=[Math.round(minutes),lens?cut:'whole'].join('|');
    return {key,front,staining,place,label,time:Math.round(minutes),
      a:place?'Vệt đỏ '+place:'Chưa thấy vệt màu',
      b:place?'Vệt xanh '+place:'Chưa thấy vệt màu'};
  }

  function render(){
    const now=observation();
    renderScene({lens,cut:cuts[cut],front:now.front,staining:now.staining,clock:now.time+' phút'});
    for(const key of ['a','b'])if(ui[key].textContent!==now[key])ui[key].textContent=now[key];
    const inputValue=String(Math.round(now.time/stepMinutes)*stepMinutes);
    if(ui.range.value!==inputValue)ui.range.value=inputValue;
    const timeLabel=now.time+' phút';
    if(ui.time.value!==timeLabel)ui.time.value=timeLabel;
    ui.lower.disabled=playing||minutes<=0;
    ui.raise.disabled=playing||minutes>=maxMinutes;
    record.disabled=!observed||playing||saved.at(-1)?.key===now.key;
  }

  function updateControls(){
    ui.whole.setAttribute('aria-pressed',String(!lens));
    ui.lens.setAttribute('aria-pressed',String(lens));
    ui.cuts.hidden=!lens;
    for(const button of ui.cuts.querySelectorAll('[data-cel-cut]')){
      button.setAttribute('aria-pressed',String(button.dataset.celCut===cut));
    }
    ui.play.textContent=playing?'Tạm dừng':minutes>=maxMinutes?'Chạy lại':'Tua nhanh';
    ui.status.textContent=lens?
      'Chọn vị trí lát cắt và tìm các chấm màu ở phần mạch gỗ trong bó mạch.':
      'Theo dõi màu đi lên cuống và gân lá. So sánh ở 0, 30 và 60 phút.';
    render();
  }

  function stop(){
    cancelAnimationFrame(frame);
    playing=false;
    lastTime=null;
  }

  function tick(now){
    if(!mounted||cur?.id!==id)return;
    if(lastTime!==null)minutes=Math.min(maxMinutes,minutes+(now-lastTime)/1000*minutesPerSecond);
    lastTime=now;
    if(minutes>=maxMinutes){stop();updateControls();return;}
    render();
    frame=requestAnimationFrame(tick);
  }

  function togglePlay(){
    observed=true;
    if(playing){
      stop();
      minutes=Math.round(minutes);
    }else{
      if(minutes>=maxMinutes)minutes=0;
      playing=true;
      lastTime=null;
      frame=requestAnimationFrame(tick);
    }
    updateControls();
  }

  function adjust(value){
    stop();
    observed=true;
    minutes=Math.max(0,Math.min(maxMinutes,value));
    updateControls();
  }

  function reset(){
    stop();
    minutes=0;
    lens=false;
    cut='base';
    observed=false;
    updateControls();
  }

  function showRecords(){
    if(!saved.length){
      records.textContent='Chưa ghi kết quả đo.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="cel-table"><caption>Quan sát mô phỏng</caption>
      <thead><tr><th scope="col">Phút</th><th scope="col">Vị trí</th><th scope="col">Cốc A</th><th scope="col">Cốc B</th></tr></thead>
      <tbody>${saved.map(({time,label,a,b})=>`<tr><td>${time}</td><td>${label}</td><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
    const {time,label,place,a,b}=saved.at(-1);
    ui.summary.hidden=false;
    ui.summary.textContent='Sau '+time+' phút · '+label.toLowerCase()+'. Cốc A: '+a.toLowerCase()+'. Cốc B: '+b.toLowerCase()+'.'+
      (place?' Chất màu đi theo nước, giúp nhận biết đường vận chuyển qua mạch gỗ.':'');
  }

  function mountControls(){
    controls.innerHTML=`<div class="cel-controls">
      <div class="cel-row" role="group" aria-label="Góc quan sát">
        <button type="button" data-cel-view="whole">Hai cốc</button>
        <button type="button" data-cel-view="lens">Lát cắt qua kính lúp</button>
      </div>
      <div class="cel-setting">
        <label for="cel-time-range">Thời gian mô phỏng <output for="cel-time-range">0 phút</output></label>
        <div class="touch-stepper">
          <button type="button" data-cel-step="down" aria-label="Giảm thời gian 5 phút">−</button>
          <input id="cel-time-range" type="range" min="0" max="${maxMinutes}" value="0" step="${stepMinutes}">
          <button type="button" data-cel-step="up" aria-label="Tăng thời gian 5 phút">+</button>
        </div>
      </div>
      <div class="cel-row">
        <button type="button" data-cel-play>Tua nhanh</button>
        <button type="button" data-cel-reset>Đặt lại lượt</button>
      </div>
      <div class="cel-row cel-cuts" role="group" aria-label="Vị trí lát cắt" hidden>
        ${Object.entries(cuts).map(([key,item])=>`<button type="button" data-cel-cut="${key}">${item.name}</button>`).join('')}
      </div>
      <p class="cel-status" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="cel-readings">
      <div><dt>Cốc A</dt><dd data-cel-reading="a"></dd></div>
      <div><dt>Cốc B</dt><dd data-cel-reading="b"></dd></div>
    </dl><p class="cel-summary" data-report-summary hidden></p>`;
    const q=selector=>controls.querySelector(selector);
    ui={whole:q('[data-cel-view=whole]'),lens:q('[data-cel-view=lens]'),range:$('cel-time-range'),time:q('output'),
      lower:q('[data-cel-step=down]'),raise:q('[data-cel-step=up]'),play:q('[data-cel-play]'),cuts:q('.cel-cuts'),
      status:q('[role=status]'),a:readout.querySelector('[data-cel-reading=a]'),b:readout.querySelector('[data-cel-reading=b]'),
      summary:readout.querySelector('[data-report-summary]')};
    ui.whole.onclick=()=>{lens=false;observed=true;updateControls();};
    ui.lens.onclick=()=>{lens=true;observed=true;updateControls();};
    ui.range.oninput=()=>adjust(ui.range.valueAsNumber);
    ui.lower.onclick=()=>adjust(ui.range.valueAsNumber-stepMinutes);
    ui.raise.onclick=()=>adjust(ui.range.valueAsNumber+stepMinutes);
    ui.play.onclick=togglePlay;
    q('[data-cel-reset]').onclick=reset;
    for(const button of ui.cuts.querySelectorAll('[data-cel-cut]')){
      button.onclick=()=>{cut=button.dataset.celCut;observed=true;updateControls();};
    }
  }

  function clean(){
    if(!mounted)return;
    stop();
    mounted=false;
    delete lab.dataset.celeryTransport;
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
    lab.dataset.celeryTransport='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 1040 646');
    scene.setAttribute('aria-label','Hai cuống cần tây trong cốc nước màu đỏ và xanh, cùng các lát cắt ngang qua kính lúp');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeCeleryTransportScene(scene);
    mountControls();
    saved=[];
    record.textContent='Ghi quan sát';
    $('hint').textContent='Nước màu đi vào từ đầu cắt. Các chấm màu trên lát cắt cho biết vị trí mạch gỗ.';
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
