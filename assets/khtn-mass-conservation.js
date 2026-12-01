(() => {
  'use strict';

  const id='massConservation';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label')};
  const narrow=matchMedia('(max-width:600px)'), reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
  // The model weighs the sealed apparatus and both solutions in hundredths of a gram.
  const modelMass=8642+1015+102;
  const number=new Intl.NumberFormat('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const grams=value=>number.format(value/100);
  const observation='Xuất hiện kết tủa trắng BaSO₄.';
  const dispenseTime=1650, settlingTime=2300;
  const ease=t=>t*t*(3-2*t);
  let mounted=false, renderScene, ui, phase, before, after, saved, frame=0, startTime;

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-mass-conservation] .surface{padding:6px;min-width:0}
    #lab[data-mass-conservation] #drawing{display:block;width:100%;height:auto;max-height:75dvh;border-radius:12px;background:#e4f0f2}
    #lab[data-mass-conservation] button{min-width:44px;min-height:44px}
    #lab[data-mass-conservation] button[onclick="capture()"]{display:none}
    .mass-controls{display:grid;gap:7px}
    .mass-controls button{margin:0;text-align:left;border:1px solid #bdd6dd;border-radius:10px;
      color:#17485a;background:#eef6f8;padding:8px 12px;font-size:14px;line-height:1.2}
    .mass-controls button:disabled{opacity:.49;cursor:not-allowed}
    .mass-controls button[aria-current=step]{background:#17646b;border-color:#17646b;color:#fff;font-weight:750}
    .mass-note,.mass-summary{margin:0;padding:9px 10px;border-radius:9px;background:#e7f4f4;color:#214f57;font-size:14px;line-height:1.4}
    .mass-summary{margin-top:8px}
    .mass-readings{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .mass-readings div{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #d5e4e8}
    .mass-readings dd{margin:0;font-weight:750;text-align:right;white-space:nowrap}
    .mass-equation{margin:8px 0 0;font-size:14px;color:#234e63;font-weight:720;line-height:1.5}
    .mass-results{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
    .mass-results caption{text-align:left;margin-bottom:5px;font-weight:700}
    .mass-results th,.mass-results td{padding:4px;border:1px solid #d1e3e8}
    @media(min-width:850px){#lab[data-mass-conservation] .panel{grid-template-columns:minmax(0,1fr) minmax(285px,340px);gap:10px}}
    @media(max-width:600px){#lab[data-mass-conservation] .mass-annotation{display:none}}
  `;
  document.head.append(style);

  function layout(){
    scene.setAttribute('viewBox',narrow.matches?'235 28 480 561':'0 0 960 620');
  }

  function syncControls(){
    const next={ready:'before',weighed:'mix',settled:'after'}[phase];
    for(const button of ui.steps){
      const current=button.dataset.massAction===next;
      button.disabled=!current;
      if(current)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    ui.note.textContent={
      ready:'Bình kín có 10 mL dung dịch BaCl₂. Dung dịch Na₂SO₄ nằm trong ống nhỏ giọt.',
      weighed:'Bóp bóng cao su để đưa Na₂SO₄ xuống bình.',
      reacting:'Hai dung dịch đang tiếp xúc. Quan sát sự xuất hiện của chất rắn màu trắng.',
      settled:'Cân đã ổn định. Ghi mᵦ sau khi quan sát kết tủa trắng.',
      recorded:'Đã ghi hai số chỉ. So sánh mₐ và mᵦ ở bảng kết quả.'
    }[phase];
    ui.before.textContent=before===null?'—':grams(before)+' g';
    ui.after.textContent=after===null?'—':grams(after)+' g';
    ui.delta.textContent=after===null?'—':grams(after-before)+' g';
  }

  function render(transfer=0,settling=0,squeeze=0){
    const cloud=ease(Math.min(1,transfer*3))*(1-.76*settling);
    renderScene({transfer,cloud,settling,squeeze,reading:phase==='reacting'?'— — —':grams(modelMass)});
  }

  function showRecords(){
    if(!saved.length){
      records.textContent='Chưa ghi kết quả đo.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="mass-results"><caption>Khối lượng toàn hệ</caption><thead><tr>
      <th scope="col">Lần</th><th scope="col">mₐ (g)</th><th scope="col">mᵦ (g)</th><th scope="col">mᵦ − mₐ (g)</th>
      <th scope="col">Quan sát</th></tr></thead><tbody>${saved.map(({before,after},i)=>
        `<tr><td>${i+1}</td><td>${grams(before)}</td><td>${grams(after)}</td><td>${grams(after-before)}</td><td>${observation}</td></tr>`
      ).join('')}</tbody></table>`;
    ui.summary.hidden=false;
    const last=saved.at(-1);
    ui.summary.textContent=`${observation} mₐ = ${grams(last.before)} g và mᵦ = ${grams(last.after)} g. Khối lượng của hệ kín được bảo toàn.`;
  }

  function reset(){
    cancelAnimationFrame(frame);
    phase='ready';
    before=after=null;
    render();
    syncControls();
  }

  function finishMix(){
    phase='settled';
    render(1,1);
    syncControls();
  }

  function animate(now){
    if(!mounted||cur?.id!==id||phase!=='reacting')return;
    startTime??=now;
    const elapsed=now-startTime;
    if(elapsed>=dispenseTime+settlingTime){finishMix();return;}
    const transfer=Math.min(1,elapsed/dispenseTime);
    const settling=ease(Math.max(0,(elapsed-dispenseTime)/settlingTime));
    render(ease(transfer),settling,Math.sin(Math.PI*transfer));
    frame=requestAnimationFrame(animate);
  }

  function mix(){
    if(phase!=='weighed')return;
    if(reducedMotion.matches){finishMix();return;}
    phase='reacting';
    startTime=null;
    syncControls();
    frame=requestAnimationFrame(animate);
  }

  function mountControls(){
    controls.innerHTML=`<div class="mass-controls">
      <button type="button" data-mass-action="before">1. Ghi khối lượng trước mₐ</button>
      <button type="button" data-mass-action="mix">2. Bóp ống nhỏ giọt</button>
      <button type="button" data-mass-action="after">3. Ghi khối lượng sau mᵦ</button>
      <button type="button" data-mass-action="reset">Đặt lại lượt</button>
      <p class="mass-note" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="mass-readings">
      <div><dt>Trước phản ứng mₐ</dt><dd data-mass-reading="before">—</dd></div>
      <div><dt>Sau phản ứng mᵦ</dt><dd data-mass-reading="after">—</dd></div>
      <div><dt>Chênh lệch mᵦ − mₐ</dt><dd data-mass-reading="delta">—</dd></div>
    </dl><p class="mass-equation">Na₂SO₄ + BaCl₂ → BaSO₄↓ + 2NaCl</p>
    <p class="mass-summary" data-report-summary hidden></p>`;
    const action=key=>controls.querySelector(`[data-mass-action=${key}]`);
    const value=key=>readout.querySelector(`[data-mass-reading=${key}]`);
    ui={steps:[action('before'),action('mix'),action('after')],note:controls.querySelector('[role=status]'),
      before:value('before'),after:value('after'),delta:value('delta'),summary:readout.querySelector('[data-report-summary]')};
    action('before').onclick=action('after').onclick=()=>window.capture();
    action('mix').onclick=mix;
    action('reset').onclick=reset;
  }

  function clean(){
    if(!mounted)return;
    cancelAnimationFrame(frame);
    mounted=false;
    narrow.removeEventListener('change',layout);
    delete lab.dataset.massConservation;
    delete lab.dataset.labReportId;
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
    lab.dataset.massConservation='';
    lab.dataset.labReportId=id;
    scene.setAttribute('aria-label','Cân điện tử với bình tam giác kín và ống nhỏ giọt gắn trên nút bình');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    layout();
    narrow.addEventListener('change',layout);
    renderScene=window.makeMassConservationScene(scene);
    mountControls();
    saved=[];
    $('hint').textContent='Cân cả bình, nút, ống nhỏ giọt và toàn bộ dung dịch. Số chỉ mô phỏng đến 0,01 g.';
    reset();
    showRecords();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(phase==='ready'){
      before=modelMass;
      phase='weighed';
    }else if(phase==='settled'){
      after=modelMass;
      saved.push({before,after});
      phase='recorded';
      showRecords();
    }else return;
    syncControls();
  };
  window.resetData=function(){
    if(cur?.id!==id)return previous.resetData.apply(this,arguments);
    saved=[];
    if(phase==='recorded'){
      after=null;
      phase='settled';
      syncControls();
    }
    showRecords();
  };
})();
