(() => {
  'use strict';

  const id='seedRespiration';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const prepDuration=2.5, lidTravel=.66, insertDuration=.76, observationSeconds=5;
  const initialOxygen=.209, illustrativeOxygenUse=.0006, candleLimit=.160, candleUse=.0015;
  const timings={
    ready:['Chuẩn bị mẫu','Hai bình chứa cùng 50 g hạt. Xử lí hạt ở bình B để tạo mẫu đối chứng.'],
    treating:['Xử lí mẫu đối chứng','Trong mô phỏng, nước sôi làm chết hạt ở bình B. Sau đó chắt nước và để nguội.'],
    prepared:['Sẵn sàng ủ','Đặt thời gian ủ, rồi đậy kín hai bình. Hình dùng 90–120 phút ở nhiệt độ phòng.'],
    incubating:['Đang ủ hai bình kín','Thời gian ủ được tua nhanh. Hạt sống trong bình A đang hô hấp.'],
    incubated:['Đã ủ xong','Mở nắp và đưa nhanh hai nến đang cháy vào bình.'],
    observing:['Thử bằng nến','Quan sát cả hai bình trong cùng 5 giây sau khi nến vào vị trí.'],
    complete:['Kết quả thử nến','So sánh hai ngọn nến rồi ghi quan sát vào báo cáo.']
  };

  let mounted=false, run, ui, renderScene, measurements=[];
  let frame=0, lastTime=null;
  const motionReduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fract=value=>Math.max(0,Math.min(1,value));
  const ease=value=>{const t=fract(value);return t*t*(3-2*t);};
  const labelFor=out=>out?'Nến tắt':'Nến còn cháy';
  const incubationDuration=minutes=>lidTravel+minutes*.024;

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-seed-respiration] .surface{padding:6px;min-width:0}
    #lab[data-seed-respiration] #drawing{display:block;width:100%;height:auto;max-height:75dvh;
      border-radius:12px;background:#e1eff0}
    #lab[data-seed-respiration] button{min-width:44px;min-height:44px}
    #lab[data-seed-respiration] button:disabled{opacity:.48;cursor:not-allowed}
    .spr-treated{filter:saturate(.48) sepia(.25)}
    .spr-treated .spr-root{stroke:#b8a985}
    .spr-controls,.spr-steps{display:grid;gap:7px}
    .spr-steps button{margin:0;border:1px solid #b5ced8;border-radius:10px;padding:6px 9px;
      text-align:left;background:#f0f8fa;color:#254d60;font-size:14px;line-height:1.25}
    .spr-steps button.spr-next{background:#165f62;border-color:#165f62;color:#fff}
    .spr-setting{border-radius:10px;padding:7px 9px;background:#f6fbfc;border:1px solid #d2e3e7}
    .spr-setting label{display:flex;justify-content:space-between;gap:6px;margin:0;color:#274f5b;font-weight:700}
    .spr-setting output{white-space:nowrap}
    .spr-message,.spr-conclusion{padding:8px 10px;background:#e6f3ef;border-radius:9px;color:#234f52;
      font-size:14px;line-height:1.4;margin:0}
    .spr-conclusion{margin-top:8px}
    .spr-readings{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .spr-readings div{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid #d9e8eb;padding:5px 0}
    .spr-readings dd{margin:0;text-align:right;font-weight:720}
    .spr-table{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
    .spr-table th,.spr-table td{padding:4px 2px;border:1px solid #d9e6e9}
    .spr-table caption{text-align:left;font-weight:700;margin-bottom:4px}
    @media(min-width:850px){#lab[data-seed-respiration] .panel{grid-template-columns:minmax(0,1fr) minmax(273px,318px);gap:10px}}
  `;
  document.head.append(style);

  function extinctionAt(minutes,index){
    // This illustrative oxygen budget sets the animation, while the report records flame observations.
    const oxygen=initialOxygen-(index===0?minutes*illustrativeOxygenUse:0);
    return Math.max(.36,(oxygen-candleLimit)/candleUse);
  }

  function candleState(minutes,seconds,index) {
    const onset=extinctionAt(minutes,index);
    const burn=1-fract((seconds-onset)/.32);
    const out=seconds>=onset+.32;
    return {out,flame:burn,smoke:out ? .77*Math.exp(-(seconds-onset-.32)*.39) : 0};
  }

  function render() {
    const {phase,time,minutes}=run;
    let closed=0,treated=!['ready','treating'].includes(phase),rinse=0,insert=null,elapsed=0,reading=0;
    let flames=[0,0],smoke=[0,0],obs=['',''];
    let clock='Hai phần hạt bằng nhau';
    if(phase==='treating'){
      rinse=ease(time/.55)*(1-ease((time-1.2)/.63));
      treated=time>=1.2;
      obs=['Mẫu hạt sống',time<1.82?'Đang xử lí bằng nước sôi':'Đã chắt nước và để nguội'];
      clock='Chuẩn bị mẫu đối chứng';
    } else if(phase==='prepared'){
      obs=['Mẫu hạt sống','Đối chứng · đã để nguội'];
    } else if(['incubating','incubated'].includes(phase)){
      closed=phase==='incubated'?1:ease(time/lidTravel);
      elapsed=phase==='incubated'?minutes:Math.round(minutes*fract((time-lidTravel)/(incubationDuration(minutes)-lidTravel||1)));
      obs=['Hạt sống hô hấp','Đối chứng · hạt không hô hấp'];
      clock='Đã ủ '+elapsed+' / '+minutes+' phút';
    } else if(phase==='observing'||phase==='complete'){
      closed=phase==='complete'?0:1-ease(time/lidTravel);
      insert=phase==='complete'?1:ease((time-lidTravel)/insertDuration);
      const testTime=phase==='complete'?observationSeconds:Math.max(0,time-lidTravel-insertDuration);
      const candles=[0,1].map(i=>candleState(minutes,testTime,i));
      flames=candles.map(c=>c.flame);
      smoke=candles.map(c=>c.smoke);
      elapsed=minutes;
      reading=Math.min(observationSeconds,Math.floor(testTime+1e-8));
      obs=[0,1].map(i=>insert<1?'Đưa nến vào':labelFor(candles[i].out));
      clock=insert<1?'Đưa hai nến vào bình':reading+' / '+observationSeconds+' giây quan sát';
    }else{
      obs=['Mẫu kiểm tra','Mẫu dùng làm đối chứng'];
    }
    renderScene({closed,treated,rinse,insert,flames,smoke,
      pulse:motionReduced.matches||phase==='complete'?0:Math.sin(time*12),phase:timings[phase][0],clock,observations:obs});
    const fields={elapsed:elapsed+' phút',a:insert===1?obs[0]:'—',b:insert===1?obs[1]:'—'};
    for(const key of Object.keys(fields))if(ui[key].textContent!==fields[key])ui[key].textContent=fields[key];
  }

  function updateControls() {
    const phase=run.phase;
    const next={ready:'prepare',prepared:'incubate',incubated:'observe'}[phase];
    for(const button of controls.querySelectorAll('[data-spr-action]')){
      const action=button.dataset.sprAction,enabled=next===action;
      button.disabled=action!=='reset'&&!enabled;
      button.classList.toggle('spr-next',enabled);
      if(enabled)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    ui.minutes.disabled=!['ready','prepared'].includes(phase);
    ui.lower.disabled=ui.minutes.disabled||ui.minutes.valueAsNumber===0;
    ui.higher.disabled=ui.minutes.disabled||ui.minutes.valueAsNumber===120;
    ui.output.value=ui.minutes.value+' phút';
    ui.status.textContent=timings[phase][1];
    record.disabled=phase!=='complete'||run.recorded;
    render();
  }

  function advance(now){
    if(!mounted||cur?.id!==id)return;
    if(lastTime!==null)run.time+=Math.min(.075,(now-lastTime)/1000);
    lastTime=now;
    const task=run.phase;
    const limits={treating:prepDuration,incubating:incubationDuration(run.minutes),observing:lidTravel+insertDuration+observationSeconds};
    if(run.time>=limits[task]){
      run.phase={treating:'prepared',incubating:'incubated',observing:'complete'}[task];
      run.time=0;
      if(run.phase==='complete')run.result=[0,1].map(i=>candleState(run.minutes,observationSeconds,i).out);
      updateControls();
      return;
    }
    render();
    frame=requestAnimationFrame(advance);
  }

  function begin(phase){
    run.phase=phase;
    run.time=0;
    lastTime=null;
    if(phase==='incubating')run.minutes=ui.minutes.valueAsNumber;
    updateControls();
    frame=requestAnimationFrame(advance);
  }

  function resetRun(){
    cancelAnimationFrame(frame);
    run={phase:'ready',time:0,minutes:0,result:null,recorded:false};
    updateControls();
  }

  function showMeasurements(){
    if(!measurements.length){
      records.textContent='Chưa ghi kết quả đo.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="spr-table"><caption>Quan sát sau 5 giây</caption>
      <thead><tr><th scope="col">Ủ (phút)</th><th scope="col">Bình A</th><th scope="col">Bình B</th></tr></thead>
      <tbody>${measurements.map(({minutes,result:[a,b]})=>
        `<tr><td>${minutes}</td><td>${labelFor(a)}</td><td>${labelFor(b)}</td></tr>`).join('')}</tbody></table>`;
    const {minutes,result:[a,b]}=measurements.at(-1);
    ui.summary.hidden=false;
    ui.summary.textContent=a&&!b?
      'Sau khi ủ '+minutes+' phút, nến trong bình A tắt, còn nến trong bình B vẫn cháy sau 5 giây. Hạt nảy mầm đã tiêu thụ oxygen trong quá trình hô hấp.':
      'Sau khi ủ '+minutes+' phút, cả hai nến còn cháy trong 5 giây quan sát. Có thể so sánh với một lượt ủ lâu hơn.';
  }

  function mountControls(){
    controls.innerHTML=`<div class="spr-controls">
      <div class="spr-setting">
        <label for="spr-minutes">Thời gian ủ <output for="spr-minutes"></output></label>
        <div class="touch-stepper">
          <button type="button" data-spr-step="down" aria-label="Giảm thời gian ủ 15 phút">−</button>
          <input id="spr-minutes" type="range" min="0" max="120" step="15" value="120">
          <button type="button" data-spr-step="up" aria-label="Tăng thời gian ủ 15 phút">+</button>
        </div>
      </div>
      <div class="spr-steps" role="group" aria-label="Các bước thí nghiệm">
        <button type="button" data-spr-action="prepare">1. Xử lí hạt bình B</button>
        <button type="button" data-spr-action="incubate">2. Đậy nắp và ủ</button>
        <button type="button" data-spr-action="observe">3. Mở nắp và thử bằng nến</button>
        <button type="button" data-spr-action="reset">Đặt lại lượt</button>
      </div>
      <p class="spr-message" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="spr-readings">
      <div><dt>Thời gian đã ủ</dt><dd data-spr-reading="elapsed">0 phút</dd></div>
      <div><dt>Bình A · hạt sống</dt><dd data-spr-reading="a">—</dd></div>
      <div><dt>Bình B · đối chứng</dt><dd data-spr-reading="b">—</dd></div>
      </dl><p class="spr-conclusion" data-report-summary hidden></p>`;
    const select=s=>controls.querySelector(s);
    const field=key=>readout.querySelector('[data-spr-reading='+key+']');
    ui={minutes:$('spr-minutes'),output:select('output'),lower:select('[data-spr-step=down]'),higher:select('[data-spr-step=up]'),
      status:select('[role=status]'),elapsed:field('elapsed'),a:field('a'),b:field('b'),summary:readout.querySelector('[data-report-summary]')};
    ui.minutes.oninput=updateControls;
    ui.lower.onclick=()=>{ui.minutes.stepDown();updateControls();};
    ui.higher.onclick=()=>{ui.minutes.stepUp();updateControls();};
    select('[data-spr-action=prepare]').onclick=()=>begin('treating');
    select('[data-spr-action=incubate]').onclick=()=>begin('incubating');
    select('[data-spr-action=observe]').onclick=()=>begin('observing');
    select('[data-spr-action=reset]').onclick=resetRun;
  }

  function clean(){
    if(!mounted)return;
    mounted=false;
    cancelAnimationFrame(frame);
    delete lab.dataset.seedRespiration;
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
    lab.dataset.seedRespiration='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 1040 634');
    scene.setAttribute('aria-label','Hai bình kín chứa hạt đậu, nắp đậy và hai nến được hạ bằng giá kim loại');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeSeedRespirationScene(scene);
    mountControls();
    measurements=[];
    record.textContent='Ghi quan sát';
    $('hint').textContent='Bình A chứa hạt nảy mầm sống. Bình B là mẫu đối chứng. Dùng ngọn nến để quan sát sự thay đổi của khí trong bình.';
    resetRun();
    showMeasurements();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(run.phase!=='complete'||run.recorded)return;
    measurements.push({minutes:run.minutes,result:run.result});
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
