(() => {
  'use strict';

  const id='liquidExpansionComparison';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label')};
  const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
  const initial=20, minBath=35, maxBath=70, initialVolume=100, tubeArea=Math.PI*.3**2;
  const waterDensities=[998.21,995.65,992.22,988.04,983.20,977.76];
  const format=new Intl.NumberFormat('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1});
  const cm=value=>format.format(value)+' cm';
  const ease=value=>value*value*(3-2*value);
  let mounted=false, renderScene, ui, phase, temperature, target, saved, recorded, frame=0, start;

  const css=document.createElement('style');
  css.textContent=`
    #lab[data-liquid-expansion] .surface{padding:6px;min-width:0}
    #lab[data-liquid-expansion] #drawing{display:block;width:100%;height:auto;max-height:75dvh;border-radius:12px;background:#e6f0f2}
    #lab[data-liquid-expansion] button{min-height:44px;min-width:44px}
    #lab[data-liquid-expansion] button:disabled{opacity:.49;cursor:not-allowed}
    .lx-controls{display:grid;gap:7px}
    .lx-controls>button{margin:0;border:1px solid #b8d1da;border-radius:10px;background:#edf6f8;color:#245767;
      padding:8px 11px;font-size:14px;line-height:1.25}
    .lx-controls>button[aria-current=step]{background:#176774;border-color:#176774;color:#fff;font-weight:750}
    .lx-temperature{padding:7px 9px;border:1px solid #d6e6eb;border-radius:9px;background:#f6fbfc}
    .lx-temperature label{display:flex;justify-content:space-between;gap:8px;margin:0;font-size:14px;color:#285464;font-weight:690}
    .lx-temperature output{white-space:nowrap}
    .lx-status,.lx-summary{margin:0;padding:8px 10px;border-radius:9px;background:#e8f4f6;color:#265464;font-size:14px;line-height:1.4}
    .lx-summary{margin-top:8px}
    .lx-readings{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .lx-readings div{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid #d8e6e9}
    .lx-readings dd{margin:0;text-align:right;font-weight:750;white-space:nowrap}
    .lx-table{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
    .lx-table caption{text-align:left;margin-bottom:4px;font-weight:700}
    .lx-table th,.lx-table td{padding:4px 3px;border:1px solid #d5e5eb}
    @media(min-width:850px){#lab[data-liquid-expansion] .panel{grid-template-columns:minmax(0,1fr) minmax(275px,322px);gap:10px}}
  `;
  document.head.append(css);

  function heights(temp){
    const difference=temp-initial;
    const index=Math.min(4,Math.floor(difference/10));
    const interval=difference/10-index;
    const water=waterDensities[index]+(waterDensities[index+1]-waterDensities[index])*interval;
    return [1.10e-3*difference,waterDensities[0]/water-1,.68e-3*difference]
      .map(fraction=>initialVolume*fraction/tubeArea);
  }

  function render(filled,pouring){
    const levels=heights(temperature);
    renderScene({heights:levels,marked:phase!=='setup',filled,pouring,
      bath:phase==='warming'||phase==='settled'?'Khay nước nóng · '+target+' °C':'Khay chung của ba bình'});
    const values=[format.format(temperature)+' °C',...levels.map(cm)];
    ui.values.forEach((node,index)=>{
      if(node.textContent!==values[index])node.textContent=values[index];
    });
  }

  function syncControls(){
    const next={setup:'mark',marked:'heat'}[phase];
    for(const [action,button] of [['mark',ui.mark],['heat',ui.heat]]){
      button.disabled=action!==next;
      if(button.disabled)button.removeAttribute('aria-current');
      else button.setAttribute('aria-current','step');
    }
    ui.range.disabled=phase==='warming'||phase==='settled';
    ui.range.value=String(target);
    ui.output.value=target+' °C';
    ui.down.disabled=ui.range.disabled||target===minBath;
    ui.up.disabled=ui.range.disabled||target===maxBath;
    ui.status.textContent={
      setup:'Ba cột đang ngang nhau ở 20 °C. Đánh dấu mực ban đầu.',
      marked:'Chọn nhiệt độ nước trong khay rồi rót nước nóng.',
      warming:'Ba bình đang ấm lên trong cùng một khay. Quan sát các cột dâng dần.',
      settled:'Ba bình đã đạt cùng nhiệt độ. Đọc độ dâng từ vạch đỏ rồi ghi kết quả.'
    }[phase];
    record.disabled=phase!=='settled'||recorded;
  }

  function reset(){
    cancelAnimationFrame(frame);
    temperature=initial;
    phase='setup';
    recorded=false;
    syncControls();
    render(0,0);
  }

  function finish(){
    phase='settled';
    temperature=target;
    syncControls();
    render(1,0);
  }

  function animate(now){
    if(!mounted||cur?.id!==id||phase!=='warming')return;
    start??=now;
    const progress=(now-start)/5300;
    if(progress>=1){finish();return;}
    const fill=Math.min(1,progress/.24);
    const warming=ease(Math.max(0,(progress-.11)/.89));
    temperature=initial+(target-initial)*warming;
    render(ease(fill),Math.sin(Math.PI*fill));
    frame=requestAnimationFrame(animate);
  }

  function showRecords(){
    if(!saved.length){
      records.textContent='Chưa ghi kết quả đo.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="lx-table"><caption>Độ dâng so với vạch ban đầu</caption><thead><tr>
      <th scope="col">Nhiệt độ (°C)</th><th scope="col">Rượu (cm)</th><th scope="col">Nước (cm)</th><th scope="col">Dầu (cm)</th>
      </tr></thead><tbody>${saved.map(({temp,levels})=>`<tr><td>${temp}</td>${levels.map(level=>`<td>${format.format(level)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const {temp,levels:[alcohol,water,oil]}=saved.at(-1);
    ui.summary.hidden=false;
    ui.summary.textContent=`Ở ${temp} °C, cột rượu dâng ${cm(alcohol)}, dầu ${cm(oil)} và nước ${cm(water)}. Rượu nở nhiều nhất, nước nở ít nhất trong mô phỏng.`;
  }

  function mountControls(){
    controls.innerHTML=`<div class="lx-controls">
      <button type="button" data-lx="mark">1. Đánh dấu mức ban đầu</button>
      <div class="lx-temperature">
        <label for="lx-target">Nhiệt độ nước nóng <output for="lx-target"></output></label>
        <div class="touch-stepper">
          <button type="button" data-lx="down" aria-label="Giảm nhiệt độ 1 °C">−</button>
          <input type="range" id="lx-target" min="${minBath}" max="${maxBath}" step="1" value="60">
          <button type="button" data-lx="up" aria-label="Tăng nhiệt độ 1 °C">+</button>
        </div>
      </div>
      <button type="button" data-lx="heat">2. Rót nước nóng vào khay</button>
      <button type="button" data-lx="reset">Đặt lại lượt</button>
      <p class="lx-status" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="lx-readings">
      <div><dt>Nhiệt độ ba bình</dt><dd data-lx-reading="temperature"></dd></div>
      <div><dt>Độ dâng cột rượu</dt><dd data-lx-reading="alcohol"></dd></div>
      <div><dt>Độ dâng cột nước</dt><dd data-lx-reading="water"></dd></div>
      <div><dt>Độ dâng cột dầu</dt><dd data-lx-reading="oil"></dd></div>
    </dl><p class="lx-summary" data-report-summary hidden></p>`;
    const action=key=>controls.querySelector(`[data-lx=${key}]`);
    ui={mark:action('mark'),heat:action('heat'),range:$('lx-target'),output:controls.querySelector('output'),
      down:action('down'),up:action('up'),status:controls.querySelector('[role=status]'),
      values:[...readout.querySelectorAll('[data-lx-reading]')],summary:readout.querySelector('[data-report-summary]')};
    function setTarget(value){
      target=value;
      syncControls();
    }
    ui.range.oninput=()=>setTarget(ui.range.valueAsNumber);
    ui.down.onclick=()=>setTarget(target-1);
    ui.up.onclick=()=>setTarget(target+1);
    ui.mark.onclick=()=>{
      phase='marked';
      syncControls();
      render(0,0);
    };
    ui.heat.onclick=()=>{
      if(reducedMotion.matches){finish();return;}
      phase='warming';
      start=null;
      syncControls();
      frame=requestAnimationFrame(animate);
    };
    action('reset').onclick=reset;
  }

  function clean(){
    if(!mounted)return;
    cancelAnimationFrame(frame);
    mounted=false;
    delete lab.dataset.liquidExpansion;
    delete lab.dataset.labReportId;
    scene.setAttribute('viewBox','0 0 640 420');
    if(previous.label===null)scene.removeAttribute('aria-label');
    else scene.setAttribute('aria-label',previous.label);
    record.disabled=false;
    renderScene=null;
    ui=null;
  }

  window.draw=function(){
    if(cur?.id!==id){clean();return previous.draw.apply(this,arguments);}
    if(mounted)return;
    mounted=true;
    lab.dataset.liquidExpansion='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 1050 590');
    scene.setAttribute('aria-label','Ba bình rượu, nước và dầu với các ống thủy tinh cùng tiết diện trong một khay nước nóng');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeLiquidExpansionScene(scene);
    mountControls();
    saved=[];
    target=ui.range.valueAsNumber;
    $('hint').textContent='Mỗi bình chứa 100 mL ở 20 °C. Các ống có cùng đường kính trong 6 mm. Dùng thước để so sánh độ dâng.';
    reset();
    showRecords();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(phase!=='settled'||recorded)return;
    saved.push({temp:temperature,levels:heights(temperature)});
    recorded=true;
    showRecords();
    syncControls();
  };
  window.resetData=function(){
    if(cur?.id!==id)return previous.resetData.apply(this,arguments);
    saved=[];
    recorded=false;
    showRecords();
    syncControls();
  };
})();
