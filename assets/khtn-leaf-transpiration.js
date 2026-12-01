(() => {
  'use strict';

  const id='leafTranspirationBalance';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const limit=60, step=5, playbackRate=8, pourSeconds=1.3;
  const leafLossPerHour=3.2, bareLossPerHour=.2, compensation=3;
  const number=new Intl.NumberFormat('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const grams=value=>number.format(value)+' g';
  const round=value=>Math.round(value*100)/100;
  const directions={a:'Đĩa A hạ xuống',b:'Đĩa B hạ xuống',even:'Cân thăng bằng'};
  const directionsFor=reading=>reading>0?directions.b:reading<0?directions.a:directions.even;
  let mounted=false, renderScene, ui, phase, minutes, oil, saved=[];
  let playing=false, frame=0, lastTime=null, pourStarted=null;

  const css=document.createElement('style');
  css.textContent=`
    #lab[data-leaf-transpiration] .surface{padding:6px;min-width:0}
    #lab[data-leaf-transpiration] #drawing{display:block;width:100%;height:auto;max-height:75dvh;
      border-radius:12px;background:#e3efed}
    #lab[data-leaf-transpiration] button{min-width:44px;min-height:44px}
    #lab[data-leaf-transpiration] button:disabled{opacity:.47;cursor:not-allowed}
    .trp-controls,.trp-steps{display:grid;gap:8px}
    .trp-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .trp-steps button,.trp-row button{margin:0;padding:6px 9px;border:1px solid #bfd4d4;border-radius:10px;
      background:#eff8f5;color:#285258;font-size:14px;line-height:1.25}
    .trp-steps button{text-align:left}
    .trp-steps button.trp-next,.trp-row [data-trp-action=play]{background:#166361;color:#fff;border-color:#166361}
    .trp-time{padding:7px 9px;border:1px solid #d7e6e4;border-radius:10px;background:#f7fbfa}
    .trp-time label{display:flex;justify-content:space-between;gap:8px;margin:0;font-weight:720;color:#285359}
    .trp-time output{white-space:nowrap}
    .trp-note,.trp-summary{margin:0;padding:8px 10px;border-radius:9px;background:#e6f2ed;color:#245350;
      font-size:14px;line-height:1.4}
    .trp-summary{margin-top:8px}
    .trp-readings{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .trp-readings div{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;
      border-bottom:1px solid #d8e8e4}
    .trp-readings dd{margin:0;text-align:right;font-weight:720}
    .trp-results{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
    .trp-results caption{text-align:left;font-weight:700;margin-bottom:4px}
    .trp-results th,.trp-results td{padding:4px 3px;border:1px solid #d9e7e3}
    @media(min-width:850px){#lab[data-leaf-transpiration] .panel{grid-template-columns:minmax(0,1fr) minmax(276px,316px);gap:10px}}
  `;
  document.head.append(css);

  function measure(){
    const tared=phase==='balanced';
    // The added mass makes the initial masses equal. Relative mass then changes only through modeled water loss.
    const a=tared?round(leafLossPerHour*minutes/limit):0;
    const b=tared?round(bareLossPerHour*minutes/limit):0;
    const reading=tared?round(a-b):phase==='setup'?0:-compensation;
    return {a,b,reading,tared,time:Math.round(minutes),direction:directionsFor(reading)};
  }

  function render(){
    const m=measure();
    const stage={
      setup:'Chuẩn bị hai bình',trimmed:'Đã bỏ lá ở bình B',pouring:'Đang phủ lớp dầu',oiled:'Hai bình đã phủ dầu'
    }[phase]||m.direction;
    renderScene({trimmed:phase!=='setup',oil,tared:m.tared,reading:m.reading,lossA:m.a,lossB:m.b,
      stage,clock:m.tared?m.time+' phút':'Chuẩn bị thí nghiệm'});
    const labels={
      a:m.tared?grams(m.a):'—',b:m.tared?grams(m.b):'—',
      difference:m.tared?grams(m.reading):'—',direction:m.direction
    };
    for(const key of Object.keys(labels))if(ui[key].textContent!==labels[key])ui[key].textContent=labels[key];
    const thumb=String(Math.round(m.time/step)*step);
    if(ui.range.value!==thumb)ui.range.value=thumb;
    const timeText=m.time+' phút';
    if(ui.time.value!==timeText)ui.time.value=timeText;
    ui.lower.disabled=!m.tared||playing||minutes<=0;
    ui.higher.disabled=!m.tared||playing||minutes>=limit;
    record.disabled=!m.tared||playing||saved.at(-1)?.time===m.time;
  }

  function updateControls(){
    const next={setup:'trim',trimmed:'oil',oiled:'balance'}[phase];
    for(const button of controls.querySelectorAll('.trp-steps button')){
      const enabled=button.dataset.trpAction===next;
      button.disabled=!enabled;
      button.classList.toggle('trp-next',enabled);
      if(enabled)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
    }
    const ready=phase==='balanced';
    ui.play.disabled=!ready;
    ui.range.disabled=!ready;
    ui.play.textContent=playing?'Tạm dừng':minutes>=limit?'Chạy lại':'Tua nhanh';
    ui.note.textContent={
      setup:'Hai bình có cây tương tự. Bỏ hết lá ở bình B để làm đối chứng.',
      trimmed:'Phủ dầu lên mặt nước ở cả hai bình để hạn chế nước bốc hơi trực tiếp.',
      pouring:'Lớp dầu đang phủ mặt nước trong hai bình.',
      oiled:'Thêm quả cân bù ở đĩa B để cân thăng bằng trước khi bắt đầu.',
      balanced:'Quan sát sau 60 phút. So sánh mức giảm khối lượng và chiều lệch của cân.'
    }[phase];
    render();
  }

  function stop(){
    cancelAnimationFrame(frame);
    playing=false;
    lastTime=null;
  }

  function pour(now){
    if(!mounted||cur?.id!==id||phase!=='pouring')return;
    if(pourStarted===null)pourStarted=now;
    oil=Math.min(1,(now-pourStarted)/1000/pourSeconds);
    if(oil===1){phase='oiled';updateControls();return;}
    render();
    frame=requestAnimationFrame(pour);
  }

  function tick(now){
    if(!mounted||cur?.id!==id||!playing)return;
    if(lastTime!==null)minutes=Math.min(limit,minutes+(now-lastTime)/1000*playbackRate);
    lastTime=now;
    if(minutes>=limit){stop();updateControls();return;}
    render();
    frame=requestAnimationFrame(tick);
  }

  function togglePlay(){
    if(playing){
      stop();
      minutes=Math.round(minutes);
    }else{
      if(minutes>=limit)minutes=0;
      playing=true;
      frame=requestAnimationFrame(tick);
    }
    updateControls();
  }

  function adjust(value){
    stop();
    minutes=Math.max(0,Math.min(limit,value));
    updateControls();
  }

  function reset(){
    stop();
    minutes=0;
    oil=0;
    phase='setup';
    updateControls();
  }

  function showResults(){
    if(!saved.length){
      records.textContent='Chưa ghi kết quả đo.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="trp-results"><caption>Số liệu mô phỏng</caption>
      <thead><tr><th scope="col">Phút</th><th scope="col">A giảm (g)</th><th scope="col">B giảm (g)</th><th scope="col">B − A (g)</th></tr></thead>
      <tbody>${saved.map(({time,a,b,reading})=>`<tr><td>${time}</td><td>${number.format(a)}</td>
        <td>${number.format(b)}</td><td>${number.format(reading)}</td></tr>`).join('')}</tbody></table>`;
    const {time,a,b,reading,direction}=saved.at(-1);
    ui.summary.hidden=false;
    ui.summary.textContent=time===0?'Cân thăng bằng ở mốc ban đầu, hai đĩa ngang nhau.':
      'Sau '+time+' phút, bình A giảm '+grams(a)+', bình B giảm '+grams(b)+'. '+
      direction+' và B nặng hơn A '+grams(reading)+'. Cây còn lá thoát nhiều nước hơn.';
  }

  function mountControls(){
    controls.innerHTML=`<div class="trp-controls">
      <div class="trp-steps" role="group" aria-label="Chuẩn bị thí nghiệm">
        <button type="button" data-trp-action="trim">1. Bỏ lá ở bình B</button>
        <button type="button" data-trp-action="oil">2. Phủ dầu hai bình</button>
        <button type="button" data-trp-action="balance">3. Chỉnh cân thăng bằng</button>
      </div>
      <div class="trp-time">
        <label for="trp-time-range">Thời gian mô phỏng <output for="trp-time-range">0 phút</output></label>
        <div class="touch-stepper">
          <button type="button" data-trp-step="down" aria-label="Giảm thời gian 5 phút">−</button>
          <input id="trp-time-range" type="range" min="0" max="${limit}" value="0" step="${step}">
          <button type="button" data-trp-step="up" aria-label="Tăng thời gian 5 phút">+</button>
        </div>
      </div>
      <div class="trp-row">
        <button type="button" data-trp-action="play">Tua nhanh</button>
        <button type="button" data-trp-action="reset">Đặt lại lượt</button>
      </div>
      <p class="trp-note" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="trp-readings">
      <div><dt>Bình A giảm</dt><dd data-trp-reading="a">—</dd></div>
      <div><dt>Bình B giảm</dt><dd data-trp-reading="b">—</dd></div>
      <div><dt>Chênh lệch B − A</dt><dd data-trp-reading="difference">—</dd></div>
      <div><dt>Chiều lệch</dt><dd data-trp-reading="direction"></dd></div>
    </dl><p class="trp-summary" data-report-summary hidden></p>`;
    const select=s=>controls.querySelector(s);
    const action=s=>select('[data-trp-action='+s+']');
    const reading=s=>readout.querySelector('[data-trp-reading='+s+']');
    ui={
      range:$('trp-time-range'),time:select('output'),lower:select('[data-trp-step=down]'),higher:select('[data-trp-step=up]'),
      play:action('play'),note:select('[role=status]'),a:reading('a'),b:reading('b'),difference:reading('difference'),
      direction:reading('direction'),summary:readout.querySelector('[data-report-summary]')
    };
    action('trim').onclick=()=>{phase='trimmed';updateControls();};
    action('oil').onclick=()=>{
      phase='pouring';
      pourStarted=null;
      updateControls();
      frame=requestAnimationFrame(pour);
    };
    action('balance').onclick=()=>{phase='balanced';updateControls();};
    action('reset').onclick=reset;
    ui.play.onclick=togglePlay;
    ui.range.oninput=()=>adjust(ui.range.valueAsNumber);
    ui.lower.onclick=()=>adjust(ui.range.valueAsNumber-step);
    ui.higher.onclick=()=>adjust(ui.range.valueAsNumber+step);
  }

  function clean(){
    if(!mounted)return;
    stop();
    mounted=false;
    delete lab.dataset.leafTranspiration;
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
    lab.dataset.leafTranspiration='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 -24 1100 694');
    scene.setAttribute('aria-label','Cân đĩa với hai bình tam giác chứa nước, lớp dầu và cây còn lá hoặc đã bỏ lá');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeLeafTranspirationScene(scene);
    mountControls();
    saved=[];
    record.textContent='Ghi số liệu';
    $('hint').textContent='Cân thăng bằng lúc đầu. Đĩa chứa hệ nhẹ hơn nâng lên khi nước thoát khỏi hệ.';
    reset();
    showResults();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(record.disabled)return;
    saved.push(measure());
    showResults();
    render();
  };
  window.resetData=function(){
    if(cur?.id!==id)return previous.resetData.apply(this,arguments);
    saved=[];
    showResults();
    render();
  };
})();
