(() => {
  'use strict';

  const id='oxygenInAir';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label')};
  const initialVolume=250;
  const oxygenFraction=.209;
  const flameLimit=.16;
  // After cooling, V₀(1 − f) remains. The fraction of O₂ left in it is (0.209 − f)/(1 − f).
  const consumedWithCandle=(oxygenFraction-flameLimit)/(1-flameLimit);
  const number=new Intl.NumberFormat('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1});
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=matchMedia('(max-width: 580px)');
  const zeroLine=136, scale=1.064;
  const volumeLine=volume=>zeroLine+scale*volume;
  const startY=volumeLine(initialVolume);
  const roundVolume=value=>Math.round(value*10)/10;
  const modes={
    candle:{name:'Nến trong cốc',removed:consumedWithCandle,start:'Thắp nến'},
    ideal:{name:'Loại hết O₂ (lí tưởng)',removed:oxygenFraction,start:'Loại O₂ khỏi mẫu'}
  };
  let mode,phase,reading,recorded,frame,firstFrame,liquidRise;
  let mounted=false;
  let ui={};

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-oxygen-in-air] .surface{padding:6px;min-width:0}
    #lab[data-oxygen-in-air] #drawing{display:block;width:100%;height:auto;max-height:75dvh;border-radius:12px;background:#e4eff2}
    #lab[data-oxygen-in-air] button{min-width:44px;min-height:44px}
    #lab[data-oxygen-in-air] button:disabled{opacity:.46;cursor:not-allowed}
    .oxygen-mode,.oxygen-steps,.oxygen-controls{display:grid;gap:6px}
    .oxygen-controls{gap:13px}
    .oxygen-mode{grid-template-columns:repeat(2,minmax(0,1fr))}
    .oxygen-mode button,.oxygen-steps button{
      color:#124c58;border:1px solid #b9d5d9;background:#f1f8fa;
      border-radius:10px;margin:0;font-size:14px;line-height:1.25}
    .oxygen-mode button[aria-pressed=true],.oxygen-steps button.oxygen-next{background:#0d615e;border-color:#0d615e;color:#fff}
    .oxygen-steps button{text-align:left}
    .oxygen-steps button:disabled:not([aria-current]){background:#f5f7f9}
    .oxygen-message{margin:0;padding:9px 10px;border-radius:9px;background:#e8f4f1;color:#1d514e;font-size:14px}
    .oxygen-results{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .oxygen-results div{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #d5e4e9}
    .oxygen-results dd{margin:0;font-weight:700;text-align:right;white-space:nowrap}
    .oxygen-results .oxygen-percent{color:#0c5e5a}
    .oxygen-explanation{margin:8px 0 0;font-size:13px;line-height:1.45;color:#325568}
    .oxygen-formula{margin:8px 0 0;font-weight:700;color:#20546b}
    @media(min-width:850px){#lab[data-oxygen-in-air] .panel{grid-template-columns:minmax(0,1fr) minmax(260px,320px);gap:10px}}
    @media(max-width:580px){#lab[data-oxygen-in-air] .oxygen-left-callout{display:none}}
  `;
  document.head.append(style);

  function buildScene() {
    const markings=Array.from({length:21},(_,i)=>{
      const volume=50+10*i,y=volumeLine(volume);
      const major=i%5===0;
      return `<path d="M${major?532:542} ${y}H555" stroke="#2d5165" stroke-width="${major?2:1.4}"/>`+
        (major?`<text x="526" y="${y+5}" text-anchor="end" fill="#264b61" stroke="#eaf7f6" stroke-width="2.6" paint-order="stroke" font-size="16" font-weight="700">${volume}</text>`:'');
    }).join('');
    scene.innerHTML=`
      <defs>
        <linearGradient id="o2-bg" x2="0" y2="1"><stop stop-color="#f5fafa"/><stop offset=".76" stop-color="#e3f0f3"/><stop offset="1" stop-color="#ccdde5"/></linearGradient>
        <pattern id="o2-grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="#a8c1ca" stroke-opacity=".29"/></pattern>
        <radialGradient id="o2-halo"><stop stop-color="#ffdc6c" stop-opacity=".72"/><stop offset=".58" stop-color="#fda253" stop-opacity=".24"/><stop offset="1" stop-color="#ff8838" stop-opacity="0"/></radialGradient>
        <linearGradient id="o2-glass">
          <stop stop-color="#76adbc" stop-opacity=".5"/><stop offset=".08" stop-color="#e7fbff" stop-opacity=".57"/><stop offset=".21" stop-color="#ffffff" stop-opacity=".07"/><stop offset=".79" stop-color="#fbffff" stop-opacity=".10"/><stop offset=".93" stop-color="#fdfefe" stop-opacity=".56"/><stop offset="1" stop-color="#4f849a" stop-opacity=".49"/>
        </linearGradient>
        <linearGradient id="o2-rim"><stop stop-color="#58899c"/><stop offset=".23" stop-color="#c0dce4"/><stop offset=".56" stop-color="#7399ad"/><stop offset=".74" stop-color="#d9eef3"/><stop offset="1" stop-color="#638ca0"/></linearGradient>
        <linearGradient id="o2-inner-water" x2="0" y2="1"><stop stop-color="#a9e5e7" stop-opacity=".70"/><stop offset="1" stop-color="#258d9c" stop-opacity=".84"/></linearGradient>
        <linearGradient id="o2-water" x2="0" y2="1"><stop stop-color="#a7dedf" stop-opacity=".57"/><stop offset="1" stop-color="#398796" stop-opacity=".67"/></linearGradient>
        <linearGradient id="o2-wax"><stop stop-color="#c58e36"/><stop offset=".22" stop-color="#f8cd6e"/><stop offset=".63" stop-color="#fff0b7"/><stop offset="1" stop-color="#db9b3e"/></linearGradient>
        <linearGradient id="o2-float"><stop stop-color="#107276"/><stop offset=".56" stop-color="#35a5a4"/><stop offset="1" stop-color="#11616c"/></linearGradient>
        <linearGradient id="o2-fire" x2="0" y2="1"><stop stop-color="#ff992e"/><stop offset=".65" stop-color="#ffda62"/><stop offset="1" stop-color="#fff6c3"/></linearGradient>
        <clipPath id="o2-jar"><path d="M284 443V142Q284 95 328 88H517Q566 94 566 142V443Z"/></clipPath>
      </defs>
      <rect width="880" height="530" fill="url(#o2-bg)"/>
      <rect width="880" height="530" fill="url(#o2-grid)"/>
      <path d="M0 469Q430 460 880 469V530H0Z" fill="#bbcfd9" opacity=".53"/>
      <ellipse cx="428" cy="473" rx="323" ry="24" fill="#6e9baa" opacity=".20"/>
      <ellipse cx="428" cy="472" rx="283" ry="14" fill="#52778e" opacity=".14"/>
      <g font-family="system-ui, sans-serif">
        <path d="M137 374V432Q137 469 425 471Q720 469 720 432V374" fill="#d4edf1" fill-opacity=".58" stroke="#7299ad" stroke-width="3"/>
        <ellipse cx="428.5" cy="374" rx="291.5" ry="29" fill="none" stroke="#7da8b8" stroke-opacity=".56" stroke-width="2.6"/>
        <g id="o2-basin-water">
          <path d="M146 402V431Q146 461 425 464Q711 461 711 431V402Z" fill="url(#o2-water)"/>
          <ellipse cx="428.5" cy="402" rx="282.5" ry="25" fill="#b3eaeb" fill-opacity=".67" stroke="#6eacb6" stroke-width="1.5"/>
        </g>
        <path d="M283 441V142Q283 95 327 87H516Q566 93 566 142V441Z" fill="#f8fffd" fill-opacity=".19"/>
        <g clip-path="url(#o2-jar)">
          <rect id="o2-liquid" x="284" y="402" width="282" height="106" fill="url(#o2-inner-water)"/>
          <ellipse id="o2-meniscus" cx="425" cy="402" rx="140" ry="11" fill="#bdedec" fill-opacity=".66" stroke="#3c8d9a" stroke-width="1.8"/>
          <g id="o2-candle">
            <ellipse cx="410" cy="406" rx="62" ry="9" fill="#236e79" opacity=".18"/>
            <path d="M356 394V402Q356 408 410 408Q465 408 465 402V394Z" fill="url(#o2-float)" stroke="#196477" stroke-width="1.6"/>
            <ellipse cx="410.5" cy="394" rx="54.5" ry="9" fill="#67c4bb" stroke="#2d8791" stroke-width="1.5"/>
            <path d="M390 319V392Q390 399 410 399Q430 399 430 392V319Z" fill="url(#o2-wax)" stroke="#bc8b42" stroke-width="1.3"/>
            <path d="M397 323H404V345Q400 349 397 346Z" fill="#ffebb3" opacity=".84"/>
            <ellipse cx="410" cy="319" rx="20" ry="7" fill="#ffebad" stroke="#c58b40" stroke-width="1.1"/>
            <ellipse cx="411" cy="319" rx="8.5" ry="3.2" fill="#ba7c39" opacity=".74"/>
            <path d="M410 318Q413 311 410 301" fill="none" stroke="#393739" stroke-width="3.8" stroke-linecap="round"/>
            <g id="o2-flame" opacity="0">
              <ellipse cx="411" cy="280" rx="55" ry="60" fill="url(#o2-halo)"/>
              <g id="o2-flame-body">
                <path d="M410 304C382 294 399 273 413 248C409 271 434 277 427 294C425 301 417 305 410 304Z" fill="url(#o2-fire)" stroke="#d76b2a" stroke-width="1.2"/>
                <path d="M412 303C403 300 403 290 414 278C413 289 427 292 419 301Z" fill="#fff8c9"/>
                <path d="M403 303Q411 298 418 303L413 307Z" fill="#84c9ff" fill-opacity=".86"/>
              </g>
            </g>
            <path id="o2-smoke" d="M410 301C424 290 396 278 412 266C432 251 398 244 410 229" fill="none" stroke="#788c96" stroke-width="3.1" stroke-linecap="round" opacity="0"/>
          </g>
        </g>
        <path d="M284 440V142Q284 94 328 88H518Q566 94 566 141V440Z" fill="url(#o2-glass)"/>
        <path d="M284 442V142Q284 94 328 88H518Q566 94 566 142V442" fill="none" stroke="url(#o2-rim)" stroke-width="4.4"/>
        <ellipse cx="425" cy="441" rx="141" ry="14" fill="none" stroke="url(#o2-rim)" stroke-width="3.6"/>
        <path d="M305 353V151Q305 118 325 107M538 118Q549 128 549 152M307 375V390"
          fill="none" stroke="#fff" stroke-opacity=".82" stroke-width="6" stroke-linecap="round"/>
        <path d="M146 430Q146 459 425 462Q711 459 711 430" fill="none" stroke="#ecffff" stroke-opacity=".6" stroke-width="2.6"/>
        <path d="M138 374Q138 404 427 404Q719 404 719 374" fill="none" stroke="#709fb0" stroke-opacity=".73" stroke-width="2.6"/>
        <text x="555" y="167" text-anchor="end" fill="#264b61" font-size="16" font-weight="750">mL</text>
        ${markings}
        <g id="o2-first-mark" visibility="hidden">
          <path d="M289 402H490 M553 402H567L590 431H635" fill="none" stroke="#1a577b" stroke-width="2.3" stroke-dasharray="7 5"/>
          <circle cx="566" cy="402" r="4.8" fill="#1a577b"/>
          <rect x="632" y="410" width="124" height="43" rx="10" fill="#f7fcff" stroke="#a2bacb"/>
          <text x="645" y="438" fill="#194b68" font-size="17" font-weight="750">V₀ · 250 mL</text>
        </g>
        <g id="o2-last-mark" visibility="hidden">
          <path id="o2-last-line" fill="none" stroke="#0b695e" stroke-width="2.3" stroke-dasharray="7 5"/>
          <circle id="o2-last-dot" cx="566" r="4.8" fill="#0b695e"/>
          <rect x="632" y="320" width="138" height="43" rx="10" fill="#f7fffb" stroke="#9ac5b9"/>
          <text id="o2-last-label" x="645" y="348" fill="#0c645a" font-size="17" font-weight="750"></text>
        </g>
        <g class="oxygen-left-callout" fill="#154959" font-size="17" font-weight="700">
          <path d="M105 112H235L290 139" fill="none" stroke="#658b98" stroke-width="1.7"/>
          <circle cx="290" cy="139" r="3.6" fill="#658b98"/>
          <text x="105" y="101">Cốc thủy tinh úp</text>
          <path d="M72 327H126L173 401" fill="none" stroke="#658b98" stroke-width="1.7"/>
          <circle cx="173" cy="401" r="3.6" fill="#658b98"/>
          <text x="72" y="292">Dung dịch</text><text x="72" y="315">kiềm loãng</text>
        </g>
      </g>`;
    ui=Object.fromEntries([
      'basin-water','liquid','meniscus','candle','flame','flame-body','smoke',
      'first-mark','last-mark','last-line','last-dot','last-label'
    ].map(key=>[key,$('o2-'+key)]));
  }

  function layoutScene() {
    scene.setAttribute('viewBox',narrow.matches?'155 49 625 452':'0 0 880 530');
  }

  function drawLiquid(rise,fire=0,smoke=0,waver=0) {
    const y=startY-rise;
    ui.liquid.setAttribute('y',y);
    ui.meniscus.setAttribute('cy',y);
    ui['basin-water'].setAttribute('transform',`translate(0 ${rise*.133})`);
    ui.candle.setAttribute('transform',`translate(0 ${-rise})`);
    ui.flame.setAttribute('opacity',fire>0?Math.min(1,fire*2):0);
    ui['flame-body'].setAttribute('transform',`translate(410 304) rotate(${waver}) scale(${.71+.29*fire} ${.50+.50*fire}) translate(-410 -304)`);
    ui.smoke.setAttribute('opacity',smoke);
  }

  function updateControls() {
    const active=['burning','cooling','removing'].includes(phase);
    const next={ready:'first',marked:'run',settled:'last'}[phase];
    for(const button of controls.querySelectorAll('[data-o2-action]')) {
      const action=button.dataset.o2Action;
      const isNext=action===next;
      button.disabled=action!=='reset'&&!isNext;
      button.classList.toggle('oxygen-next',isNext);
      if(isNext)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    controls.querySelector('[data-o2-action=run]').textContent='2. '+modes[mode].start;
    for(const button of controls.querySelectorAll('[data-o2-mode]')) {
      button.disabled=active;
      button.setAttribute('aria-pressed',String(button.dataset.o2Mode===mode));
    }

    const statuses={
      ready:'Đánh dấu mực dung dịch trong cốc để lấy thể tích khí ban đầu.',
      marked:mode==='candle'?'Đã có mốc V₀. Thắp nến và quan sát mực dung dịch.':'Đã có mốc V₀. Bắt đầu loại hết O₂ khỏi mẫu giả định.',
      burning:'Nến đang cháy. Dung dịch kiềm hấp thụ CO₂ sinh ra.',
      cooling:'Nến đã tắt. Chờ khí nguội và mực dung dịch ổn định.',
      removing:'Mô hình đang loại hết O₂ và giữ nguyên các khí còn lại.',
      settled:'Mực dung dịch đã ổn định. Đánh dấu mốc cuối để đọc V₁.',
      measured:'Đã đọc hai mốc. Có thể ghi kết quả vào báo cáo.'
    };
    controls.querySelector('[role=status]').textContent=statuses[phase];

    const rows=[
      ['Thể tích ban đầu V₀',phase==='ready'?'—':initialVolume+' mL'],
      ['Thể tích sau V₁',reading?number.format(reading.after)+' mL':'—'],
      ['Thể tích giảm ΔV',reading?number.format(reading.delta)+' mL':'—'],
      [mode==='candle'?'Tỉ lệ O₂ đã tiêu thụ':'Tỉ lệ thể tích O₂',reading?number.format(reading.percent)+'%':'—']
    ];
    readout.innerHTML=`<dl class="oxygen-results">${rows.map(([name,value],i)=>
      `<div${i===3?' class="oxygen-percent"':''}><dt>${name}</dt><dd data-o2-reading="${i}">${value}</dd></div>`).join('')}</dl>
      <p class="oxygen-formula">Tỉ lệ thể tích = (V₀ − V₁) / V₀ × 100%</p>
      <p class="oxygen-explanation">${mode==='candle'
        ?'Nến tắt khi lượng O₂ còn lại không đủ để duy trì ngọn lửa. Dùng chế độ lí tưởng để đối chiếu với khoảng 20,9% O₂ trong không khí khô.'
        :'Giả định chỉ O₂ được loại khỏi mẫu. So sánh hai thể tích tại cùng nhiệt độ và áp suất.'}</p>`;
    record.disabled=!reading||recorded;
  }

  function reset(nextMode=mode) {
    cancelAnimationFrame(frame);
    firstFrame=null;
    mode=nextMode;
    phase='ready';
    reading=null;
    recorded=false;
    liquidRise=0;
    ui.candle.setAttribute('visibility',mode==='candle'?'visible':'hidden');
    ui['first-mark'].setAttribute('visibility','hidden');
    ui['last-mark'].setAttribute('visibility','hidden');
    drawLiquid(0);
    updateControls();
  }

  function animate(now) {
    if(!mounted||cur?.id!==id)return;
    firstFrame??=now;
    const time=now-firstFrame;
    const candle=mode==='candle';
    const burn=3900,cool=2000;
    const end=candle?burn+cool:3800;
    const targetRise=startY-volumeLine(initialVolume*(1-modes[mode].removed));
    const progress=Math.min(1,time/end);
    let fire=0,smoke=0;
    if(candle){
      const burnProgress=Math.min(1,time/burn);
      const cooled=Math.max(0,Math.min(1,(time-burn)/cool));
      if(time<burn)fire=1-.66*burnProgress**2;
      else{
        if(phase!=='cooling'){phase='cooling';updateControls();}
        smoke=.5*(1-cooled);
      }
      liquidRise=targetRise*(.58*burnProgress+.42*(1-(1-cooled)**2));
    }else{
      liquidRise=targetRise*(progress*progress*(3-2*progress));
    }
    drawLiquid(liquidRise,fire,smoke,reducedMotion.matches?0:Math.sin(time/87)*4);
    if(progress<1){
      frame=requestAnimationFrame(animate);
    }else{
      phase='settled';
      updateControls();
    }
  }

  function handleControl(event) {
    const button=event.target.closest('button');
    if(!button||button.disabled)return;
    if(button.dataset.o2Mode){
      if(mode!==button.dataset.o2Mode)reset(button.dataset.o2Mode);
      return;
    }
    switch(button.dataset.o2Action) {
      case 'first':
        if(phase!=='ready')return;
        phase='marked';
        ui['first-mark'].setAttribute('visibility','visible');
        break;
      case 'run':
        if(phase!=='marked')return;
        phase=mode==='candle'?'burning':'removing';
        frame=requestAnimationFrame(animate);
        break;
      case 'last': {
        if(phase!=='settled')return;
        phase='measured';
        const y=startY-liquidRise;
        const after=roundVolume((y-zeroLine)/scale);
        const delta=roundVolume(initialVolume-after);
        reading={after,delta,percent:100*delta/initialVolume};
        ui['last-line'].setAttribute('d',`M289 ${y}H490 M553 ${y}H567L600 341H635`);
        ui['last-dot'].setAttribute('cy',y);
        ui['last-label'].textContent='V₁ · '+number.format(after)+' mL';
        ui['last-mark'].setAttribute('visibility','visible');
        break;
      }
      case 'reset':
        reset();
        return;
      default:
        return;
    }
    updateControls();
  }

  function clean() {
    if(!mounted)return;
    cancelAnimationFrame(frame);
    narrow.removeEventListener('change',layoutScene);
    mounted=false;
    record.disabled=false;
    delete lab.dataset.oxygenInAir;
    delete lab.dataset.labReportId;
    if(previous.label===null)scene.removeAttribute('aria-label');
    else scene.setAttribute('aria-label',previous.label);
    scene.setAttribute('viewBox','0 0 640 420');
    ui={};
  }

  window.draw=function(){
    if(cur?.id!==id){clean();return previous.draw.apply(this,arguments);}
    if(mounted)return;
    mounted=true;
    lab.dataset.oxygenInAir='';
    lab.dataset.labReportId=id;
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    scene.setAttribute('aria-label','Cốc thủy tinh úp có vạch chia, nến trên phao và khay dung dịch kiềm loãng');
    layoutScene();
    narrow.addEventListener('change',layoutScene);
    buildScene();
    controls.innerHTML=`<div class="oxygen-controls">
      <div class="oxygen-mode" role="group" aria-label="Chế độ thí nghiệm">
        <button type="button" data-o2-mode="candle">${modes.candle.name}</button>
        <button type="button" data-o2-mode="ideal">${modes.ideal.name}</button>
      </div>
      <div class="oxygen-steps" role="group" aria-label="Các bước đo">
        <button type="button" data-o2-action="first">1. Đánh dấu mực ban đầu</button>
        <button type="button" data-o2-action="run">2. Thắp nến</button>
        <button type="button" data-o2-action="last">3. Đánh dấu mực sau</button>
        <button type="button" data-o2-action="reset">Đặt lại</button>
      </div>
      <p class="oxygen-message" role="status"></p>
    </div>`;
    controls.querySelector('.oxygen-controls').addEventListener('click',handleControl);
    $('hint').textContent='Đọc thể tích phần khí phía trên mặt dung dịch. Mực dung dịch dâng lên khi thể tích khí giảm.';
    reset('candle');
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.resetData=function(){
    previous.resetData.apply(this,arguments);
    if(cur?.id===id){
      recorded=false;
      updateControls();
    }
  };
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(!reading||recorded)return;
    const result=mode==='candle'?'O₂ đã tiêu thụ':'O₂ trong mẫu lí tưởng';
    history.push(modes[mode].name+' · V₀ = '+initialVolume+' mL · V₁ = '+number.format(reading.after)+
      ' mL · ΔV = '+number.format(reading.delta)+' mL · '+result+' = '+number.format(reading.percent)+'%');
    recorded=true;
    showHistory();
    updateControls();
  };
})();
