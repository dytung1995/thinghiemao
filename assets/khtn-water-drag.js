(() => {
  'use strict';

  const id='waterDrag';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const number=new Intl.NumberFormat('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const speed=.36, waterDensity=1000, dragCoefficient=1.18, plateWidth=.082;
  const bottomClearance=.005, plateHeight=.13, railResistance=.18, movingMass=.12;
  const depthMin=2, depthMax=12;
  const ramp=.8, cruise=2.9, end=2*ramp+cruise;
  const phases={
    ready:['Sẵn sàng','Đặt điều kiện và nhấn Chạy thí nghiệm.'],
    starting:['Đang tăng tốc','Chờ tấm cản đạt tốc độ ổn định.'],
    steady:['Chuyển động ổn định','Có thể ghi số chỉ lực kế.'],
    slowing:['Giữ số chỉ ổn định','Tấm cản đang giảm tốc. Số đã giữ là số chỉ ở đoạn chuyển động đều.'],
    finished:['Giữ số chỉ ổn định','Đã hết lượt. Có thể ghi số đã giữ hoặc đặt lại để chạy lượt mới.']
  };
  let mounted=false, frame=0, lastTime=null, mode, run, renderScene,ui;
  let measurements=[];

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-water-drag] .surface{padding:6px;min-width:0}
    #lab[data-water-drag] #drawing{display:block;width:100%;height:auto;max-height:76dvh;border-radius:12px;background:#e7f1f5}
    #lab[data-water-drag] button{min-width:44px;min-height:44px}
    #lab[data-water-drag] button:disabled{opacity:.48;cursor:not-allowed}
    #lab[data-water-drag] #records{max-width:100%}
    .wd-controls{display:grid;gap:8px}
    .wd-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .wd-row button{margin:0;border:1px solid #b9cedf;border-radius:10px;padding:6px 8px;
      background:#eef5fa;color:#214d67;font-size:14px;line-height:1.25}
    .wd-row button[aria-pressed=true],.wd-row [data-wd-run]{background:#16656d;color:#fff;border-color:#16656d}
    .wd-depth{border:1px solid #d3e3ed;border-radius:10px;background:#f8fbfd;padding:7px 9px}
    .wd-depth label{display:flex;justify-content:space-between;gap:8px;margin:0;color:#264e64;font-weight:700}
    .wd-depth output{white-space:nowrap}
    .wd-message,.wd-comparison{margin:0;padding:8px 10px;border-radius:9px;background:#e7f3f1;color:#1c5153;
      font-size:14px;line-height:1.36}
    .wd-comparison{margin-top:8px}
    .wd-readings{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .wd-readings div{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid #dce8ee}
    .wd-readings dd{margin:0;font-weight:700;text-align:right;white-space:nowrap}
    .wd-value{font-size:19px;color:#0e5d61}
    .wd-measurements{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
    .wd-measurements caption{text-align:left;font-weight:700;margin-bottom:4px}
    .wd-measurements th,.wd-measurements td{padding:4px 3px;border:1px solid #d8e6ed}
    @media(min-width:850px){#lab[data-water-drag] .panel{grid-template-columns:minmax(0,1fr) minmax(250px,300px);gap:10px}}
  `;
  document.head.append(style);

  function submerged(depth) {
    return Math.min(plateHeight,Math.max(0,depth/100-bottomClearance));
  }

  function motionAt(time,depth) {
    const rising=Math.min(time,ramp);
    const flat=Math.max(0,Math.min(cruise,time-ramp));
    const falling=Math.max(0,Math.min(ramp,time-ramp-cruise));
    const phase=time>=end?'finished':time>=ramp+cruise?'slowing':time>=ramp?'steady':'starting';
    const rate=phase==='starting'?rising/ramp:1-falling/ramp;
    const distance=rising*rising/(2*ramp)+flat+falling-falling*falling/(2*ramp);
    const drag=.5*waterDensity*dragCoefficient*plateWidth*submerged(depth)*(speed*rate)**2;
    const inertia=movingMass*speed/ramp*(phase==='starting'?1:phase==='slowing'?-1:0);
    const force=rate>0?Math.max(0,railResistance*Math.min(1,rate*8)+drag+inertia):0;
    return {phase,rate,fraction:distance/(cruise+ramp),force};
  }

  const forceText=measure=>measure===null?'—':number.format(measure/100)+' N';
  const depth=()=>mode==='wet'?ui.depth.valueAsNumber:0;
  const running=()=>run.phase!=='ready'&&run.phase!=='finished';

  function renderMotion() {
    const display=run.measurement??(run.phase==='ready'?null:Math.round(run.force*100));
    const value=forceText(display);
    renderScene({...run,display:value,status:phases[run.phase][0]});
    if(ui.force.textContent!==value)ui.force.textContent=value;
    const velocity=number.format(speed*run.rate)+' m/s';
    if(ui.speed.textContent!==velocity)ui.speed.textContent=velocity;
  }

  function updateControls() {
    const active=running(),wet=mode==='wet';
    ui.dry.disabled=ui.wet.disabled=ui.run.disabled=active;
    ui.dry.setAttribute('aria-pressed',String(!wet));
    ui.wet.setAttribute('aria-pressed',String(wet));
    ui.run.textContent=run.phase==='finished'?'Chạy lại':'Chạy thí nghiệm';
    ui.depth.disabled=active||!wet;
    ui.lower.disabled=ui.depth.disabled||depth()===depthMin;
    ui.higher.disabled=ui.depth.disabled||depth()===depthMax;
    ui.depthOut.value=depth()+' cm';
    ui.immersed.textContent=number.format(submerged(run.depth)*100)+' cm';
    ui.message.textContent=phases[run.phase][1];
    record.disabled=run.measurement===null||run.recorded;
    renderMotion();
  }

  function resetRun() {
    cancelAnimationFrame(frame);
    lastTime=null;
    run={phase:'ready',depth:depth(),fraction:0,rate:0,force:0,time:0,measurement:null,recorded:false};
    updateControls();
  }

  function tick(now) {
    if(!mounted||cur?.id!==id)return;
    const previousPhase=run.phase;
    if(lastTime!==null)run.time=Math.min(end,run.time+Math.min(.085,(now-lastTime)/1000));
    lastTime=now;
    Object.assign(run,motionAt(run.time,run.depth));
    if(run.phase==='steady'&&run.measurement===null)run.measurement=Math.round(run.force*100);
    if(run.phase===previousPhase)renderMotion();else updateControls();
    if(run.phase!=='finished')frame=requestAnimationFrame(tick);
  }

  function startRun() {
    resetRun();
    run.phase='starting';
    updateControls();
    frame=requestAnimationFrame(tick);
  }

  function showMeasurements() {
    if(!measurements.length){
      records.textContent='Chưa ghi kết quả đo.';
    }else{
      records.innerHTML=`<table class="wd-measurements"><caption>Số chỉ lực kế đã ghi</caption>
        <thead><tr><th scope="col">Lần</th><th scope="col">Trường hợp</th><th scope="col">h (cm)</th><th scope="col">F (N)</th></tr></thead>
        <tbody>${measurements.map(({level,force},i)=>`<tr><td>${i+1}</td><td>${level?'Có nước':'Hộp rỗng'}</td>
          <td>${level}</td><td>${number.format(force/100)}</td></tr>`).join('')}</tbody></table>`;
    }
    const dry=measurements.findLast(row=>row.level===0);
    const wet=measurements.findLast(row=>row.level>0);
    const compared=dry&&wet;
    ui.summary.hidden=!compared;
    ui.summary.textContent=compared?
      'Ở cùng tốc độ '+number.format(speed)+' m/s, lực kế chỉ '+forceText(dry.force)+' khi hộp rỗng và '+
      forceText(wet.force)+' khi mực nước '+wet.level+' cm. Lực cản tăng thêm do nước khoảng '+forceText(wet.force-dry.force)+'.':'';
  }

  function mountControls() {
    controls.innerHTML=`
      <div class="wd-controls">
        <div class="wd-row" role="group" aria-label="Điều kiện trong hộp">
          <button type="button" data-wd-mode="dry">Hộp rỗng</button>
          <button type="button" data-wd-mode="wet">Có nước</button>
        </div>
        <div class="wd-depth">
          <label for="wd-depth-range">Mực nước <output for="wd-depth-range"></output></label>
          <div class="touch-stepper">
            <button type="button" data-wd-step="down" aria-label="Giảm mực nước 1 cm">−</button>
            <input id="wd-depth-range" type="range" min="${depthMin}" max="${depthMax}" value="8" step="1">
            <button type="button" data-wd-step="up" aria-label="Tăng mực nước 1 cm">+</button>
          </div>
        </div>
        <div class="wd-row">
          <button type="button" data-wd-run>Chạy thí nghiệm</button>
          <button type="button" data-wd-reset>Đặt lại lượt</button>
        </div>
        <p class="wd-message" role="status"></p>
      </div>`;
    readout.innerHTML=`<dl class="wd-readings">
      <div><dt>Số chỉ lực kế</dt><dd data-wd-force class="wd-value">—</dd></div>
      <div><dt>Tốc độ tức thời</dt><dd data-wd-speed>0,00 m/s</dd></div>
      <div><dt>Chiều cao tấm ngập</dt><dd data-wd-immersed>0,00 cm</dd></div>
      </dl><p class="wd-comparison" data-report-summary hidden></p>`;
    ui={
      dry:controls.querySelector('[data-wd-mode=dry]'),wet:controls.querySelector('[data-wd-mode=wet]'),
      depth:$('wd-depth-range'),depthOut:controls.querySelector('output'),
      lower:controls.querySelector('[data-wd-step=down]'),higher:controls.querySelector('[data-wd-step=up]'),
      run:controls.querySelector('[data-wd-run]'),message:controls.querySelector('[role=status]'),
      force:readout.querySelector('[data-wd-force]'),speed:readout.querySelector('[data-wd-speed]'),
      immersed:readout.querySelector('[data-wd-immersed]'),summary:readout.querySelector('[data-report-summary]')
    };
    function changeMode(next) {
      if(mode===next)return;
      mode=next;
      resetRun();
    }
    ui.dry.onclick=()=>changeMode('dry');
    ui.wet.onclick=()=>changeMode('wet');
    ui.depth.oninput=resetRun;
    ui.lower.onclick=()=>{ui.depth.stepDown();resetRun();};
    ui.higher.onclick=()=>{ui.depth.stepUp();resetRun();};
    ui.run.onclick=startRun;
    controls.querySelector('[data-wd-reset]').onclick=resetRun;
  }

  function clean() {
    if(!mounted)return;
    mounted=false;
    cancelAnimationFrame(frame);
    delete lab.dataset.waterDrag;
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
    lab.dataset.waterDrag='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 940 610');
    scene.setAttribute('aria-label','Hộp trong suốt, tấm cản trên ray, lực kế và dây kéo qua hai ròng rọc');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeWaterDragScene(scene);
    mountControls();
    mode='dry';
    measurements=[];
    record.textContent='Ghi số chỉ lực kế';
    $('hint').textContent='So sánh ở cùng tốc độ ổn định 0,36 m/s. Hiệu F − F₀ ước lượng lực cản tăng thêm do nước.';
    resetRun();
    showMeasurements();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(run.measurement===null||run.recorded)return;
    measurements.push({level:run.depth,force:run.measurement});
    run.recorded=true;
    showMeasurements();
    updateControls();
  };
  window.resetData=function(){
    if(cur?.id!==id)return previous.resetData.apply(this,arguments);
    measurements=[];
    run.recorded=false;
    showMeasurements();
    updateControls();
  };
})();
