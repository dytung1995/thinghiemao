(() => {
  'use strict';

  const SURFACE='surface-tension', STOKES='stokes-viscosity';
  const gravity=9.81, steelDensity=7850, gateA=.08, gateB=.20, playback=8;
  const formats=Array.from({length:5},(_,digits)=>new Intl.NumberFormat('vi-VN',{minimumFractionDigits:digits,maximumFractionDigits:digits}));
  const fmt=(value,digits=2)=>formats[digits].format(value);
  const fluids={
    glycerol:{name:'Glycerin',density:1260,viscosity:1.41,colors:['#a4ae748e','#d1c293b5','#8c976c88'],surface:'#d1c69a'},
    oilA:{name:'Dầu silicone A',density:965,viscosity:.65,colors:['#71b6aa8e','#9ce5e3a5','#6a95ba88'],surface:'#9bd6d2'},
    oilB:{name:'Dầu silicone B',density:970,viscosity:2,colors:['#817baf99','#b7acdfbb','#797eaf99'],surface:'#bbadd7'}
  };
  const specs={
    [SURFACE]:{
      title:'Đo sức căng bề mặt của nước',en:'Measuring the surface tension of water',code:'VL10-SCBM',
      description:'Dùng lực kế kéo vòng ra khỏi mặt nước để đo lực cực đại và tính hệ số căng bề mặt.',
      apparatus:'Giá đỡ, lực kế, vòng kim loại, cốc nước 20 °C và thước đo đường kính vòng.',
      method:'Ghi F₀ khi vòng khô. Kéo vòng ra khỏi nước, đọc Fₘₐₓ ngay trước khi màng đứt. Tính σ = (Fₘₐₓ − F₀)/[π(D + d)]. Lặp lại với đường kính khác.',
      theory:'Lực căng tác dụng dọc hai chu vi của vòng. Với vòng thấm ướt hoàn toàn, σ = (Fₘₐₓ − F₀)/[π(D + d)]. Mô hình lý tưởng bỏ qua hiệu chỉnh mặt khum và dùng nước ở 20 °C.',
      setting:{id:'diameter',label:'Đường kính ngoài D',min:30,max:60,step:5,value:50,unit:'mm'}
    },
    [STOKES]:{
      title:'Đo độ nhớt chất lỏng – Phương pháp Stokes',en:'Measuring viscosity by the Stokes falling-sphere method',code:'VL10-STOKES',
      description:'Thả bi thép trong ống chất lỏng, đo thời gian qua hai mốc rồi tính độ nhớt động lực.',
      apparatus:'Ống chất lỏng thẳng đứng, bi thép, thước đo bán kính và đồng hồ giữa hai mốc.',
      method:'Chọn chất lỏng và bán kính bi. Thả bi, đọc thời gian Δt giữa hai mốc cách nhau s. Dùng v = s/Δt và tính η từ định luật Stokes.',
      theory:'Khi bi đã rơi đều và số Reynolds nhỏ, 6πηrv = (ρᵦ − ρₗ)·(4πr³/3)g. Suy ra η = 2r²g(ρᵦ − ρₗ)/(9v). Bi thép có khối lượng riêng 7.850 kg/m³. Mô hình bỏ qua hiệu ứng thành ống.',
      setting:{id:'radius',label:'Bán kính bi r',min:.8,max:1.4,step:.1,value:1,unit:'mm'}
    }
  };
  const topic=SUBJECT_CATALOG.physics.topics.find(group=>group.experiments.some(exp=>exp.id==='bernoulli'));
  topic.experiments.push(...Object.entries(specs).map(([id,exp])=>({
    id,ready:true,code:exp.code,titleVi:exp.title,titleEn:exp.en,descVi:exp.description,descEn:exp.en,
    keywords:id===STOKES?'stock sờ tốc bi rơi độ nhớt':'sức căng lực căng bề mặt vòng du nouy',
    thumbImage:'assets/'+id+'.webp',
    report:{goal:exp.description,apparatus:exp.apparatus,procedure:exp.method}
  })));

  function ringFor(outer) {
    const d=outer-2;
    const perimeter=Math.PI*(outer+d)/1000;
    const mass=.002+2700*Math.PI*(.0005**2)*Math.PI*((outer+d)/2000);
    return {d,perimeter,base:mass*gravity*1000,net:.0728*perimeter*1000};
  }

  function sphereFor(radius,fluid) {
    const r=radius/1000;
    const coefficient=2*r*r*gravity*(steelDensity-fluid.density)/9;
    const terminal=coefficient/fluid.viscosity;
    const relaxation=2*steelDensity*r*r/(9*fluid.viscosity);
    const position=time=>terminal*(time+relaxation*Math.expm1(-time/relaxation));
    function crossing(distance) {
      let lo=0,hi=distance/terminal+relaxation;
      for(let i=0;i<36;i++){
        const time=(lo+hi)/2;
        if(position(time)<distance)lo=time;
        else hi=time;
      }
      return (lo+hi)/2;
    }
    const t1=crossing(gateA), t2=crossing(gateB);
    return {r,coefficient,position,t1,t2};
  }

  const lab=document.createElement('dialog');
  lab.id='fluid-measurement-lab';
  lab.setAttribute('aria-labelledby','fluid-measurement-title');
  lab.innerHTML=`
    <header class="mech-header">
      <button type="button" data-action="close" autofocus>← Vật lý</button>
      <h2 id="fluid-measurement-title"></h2>
      <div class="mech-options">
        <button type="button" class="mech-primary" data-action="run"></button>
        <button type="button" data-action="reset">Đặt lại</button>
      </div>
    </header>
    <div class="mech-layout">
      <div class="mech-view">
        <canvas class="mech-scene" role="img">Bố trí thí nghiệm.</canvas>
        <dl class="mech-meters">${[0,1,2].map(i=>`<div><dt data-caption="${i}"></dt><dd data-meter="${i}">—</dd></div>`).join('')}</dl>
      </div>
      <aside class="mech-aside" aria-label="Điều khiển và số liệu">
        <section class="mech-panel">
          <h3>Điều kiện đo</h3>
          <div class="mech-setting"><label for="fluid-size"></label><output for="fluid-size"></output></div>
          <div class="touch-stepper">
            <button type="button" data-action="smaller" aria-label="Giảm kích thước">−</button>
            <input id="fluid-size" type="range" min="30" max="60" step="5">
            <button type="button" data-action="larger" aria-label="Tăng kích thước">+</button>
          </div>
          <p class="fluid-extra"></p>
          <div class="mech-options fluid-options" role="group" aria-label="Chọn chất lỏng">
            ${Object.entries(fluids).map(([key,fluid])=>`<button type="button" data-fluid="${key}">${fluid.name}</button>`).join('')}
          </div>
          <button type="button" data-action="tare">Ghi F₀</button>
        </section>
        <section class="mech-panel">
          <h3>Kết quả</h3>
          <p class="mech-current" data-result></p>
          <p class="fluid-instructions" data-condition></p>
          <p class="mech-feedback" role="status" data-info></p>
          <div class="mech-options">
            <button type="button" data-action="record" disabled>Ghi kết quả</button>
            <button type="button" data-action="report">Báo cáo A4</button>
          </div>
          <div class="mech-history" hidden>
            <table aria-label="Các lần đo đã ghi"><thead><tr><th>Lần</th><th>Điều kiện</th><th>Số đo</th><th>Kết quả</th></tr></thead>
            <tbody id="fluid-measurements"></tbody></table>
            <p data-report-summary></p>
          </div>
        </section>
        <details class="mech-panel mech-theory">
          <summary>Cơ sở và cách đo</summary>
          <p data-report-theory></p>
          <p data-method></p>
        </details>
      </aside>
    </div>`;
  document.body.append(lab);
  const find=s=>lab.querySelector(s);
  const action=name=>find(`[data-action="${name}"]`);
  const size=find('#fluid-size'), sizeOut=find('output[for=fluid-size]');
  const canvas=find('canvas'), paint=window.makeFluidMeasurementPainter(canvas);
  const fluidButtons=[...lab.querySelectorAll('[data-fluid]')];
  const headings=[...lab.querySelectorAll('[data-caption]')], meters=[...lab.querySelectorAll('[data-meter]')];
  const rows=find('#fluid-measurements');
  const saved=new Map([[SURFACE,[]],[STOKES,[]]]);
  let type,fluidKey='glycerol',parameters,frame=0,running=false,start,elapsed=0,tare=null,peak=null,result=null,recorded=false,oldOverflow;
  const isSurface=()=>type===SURFACE;
  const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  const info=text=>{find('[data-info]').textContent=text;};

  function sceneState() {
    if(isSurface()) {
      const progress=Math.min(elapsed/3.4,1);
      const stretch=progress>.25&&progress<.77?(progress-.25)/.52:0;
      return {progress,force:parameters.base+parameters.net*stretch,diameter:+size.value};
    }
    const distance=Math.min(gateB,parameters.position(elapsed));
    return {distance,gateA,gateB,fluid:fluids[fluidKey],phase:elapsed>=parameters.t2?2:elapsed>=parameters.t1?1:0};
  }
  function draw() {
    if(lab.open&&parameters)paint(type,sceneState());
  }

  function update() {
    const surface=isSurface(), settings=specs[type].setting;
    const sizeLabel=fmt(+size.value,surface?0:1)+' '+settings.unit;
    sizeOut.value=sizeLabel;
    size.setAttribute('aria-valuetext',sizeLabel);
    size.disabled=running;
    action('smaller').disabled=running||+size.value===settings.min;
    action('larger').disabled=running||+size.value===settings.max;
    action('tare').disabled=running;
    action('run').disabled=running||(surface&&tare===null);
    action('record').disabled=!result||recorded;
    fluidButtons.forEach(button=>{
      button.disabled=running;
      button.setAttribute('aria-pressed',button.dataset.fluid===fluidKey);
    });
    const snapshot=sceneState();
    let readings,display,condition;
    if(surface) {
      readings=[fmt(snapshot.force)+' mN',tare===null?'—':fmt(tare)+' mN',peak===null?'—':fmt(peak)+' mN'];
      display=result?'σ = '+fmt(result.sigma,4)+' N/m':'σ = —';
      condition='Đường kính trong d = '+fmt(parameters.d,0)+' mm. Nước ở 20 °C.';
    } else {
      const delta=Math.max(0,Math.min(elapsed,parameters.t2)-parameters.t1);
      readings=[fmt(delta)+' s',fmt((gateB-gateA)*100,0)+' cm',result?fmt(result.eta)+' Pa·s':'—'];
      display=result?'η = '+fmt(result.eta)+' Pa·s':'η = —';
      condition=result?`v = ${fmt(result.speed,3)} m/s · Re = ${fmt(result.re,3)}`:`ρ chất lỏng = ${fmt(fluids[fluidKey].density,0)} kg/m³ · Phát nhanh ${playback}×`;
    }
    readings.forEach((text,i)=>setText(meters[i],text));
    setText(find('[data-result]'),display);
    setText(find('[data-condition]'),condition);
    draw();
  }

  function stop() {
    running=false;
    cancelAnimationFrame(frame);
    frame=0;
  }

  function resetTrial(clearTare=true) {
    stop();
    elapsed=0;
    if(clearTare)tare=null;
    peak=result=null;
    recorded=false;
    parameters=isSurface()?ringFor(+size.value):sphereFor(+size.value,fluids[fluidKey]);
    info(isSurface()?'Ghi lực F₀ khi vòng còn khô.':'Thả bi để đo thời gian qua hai mốc.');
    update();
  }
  function tick(now) {
    start??=now;
    const surface=isSurface();
    const duration=surface?3.4:parameters.t2;
    elapsed=Math.min(duration,(now-start)/1000*(surface?1:playback));
    if(surface&&elapsed>=.77*duration&&peak===null)peak=parameters.base+parameters.net;
    if(elapsed>=duration) {
      stop();
      if(surface) {
        result={sigma:(peak-tare)/1000/parameters.perimeter};
        info('Màng nước đã đứt. Lực cực đại được giữ lại trên đồng hồ.');
      } else {
        const delta=parameters.t2-parameters.t1,speed=(gateB-gateA)/delta;
        const eta=parameters.coefficient/speed;
        const re=fluids[fluidKey].density*(parameters.r*2)*speed/eta;
        result={delta,speed,eta,re};
        info('Bi đã qua mốc 2. Đồng hồ giữ thời gian giữa hai mốc.');
      }
    } else {
      frame=requestAnimationFrame(tick);
    }
    update();
  }

  action('tare').onclick=()=>{
    resetTrial();
    tare=parameters.base;
    info('Đã ghi lực F₀. Chọn Kéo vòng để đo lực cực đại.');
    update();
  };
  action('run').onclick=()=>{
    if(running || (isSurface()&&tare===null))return;
    elapsed=0;
    peak=result=null;
    recorded=false;
    running=true;
    start=undefined;
    info(isSurface()?'Đang cho vòng chạm nước rồi kéo lên.':'Đang thả bi. Đồng hồ chạy khi bi qua mốc 1.');
    update();
    frame=requestAnimationFrame(tick);
  };
  action('smaller').onclick=()=>{size.stepDown();resetTrial();};
  action('larger').onclick=()=>{size.stepUp();resetTrial();};
  size.oninput=()=>resetTrial();
  fluidButtons.forEach(button=>button.onclick=()=>{
    fluidKey=button.dataset.fluid;
    resetTrial();
  });
  action('reset').onclick=()=>{
    fluidKey='glycerol';
    size.value=specs[type].setting.value;
    resetTrial();
  };
  action('close').onclick=()=>lab.close();
  action('report').onclick=()=>window.labReport(lab.id);

  function renderLog() {
    const log=saved.get(type);
    rows.replaceChildren();
    log.forEach(({conditions,measurement,answer},index)=>{
      const row=rows.insertRow();
      [index+1,conditions,measurement,answer].forEach(value=>row.insertCell().textContent=value);
    });
    find('.mech-history').hidden=!log.length;
    find('[data-report-summary]').textContent=log.length?'Kết quả gần nhất '+log.at(-1).answer+'.':'';
  }
  action('record').onclick=()=>{
    if(!result||recorded)return;
    const observation=isSurface()?{
      conditions:`D = ${size.value} mm, d = ${parameters.d} mm`,
      measurement:`F₀ = ${fmt(tare)} mN, Fₘₐₓ = ${fmt(peak)} mN`,
      answer:'σ = '+fmt(result.sigma,4)+' N/m'
    }:{
      conditions:`${fluids[fluidKey].name}, r = ${fmt(+size.value,1)} mm`,
      measurement:`Δt = ${fmt(result.delta)} s, s = 12 cm`,
      answer:'η = '+fmt(result.eta)+' Pa·s'
    };
    saved.get(type).push(observation);
    recorded=true;
    renderLog();
    info('Đã ghi kết quả vào báo cáo.');
    update();
  };
  const observer=new ResizeObserver(draw);
  lab.addEventListener('close',()=>{
    stop();
    observer.disconnect();
    document.body.style.overflow=oldOverflow;
  });
  window.openFluidMeasurement=id=>{
    if(lab.open)return;
    type=id;
    const spec=specs[type], surface=isSurface();
    find('#fluid-measurement-title').textContent=spec.title;
    canvas.setAttribute('aria-label',spec.description);
    find('[data-report-theory]').textContent=spec.theory;
    find('[data-method]').textContent=spec.method;
    find('label[for=fluid-size]').textContent=spec.setting.label;
    const {min,max,step}=spec.setting;
    Object.assign(size,{min,max,step});
    action('run').textContent=surface?'Kéo vòng':'Thả bi';
    find('.fluid-options').hidden=surface;
    action('tare').hidden=!surface;
    find('.fluid-extra').textContent=surface?'Vòng kim loại đã gắn vào lực kế.':'Bi thép có khối lượng riêng 7.850 kg/m³.';
    (surface?['Lực hiện tại','Lực ban đầu F₀','Lực cực đại']:['Thời gian Δt','Khoảng cách hai mốc','Độ nhớt η']).forEach((text,i)=>setText(headings[i],text));
    renderLog();
    oldOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    lab.showModal();
    action('reset').click();
    observer.observe(canvas);
  };
})();
