(() => {
  'use strict';

  const id='bimetalThermostat';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const ambient=20, maximum=140, trip=60;
  const length=90, thickness=.5, expansionDifference=5e-6;
  // Small-deflection estimate for bonded layers of equal thickness and similar stiffness.
  const millimetresPerDegree=.75*expansionDifference*length**2/thickness;
  const fmt=new Intl.NumberFormat('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1});
  const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
  let mounted=false, renderScene, ui, application, heating, temperature, saved, frame=0, lastTime;

  const css=document.createElement('style');
  css.textContent=`
    #lab[data-bimetal] .surface{padding:6px;min-width:0}
    #lab[data-bimetal] #drawing{display:block;width:100%;height:auto;max-height:75dvh;border-radius:12px;background:#e4eff2}
    #lab[data-bimetal] button{min-width:44px;min-height:44px}
    #lab[data-bimetal] button:disabled{opacity:.48;cursor:not-allowed}
    .bb-controls{display:grid;gap:7px}
    .bb-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .bb-controls button{margin:0;border:1px solid #b9d2dc;border-radius:10px;background:#edf6f9;color:#25576b;
      padding:8px 10px;font-size:14px;line-height:1.2}
    .bb-modes button[aria-pressed=true]{background:#d5edf2;border-color:#88b9c7;color:#194858;font-weight:730}
    .bb-controls button[data-bb-action=heat]{background:#196370;border-color:#196370;color:#fff;font-weight:750}
    .bb-status,.bb-summary{margin:0;padding:8px 10px;border-radius:9px;background:#e8f4f5;color:#254e5b;font-size:14px;line-height:1.4}
    .bb-summary{margin-top:8px}
    .bb-readings{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .bb-readings div{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #d6e6eb}
    .bb-readings div[hidden]{display:none}
    .bb-readings dd{margin:0;text-align:right;font-weight:750;white-space:nowrap}
    .bb-table{width:100%;border-collapse:collapse;text-align:center;font-size:12px}
    .bb-table caption{text-align:left;margin-bottom:4px;font-weight:700}
    .bb-table th,.bb-table td{padding:4px 3px;border:1px solid #d3e4e9}
    g[id^=bb-flame-][opacity="1"] .bb-flame-body{transform-origin:0 -27px;animation:bb-flicker .75s infinite alternate ease-in-out}
    @keyframes bb-flicker{0%{transform:rotate(-2deg) scale(.96,.96)}100%{transform:rotate(3deg) scale(1.015,1.04)}}
    @media(prefers-reduced-motion:reduce){g[id^=bb-flame-][opacity="1"] .bb-flame-body{animation:none}}
    @media(min-width:850px){#lab[data-bimetal] .panel{grid-template-columns:minmax(0,1fr) minmax(280px,330px);gap:10px}}
  `;
  document.head.append(css);

  function observation(){
    const degrees=Math.round(temperature*10)/10;
    const closed=degrees<=trip;
    const distance=millimetresPerDegree*(degrees-(application?trip:ambient));
    return {degrees,closed,displacement:Math.max(0,distance),application,heating};
  }

  function write(node,text){
    if(node.textContent!==text)node.textContent=text;
  }

  function render(){
    const data=observation();
    lab.toggleAttribute('data-bimetal-application',application);
    lab.toggleAttribute('data-bimetal-closed',application&&data.closed);
    for(const mode of ui.modes)mode.setAttribute('aria-pressed',String((mode.dataset.bbMode==='circuit')===application));
    ui.heat.setAttribute('aria-pressed',String(heating));
    write(ui.heat,heating?'Tắt đèn cồn':'Bật đèn cồn');
    const status=application?
      data.closed?'K đang đóng. Đèn báo sáng.':'Đầu băng đã rời K. Đèn báo tắt.':
      data.degrees>ambient?'Đầu tự do cong về phía lớp thép.':'Băng kép gần thẳng ở nhiệt độ ban đầu.';
    write(ui.status,status);
    write(ui.temperature,fmt.format(data.degrees)+' °C');
    write(ui.displacementName,application?'Khe hở tại K':'Độ lệch đầu băng');
    write(ui.displacement,fmt.format(data.displacement)+' mm');
    write(ui.contact,data.closed?'Đóng':'Mở');
    write(ui.lamp,data.closed?'Sáng đỏ':'Tắt');
    ui.circuitReadings.forEach(row=>row.hidden=!application);
    renderScene(data);
    const last=saved.at(-1);
    record.disabled=last?.application===application&&last.heating===heating&&last.degrees===data.degrees;
  }

  function tick(now){
    if(!mounted||cur?.id!==id)return;
    if(lastTime!==null){
      const elapsed=Math.min(.15,(now-lastTime)/1000);
      temperature=heating?Math.min(maximum,temperature+30*elapsed):Math.max(ambient,temperature-20*elapsed);
    }
    lastTime=now;
    render();
    if(temperature!==(heating?maximum:ambient))frame=requestAnimationFrame(tick);
  }

  function toggleHeat(){
    heating=!heating;
    cancelAnimationFrame(frame);
    if(reducedMotion.matches)temperature=heating?maximum:ambient;
    else{
      lastTime=null;
      frame=requestAnimationFrame(tick);
    }
    render();
  }

  function reset(){
    cancelAnimationFrame(frame);
    heating=false;
    temperature=ambient;
    render();
  }

  function showRecords(){
    if(!saved.length){
      records.textContent='Chưa ghi quan sát.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="bb-table"><caption>Quan sát băng kép</caption><thead><tr>
      <th scope="col">Chế độ</th><th scope="col">Nhiệt độ (°C)</th><th scope="col">Độ lệch hoặc khe hở (mm)</th>
      <th scope="col">K</th><th scope="col">Đèn báo</th></tr></thead><tbody>${saved.map(data=>
      `<tr><td>${data.application?'Mạch tự ngắt':'Băng kép'}</td><td>${fmt.format(data.degrees)}</td><td>${fmt.format(data.displacement)}</td>
      <td>${data.application?(data.closed?'Đóng':'Mở'):'—'}</td><td>${data.application?(data.closed?'Sáng đỏ':'Tắt'):'—'}</td></tr>`
      ).join('')}</tbody></table>`;
    ui.summary.hidden=false;
    const last=saved.at(-1);
    ui.summary.textContent=last.application?
      `Ở ${fmt.format(last.degrees)} °C, K ${last.closed?'đóng và đèn sáng đỏ':'mở và đèn tắt'}. Ngưỡng tự ngắt trong mô hình là ${trip} °C.`:
      last.degrees>ambient?'Đồng nở dài nhiều hơn thép. Đầu tự do của băng kép cong về phía thép.':'Ở nhiệt độ ban đầu, băng kép gần thẳng.';
  }

  function mountControls(){
    controls.innerHTML=`<div class="bb-controls">
      <div class="bb-modes" role="group" aria-label="Chế độ thí nghiệm">
        <button type="button" data-bb-mode="strip">Quan sát băng kép</button>
        <button type="button" data-bb-mode="circuit">Mạch tự ngắt</button>
      </div>
      <button type="button" data-bb-action="heat" aria-pressed="false">Bật đèn cồn</button>
      <button type="button" data-bb-action="reset">Đặt lại lượt</button>
      <p class="bb-status" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="bb-readings">
      <div><dt>Nhiệt độ băng kép</dt><dd data-bb-reading="temperature"></dd></div>
      <div><dt data-bb-reading="displacementName"></dt><dd data-bb-reading="displacement"></dd></div>
      <div data-bb-circuit><dt>Ngưỡng tự ngắt</dt><dd>${trip} °C</dd></div>
      <div data-bb-circuit><dt>Tiếp điểm K</dt><dd data-bb-reading="contact"></dd></div>
      <div data-bb-circuit><dt>Đèn báo</dt><dd data-bb-reading="lamp"></dd></div>
    </dl><p class="bb-summary" data-report-summary hidden></p>`;
    const action=key=>controls.querySelector(`[data-bb-action=${key}]`);
    const reading=key=>readout.querySelector(`[data-bb-reading=${key}]`);
    ui={modes:[...controls.querySelectorAll('[data-bb-mode]')],heat:action('heat'),status:controls.querySelector('[role=status]'),
      temperature:reading('temperature'),displacementName:reading('displacementName'),displacement:reading('displacement'),
      contact:reading('contact'),lamp:reading('lamp'),circuitReadings:[...readout.querySelectorAll('[data-bb-circuit]')],
      summary:readout.querySelector('[data-report-summary]')};
    for(const mode of ui.modes)mode.onclick=()=>{
      application=mode.dataset.bbMode==='circuit';
      render();
    };
    ui.heat.onclick=toggleHeat;
    action('reset').onclick=reset;
  }

  function clean(){
    if(!mounted)return;
    cancelAnimationFrame(frame);
    mounted=false;
    delete lab.dataset.bimetal;
    delete lab.dataset.bimetalApplication;
    delete lab.dataset.bimetalClosed;
    delete lab.dataset.labReportId;
    scene.setAttribute('viewBox','0 0 640 420');
    if(previous.label===null)scene.removeAttribute('aria-label');
    else scene.setAttribute('aria-label',previous.label);
    record.disabled=false;
    record.textContent=previous.recordLabel;
    renderScene=null;
    ui=null;
  }

  window.draw=function(){
    if(cur?.id!==id){clean();return previous.draw.apply(this,arguments);}
    if(mounted)return;
    mounted=true;
    lab.dataset.bimetal='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 1000 590');
    scene.setAttribute('aria-label','Băng kép đồng–thép, đèn cồn và mạch điện với tiếp điểm K');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeBimetalScene(scene);
    mountControls();
    saved=[];
    application=true;
    record.textContent='Ghi quan sát';
    $('hint').textContent='Độ cong được phóng đại trong hình. Thời gian nóng lên và nguội đi được rút ngắn để tiện quan sát.';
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
