(() => {
  'use strict';

  const COLOR='additiveColor', EYE='eyeRefraction';
  const svg=document.getElementById('drawing'), lab=document.getElementById('lab');
  const sliders=document.getElementById('sliders'), readout=document.getElementById('readout');
  const hint=document.getElementById('hint');
  const previousDraw=window.draw, previousBack=window.back, previousCapture=window.capture;
  const previousLabel=svg.getAttribute('aria-label');
  const decimal=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
  const millimeters=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-light-lab] .surface { padding:6px; }
    #lab[data-light-lab] #drawing { display:block;width:100%;height:auto;max-height:min(72dvh,715px);border-radius:12px;border:1px solid #bdd2e2; }
    #lab[data-light-lab] #hint { padding:0 7px;color:#385773; }
    .light-controls { display:grid;gap:9px;margin-top:9px; }
    .light-choices { display:flex;flex-wrap:wrap;gap:5px;margin-top:4px; }
    #lab[data-light-lab] .light-choices button { min-width:44px;min-height:44px;padding:6px 8px;background:#eef5fe;color:#193e63;box-shadow:none;border:1px solid #bcd1e7; }
    #lab[data-light-lab] .light-choices button[aria-pressed=true] { background:#1d52ad;color:white;border-color:#1d52ad; }
    .light-data { margin:0;font-size:14px;font-variant-numeric:tabular-nums; }
    .light-data div { display:flex;justify-content:space-between;gap:6px;padding:4px 0;border-bottom:1px solid #dfe9f3; }
    .light-data dd { margin:0;font-weight:700;text-align:right; }
    .light-swatch { display:block;height:38px;border:1px solid #7a93a5;border-radius:6px;margin-bottom:6px; }

    #lab[data-light-lab=eyeRefraction] #drawing { max-height:min(76dvh,790px); }
    .eye-controls { gap:10px; }
    .eye-control-card { padding:9px 10px; border-radius:11px;background:#f8fbfe;border:1px solid #d8e6ef; }
    .eye-control-card strong { color:#24536a; }
    .eye-control-card .eye-range label { display:flex;gap:5px;justify-content:space-between;align-items:baseline;margin:5px 0 0; }
    .eye-control-card .eye-range output { color:#224760;font-weight:700;text-align:right; }
    #lab[data-light-lab=eyeRefraction] .eye-toggle { display:flex;gap:8px;align-items:center;min-height:44px;margin:0;cursor:pointer; }
    #lab[data-light-lab=eyeRefraction] #eye-suggest { min-height:44px;margin-top:3px;padding:7px 10px;background:#146b66;color:#fff; }
    #lab[data-light-lab=eyeRefraction] #readout { margin-block:10px; }
    #lab[data-light-lab=eyeRefraction] .eye-range[hidden] { display:none!important; }
    @media(min-width:850px){#lab[data-light-lab] .panel{grid-template-columns:minmax(0,1fr) minmax(260px,315px);gap:10px;}}
  `;
  document.head.append(style);

  function text(x,y,content,options={}) {
    const {color='#d7ecf5',size=17,align='start'}=options;
    return `<text x="${x}" y="${y}" fill="${color}" text-anchor="${align}" font-family="Arial,sans-serif" font-size="${size}" font-weight="700">${content}</text>`;
  }
  function stroke(points,color,width=2,dash='',opacity=1) {
    return `<polyline points="${points.map(pair=>pair.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  function writeReadout(rows,before='') {
    readout.innerHTML=before+'<dl class="light-data">'+rows.map(([key,value])=>
      `<div><dt>${key}</dt> <dd>${value}</dd></div>`).join('')+'</dl>';
  }

  const channels=[['red','Đỏ','#ff686a',[590,243]],['green','Lục','#57f1a0',[705,243]],['blue','Lam','#6a9eff',[647,344]]];
  const presets=[
    ['Trắng',[100,100,100]],['Vàng',[100,100,0]],['Lục lam',[0,100,100]],
    ['Đỏ tía',[100,0,100]],['Tắt cả ba',[0,0,0]]
  ];
  function channelByte(percent) {
    const x=percent/100;
    return Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055));
  }
  const hex=values=>'#'+values.map(value=>value.toString(16).padStart(2,'0')).join('').toUpperCase();
  function colorName(levels) {
    if(levels.every(x=>x===0))return 'Không có ánh sáng';
    if(levels.every(x=>x===levels[0]))return levels[0]===100?'Trắng':'Trung tính';
    const on=levels.filter(x=>x>0);
    if(!on.every(x=>x===on[0]))return 'Màu hỗn hợp';
    return ({'100':'Đỏ','010':'Lục','001':'Lam','110':'Vàng','011':'Lục lam','101':'Đỏ tía'})[levels.map(x=>+(x>0)).join('')]||'Màu hỗn hợp';
  }

  function colorControls() {
    if(sliders.querySelector('[data-light-controls]'))return;
    const panel=document.createElement('div');
    panel.className='light-controls';panel.dataset.lightControls='';
    const choices=document.createElement('div');
    choices.className='light-choices';
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label','Chọn hỗn hợp đèn RGB');
    presets.forEach(([name,values],index)=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=name;button.dataset.preset=index;
      button.onclick=()=>{
        channels.forEach(([id],i)=>{
          vals[id]=values[i];document.getElementById('s_'+id).value=values[i];
        });
        draw();
      };
      choices.append(button);
    });
    panel.append(choices);sliders.append(panel);
  }

  function drawColor() {
    colorControls();
    const levels=channels.map(([id])=>vals[id]), bytes=levels.map(channelByte), mixed=hex(bytes);
    sliders.querySelectorAll('[data-preset]').forEach(button=>{
      button.setAttribute('aria-pressed',presets[+button.dataset.preset][1].every((x,i)=>x===levels[i]));
    });
    const led=channels.map(([id,label,accent,[x,y]],i)=>{
      const sy=159+i*134, rgb=hex(bytes.map((value,j)=>i===j?value:0));
      document.getElementById('v_'+id).textContent=levels[i]+' %';
      return {
        source:`<path d="M267 ${sy-23}L${x+66} ${y-63}L${x+59} ${y+62}L267 ${sy+23}Z" fill="${accent}" opacity="${levels[i]*.00125}"/>
          <rect x="74" y="${sy-43}" width="192" height="85" rx="12" fill="url(#rgb-case)" stroke="#6689a5"/>
          <ellipse cx="242" cy="${sy}" rx="37" ry="35" fill="#13283a" stroke="#7290a6" stroke-width="3"/>
          <ellipse cx="244" cy="${sy}" rx="26" ry="26" fill="${rgb}"/>
          ${text(100,sy-2,label,{color:accent,size:21})}${text(101,sy+22,levels[i]+' %',{size:14})}`,
        disc:`<circle cx="${x}" cy="${y}" r="132" fill="${rgb}" style="mix-blend-mode:screen"/>`
      };
    });
    svg.innerHTML=`<defs>
      <linearGradient id="rgb-bg" x2="0" y2="1"><stop stop-color="#101f32"/><stop offset="1" stop-color="#16364a"/></linearGradient>
      <linearGradient id="rgb-case" x2="0" y2="1"><stop stop-color="#45677e"/><stop offset="1" stop-color="#20374d"/></linearGradient>
      <pattern id="rgb-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M0 30V0H30" fill="none" stroke="#8cc0d7" opacity=".14"/></pattern>
      <clipPath id="rgb-screen"><rect x="414" y="89" width="457" height="412" rx="16"/></clipPath>
      </defs><rect width="960" height="570" fill="url(#rgb-bg)"/><rect width="960" height="570" fill="url(#rgb-grid)"/>
      <rect x="405" y="80" width="475" height="430" rx="21" fill="#29475b" stroke="#86a7b8"/>
      ${led.map(light=>light.source).join('')}
      <g clip-path="url(#rgb-screen)" style="isolation:isolate"><rect x="414" y="89" width="457" height="412" fill="#000"/>${led.map(light=>light.disc).join('')}</g>
      <circle cx="647" cy="271" r="15" fill="none" stroke="#8399a5" stroke-width="2" stroke-dasharray="3 4"/>
      ${text(646,53,'Màn quan sát',{size:22,align:'middle'})}
      ${text(647,540,'Vùng giao ba đèn',{size:17,align:'middle'})}`;
    writeReadout([['Màu vùng giao',colorName(levels)],['RGB hiển thị',bytes.join(' · ')],['Mã màu',mixed]],
      `<span class="light-swatch" style="background:${mixed}" aria-label="Màu ánh sáng vùng giao"></span>`);
    hint.textContent='So sánh vùng vòng tròn đánh dấu với các vùng chỉ nhận một hoặc hai đèn.';
  }

  const conditions={
    normal:{title:'Mắt thường',error:[0,0],limit:4},
    myopia:{title:'Cận thị',error:[2.5,2.5],limit:4},
    hyperopia:{title:'Viễn thị',error:[-2.5,-2.5],limit:4},
    astigmatism:{title:'Loạn thị',error:[2,0],limit:4},
    presbyopia:{title:'Lão thị',error:[0,0],limit:1.25}
  };
  const limits={distance:90,near:10,relaxedPower:60,pupil:4.5};
  const W=1120,H=650,retina=956,lensX=639,axis=304,glassesX=530;
  const distanceAt=value=>value===limits.distance?Infinity:.125*2**(value/10);
  const signedPower=value=>(value>0?'+':value<0?'−':'')+decimal.format(Math.abs(value))+' D';

  function formatDistance(distance) {
    if(!Number.isFinite(distance))return '∞';
    return distance<1?decimal.format(distance*100)+' cm':decimal.format(distance)+' m';
  }
  function pointAt(vergence) {
    if(Math.abs(vergence)<1e-8)return '∞';
    return (vergence<0?'Ảo · ':'')+formatDistance(1/Math.abs(vergence));
  }

  function rangeMarkup(key,label,min,max,step) {
    return `<div class="eye-range" data-eye-range="${key}">
      <label for="eye-${key}">${label} <output id="eye-${key}-value" for="eye-${key}"></output></label>
      <div class="touch-stepper">
        <button type="button" aria-label="Giảm ${label.toLowerCase()}" data-eye-step="-1">−</button>
        <input id="eye-${key}" aria-label="${label}" type="range" min="${min}" max="${max}" step="${step}">
        <button type="button" aria-label="Tăng ${label.toLowerCase()}" data-eye-step="1">+</button>
      </div></div>`;
  }

  function eyeControls() {
    if(sliders.querySelector('[data-light-controls]'))return;
    Object.assign(vals,{eye:'normal',distance:limits.distance,auto:true,wears:false,sphere:0,cylinder:0,toric:false});
    const panel=document.createElement('div');
    panel.className='light-controls eye-controls';panel.dataset.lightControls='';
    panel.innerHTML=`
      <section class="eye-control-card">
        <strong>Con mắt</strong>
        <div class="light-choices" role="group" aria-label="Loại mắt">
          ${Object.entries(conditions).map(([key,{title}])=>`<button type="button" data-eye-case="${key}">${title}</button>`).join('')}
        </div>
        ${rangeMarkup('distance','Khoảng cách vật',0,limits.distance,1)}
        <div class="light-choices" role="group" aria-label="Khoảng cách tham chiếu">
          <button type="button" data-eye-distance="${limits.near}">25 cm</button>
          <button type="button" data-eye-distance="${limits.distance}">Vô cực</button>
        </div>
        <label class="eye-toggle"><input type="checkbox" id="eye-auto" checked> Tự điều tiết</label>
      </section>
      <section class="eye-control-card">
        <strong>Kính đeo</strong>
        <label class="eye-toggle"><input type="checkbox" id="eye-wears"> Đeo kính</label>
        <div class="light-choices" role="group" aria-label="Loại kính">
          <button type="button" data-eye-lens="sphere">Kính cầu</button>
          <button type="button" data-eye-lens="toric">Kính cầu và trụ</button>
        </div>
        ${rangeMarkup('sphere','Độ tụ cầu',-8,12,.25)}
        ${rangeMarkup('cylinder','Độ tụ trụ',-6,6,.25)}
        <button type="button" id="eye-suggest">Chọn kính phù hợp</button>
      </section>`;
    sliders.append(panel);
    panel.querySelectorAll('[data-eye-case]').forEach(button=>button.onclick=()=>{
      vals.eye=button.dataset.eyeCase;
      if(vals.eye==='presbyopia')vals.distance=limits.near;
      draw();
    });
    panel.querySelectorAll('[data-eye-distance]').forEach(button=>button.onclick=()=>{
      vals.distance=+button.dataset.eyeDistance;
      draw();
    });
    panel.querySelectorAll('[data-eye-lens]').forEach(button=>button.onclick=()=>{
      vals.toric=button.dataset.eyeLens==='toric';
      draw();
    });
    for(const key of ['auto','wears']) {
      panel.querySelector('#eye-'+key).onchange=event=>{vals[key]=event.target.checked;draw();};
    }
    panel.querySelectorAll('[data-eye-range]').forEach(group=>{
      const input=group.querySelector('input'),key=group.dataset.eyeRange;
      const inputChanged=()=>{vals[key]=+input.value;draw();};
      input.oninput=inputChanged;
      group.querySelectorAll('[data-eye-step]').forEach(button=>button.onclick=()=>{
        if(+button.dataset.eyeStep<0)input.stepDown();else input.stepUp();
        inputChanged();
      });
    });
    panel.querySelector('#eye-suggest').onclick=()=>{
      const condition=conditions[vals.eye], demand=1/distanceAt(vals.distance);
      const needed=Math.max(0,demand-(vals.auto?condition.limit:0));
      vals.sphere=Math.round((needed-condition.error[1])*4)/4;
      vals.cylinder=condition.error[1]-condition.error[0];
      vals.toric=vals.cylinder!==0;
      vals.wears=vals.sphere!==0||vals.cylinder!==0;
      draw();
    };
  }

  function eyeModel() {
    const eye=conditions[vals.eye],distance=distanceAt(vals.distance),demand=1/distance;
    const sphere=vals.wears?vals.sphere:0;
    const cylinder=vals.wears&&vals.toric?vals.cylinder:0;
    const correcting=[sphere+cylinder,sphere];
    const differences=eye.error.map((error,i)=>error+correcting[i]-demand);
    // Use the common accommodative power that minimizes the average defocus.
    const accommodation=vals.auto?Math.min(eye.limit,Math.max(0,-(differences[0]+differences[1])/2)):0;
    const powers=eye.error.map(error=>limits.relaxedPower+error+accommodation);
    const vergence=differences.map(delta=>limits.relaxedPower+delta+accommodation);
    const offsets=vergence.map(power=>1000*(1/power-1/limits.relaxedPower));
    const blur=vergence.map(power=>limits.pupil*Math.abs(1-power/limits.relaxedPower));
    const split=Math.abs(offsets[0]-offsets[1])>1e-8;
    return {eye,distance,accommodation,powers,offsets,blur,split,sphere,cylinder};
  }

  function updateEyeControls(data) {
    sliders.querySelectorAll('[data-eye-case]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.eyeCase===vals.eye));
    sliders.querySelectorAll('[data-eye-distance]').forEach(button=>button.setAttribute('aria-pressed',+button.dataset.eyeDistance===vals.distance));
    sliders.querySelectorAll('[data-eye-lens]').forEach(button=>{
      button.disabled=!vals.wears;
      button.setAttribute('aria-pressed',(button.dataset.eyeLens==='toric')===vals.toric);
    });
    sliders.querySelector('#eye-auto').checked=vals.auto;
    sliders.querySelector('#eye-wears').checked=vals.wears;
    sliders.querySelectorAll('[data-eye-range]').forEach(group=>{
      const key=group.dataset.eyeRange,input=group.querySelector('input'),out=group.querySelector('output');
      const label=key==='distance'?formatDistance(data.distance):signedPower(vals[key]);
      group.hidden=key==='cylinder'&&!vals.toric;
      input.value=vals[key];
      input.disabled=key!=='distance'&&!vals.wears;
      out.value=label;
      input.setAttribute('aria-valuetext',label);
      group.querySelectorAll('[data-eye-step]').forEach(button=>{
        const boundary=+button.dataset.eyeStep<0?input.min:input.max;
        button.disabled=input.disabled||input.value===boundary;
      });
    });
  }

  function focusLabel(offset) {
    if(Math.abs(offset)<1e-8)return 'Trên võng mạc';
    if(Math.abs(offset)<.005)return offset<0?'Sát trước võng mạc':'Sát sau võng mạc';
    return (offset<0?'Trước':'Sau')+' võng mạc '+decimal.format(Math.abs(offset))+' mm';
  }
  function verdict({offsets,blur,split}) {
    if(offsets.every(offset=>Math.abs(offset)<1e-8))return ['Ảnh hội tụ trên võng mạc','#168060'];
    if(Math.max(...blur)<=.012)return ['Ảnh gần võng mạc · nhìn rõ','#168060'];
    if(split)return ['Hai kinh tuyến hội tụ lệch nhau · nhìn mờ','#b94f30'];
    return [`Ảnh hiện ${offsets[0]<0?'trước':'sau'} võng mạc · nhìn mờ`,'#bd324f'];
  }

  function eyeRays(offset,objectX,finite,power,color,dash,spread) {
    const focalX=retina+Math.max(-125,Math.min(104,offset*72));
    const targetY=axis-spread;
    const startY=finite?axis:targetY;
    const midY=finite?axis-spread*(glassesX-objectX)/(lensX-objectX):targetY;
    const incoming=power===0?[[objectX,startY],[lensX,targetY]]:
      [[objectX,startY],[glassesX,midY-Math.max(-12,Math.min(12,power*1.4))],[lensX,targetY]];
    const endX=Math.min(1105,Math.max(retina+28,focalX+22));
    const yAt=x=>axis+spread*(x-focalX)/(focalX-lensX);
    const landing=[retina,yAt(retina)];
    const before=[...incoming,...(focalX<retina?[[focalX,axis]]:[]),landing];
    const projected=[landing,...(focalX>retina?[[focalX,axis]]:[]),[endX,yAt(endX)]];
    const mirror=points=>points.map(([x,y])=>[x,2*axis-y]);
    return stroke(before,color,2.6,dash)+stroke(mirror(before),color,2.6,dash)+
      stroke(projected,color,2,'4 5',.65)+stroke(mirror(projected),color,2,'4 5',.65)+
      `<circle cx="${focalX}" cy="${axis}" r="5.5" fill="${color}" stroke="#fff" stroke-width="1.2"/>`;
  }

  function drawEye() {
    eyeControls();
    const data=eyeModel();
    updateEyeControls(data);
    const {eye,distance,accommodation,powers,offsets,blur,split,sphere,cylinder}=data;
    const [message,signal]=verdict(data);
    const finite=Number.isFinite(distance);
    const objectX=finite?Math.max(110,365-105*Math.log10(1+distance*10)):108;
    const lensMark=vals.wears?(vals.toric?'Kính cầu và trụ':sphere<0?'Kính phân kỳ':sphere>0?'Kính hội tụ':'Độ tụ kính bằng 0'):'';
    const edge=sphere+cylinder<0?-15:sphere+cylinder>0?23:0;
    const correction=`M${glassesX-10} 219 Q${glassesX-10-edge} ${axis} ${glassesX-10} 389
        H${glassesX+10} Q${glassesX+10+edge} ${axis} ${glassesX+10} 219Z`;
    const blurX=Math.min(9,blur[0]*28),blurY=Math.min(9,blur[1]*28);
    const ink='#244761';
    svg.innerHTML=`<defs>
      <pattern id="eye-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M0 30V0H30" fill="none" stroke="#e4edf4"/></pattern>
      <linearGradient id="eye-wall" x2=".23" y2="1"><stop stop-color="#fff5e4"/><stop offset="1" stop-color="#e5bc9d"/></linearGradient>
      <radialGradient id="eye-gel"><stop stop-color="#f7fbff"/><stop offset="1" stop-color="#cddfec"/></radialGradient>
      <linearGradient id="eye-lens"><stop stop-color="#afdbf0"/><stop offset=".55" stop-color="#f0faff"/><stop offset="1" stop-color="#abd2e7"/></linearGradient>
      <linearGradient id="eye-nerve" x2=".2" y2="1"><stop stop-color="#ffecac"/><stop offset="1" stop-color="#bd9054"/></linearGradient>
      <filter id="eye-shadow" x="-20%" y="-20%" width="140%" height="145%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#2e4c63" flood-opacity=".18"/></filter>
      <filter id="eye-chart-blur" x="-35%" y="-45%" width="170%" height="190%"><feGaussianBlur stdDeviation="${blurX} ${blurY}"/></filter>
      </defs>
      <rect width="${W}" height="${H}" fill="#f5f9fc"/><rect width="${W}" height="${H}" fill="url(#eye-grid)" opacity=".56"/>
      <rect x="305" y="20" width="510" height="46" rx="12" fill="#fbfdff" stroke="#c5d5e0" filter="url(#eye-shadow)"/>
      <rect x="305" y="20" width="6" height="46" rx="3" fill="${signal}"/>
      ${text(561,49,message,{color:ink,size:19,align:'middle'})}
      <path d="M963 339Q1010 345 1078 372Q1092 378 1087 401Q1083 415 1068 411L950 376Z" fill="url(#eye-nerve)" stroke="#b78f5e" stroke-width="2"/>
      ${[0,7,14,21].map(i=>stroke([[963,346+i],[1010,358+i],[1083,382+i]],'#a48661',1.3,'',.72)).join('')}
      <path d="M620 165C710 104 855 96 930 161C1002 223 1008 380 929 447C847 518 710 494 620 441C547 404 543 212 620 165Z" fill="url(#eye-wall)" stroke="#f0decc" stroke-width="5" filter="url(#eye-shadow)"/>
      <path d="M626 176C714 121 848 116 921 176C987 234 990 374 921 432C841 495 709 481 626 428C561 391 557 221 626 176Z" fill="#783b37"/>
      <path d="M635 181C718 127 844 126 909 184C975 238 979 363 910 423C838 480 717 469 635 423C572 384 570 226 635 181Z" fill="url(#eye-gel)"/>
      <path d="M903 158Q${2*retina-903} ${axis} 903 450" fill="none" stroke="#682d30" stroke-width="10" stroke-linecap="round"/>
      <path d="M903 158Q${2*retina-903} ${axis} 903 450" fill="none" stroke="#efa16e" stroke-width="5" stroke-linecap="round"/>
      <path d="M621 198Q553 ${axis} 621 417Q583 372 581 ${axis}Q583 234 621 198Z" fill="#d7edf9" stroke="#6ca5c6" stroke-width="3"/>
      <path d="M617 220Q640 199 675 190L659 226Q635 233 617 232ZM617 393Q642 410 675 418L659 380Q635 374 617 379Z" fill="#b86659"/>
      ${[0,5,10,15].map(i=>stroke([[632+i,225],[635+i*.6,268]],'#ae7b6d',1.4)).join('')}
      ${[0,5,10,15].map(i=>stroke([[632+i,385],[635+i*.6,343]],'#ae7b6d',1.4)).join('')}
      <path d="M616 219Q618 247 615 273M616 332Q618 365 615 394" fill="none" stroke="#725646" stroke-width="7" stroke-linecap="round"/>
      <path d="M${lensX} 250Q${614-accommodation*4} ${axis} ${lensX} 359Q${668+accommodation*4} ${axis} ${lensX} 250Z" fill="url(#eye-lens)" stroke="#86b4d0" stroke-width="2.5"/>
      ${stroke([[30,axis],[1090,axis]],'#7799ad',1.2,'4 7')}
      ${vals.wears?`<path d="${correction}" fill="url(#eye-lens)" stroke="#588eac" stroke-width="2.3"/>`:''}
      ${eyeRays(offsets[0],objectX,finite,sphere+cylinder,'#1668a0','',43)}
      ${split?eyeRays(offsets[1],objectX,finite,sphere,'#aa570c','6 4',32):''}
      <circle cx="${retina}" cy="${axis}" r="7.4" fill="none" stroke="#c7672c" stroke-width="2.4"/>
      ${finite?`<path d="M${objectX} ${axis}V${axis-67}" stroke="#ad640c" stroke-width="4"/><path d="M${objectX-9} ${axis-53}L${objectX} ${axis-70}L${objectX+9} ${axis-53}Z" fill="#ad640c"/>`:''}
      ${text(objectX,axis+40,finite?formatDistance(distance):'Vật ở vô cực',{color:'#9e5b15',size:19,align:'middle'})}
      ${stroke([[588,215],[565,181],[534,181]],'#647f93',1.4)}${text(527,187,'Giác mạc',{color:ink,align:'end'})}
      ${stroke([[650,213],[681,155],[712,155]],'#647f93',1.3)}${text(720,162,'Thể mi',{color:ink})}
      ${stroke([[616,370],[575,423],[543,423]],'#647f93',1.3)}${text(534,429,'Mống mắt',{color:ink,align:'end'})}
      ${stroke([[639,360],[642,504],[672,504]],'#647f93',1.4)}${text(680,510,'Thể thủy tinh',{color:ink})}
      ${stroke([[921,195],[950,126],[980,126]],'#647f93',1.3)}${text(990,132,'Võng mạc',{color:ink})}
      ${text(891,278,'Điểm vàng',{color:'#a4522d',size:16,align:'middle'})}
      ${stroke([[1042,400],[1017,488],[989,488]],'#647f93',1.3)}${text(980,494,'Dây thần kinh thị giác',{color:ink,align:'end'})}
      ${lensMark?text(glassesX,406,lensMark,{color:ink,align:'middle',size:15}):''}
      <rect x="39" y="422" width="288" height="197" rx="15" fill="#fff" stroke="#c7d7e1" filter="url(#eye-shadow)"/>
      ${text(58,449,'MẮT NHÌN THẤY',{color:'#136693',size:16})}
      <rect x="56" y="461" width="253" height="139" rx="8" fill="#edf2f6"/>
      <g id="eye-chart-letters" fill="#182838" font-family="Georgia,serif" text-anchor="middle" font-weight="700" filter="url(#eye-chart-blur)">
        <text x="182" y="514" font-size="51">E</text>
        <text x="182" y="553" font-size="32" letter-spacing="9">F P</text>
        <text x="182" y="580" font-size="23" letter-spacing="6">T O Z</text>
      </g>
      ${text(1085,617,'Độ lệch tiêu điểm được phóng đại',{color:'#527084',size:15,align:'end'})}
      ${split?text(1085,588,'Lam · kinh tuyến A    Nâu · kinh tuyến B',{color:'#48657a',size:15,align:'end'}):''}`;
    const astig=vals.eye==='astigmatism'||split;
    const far=eye.error.map(error=>pointAt(error));
    const near=eye.error.map(error=>pointAt(error+eye.limit));
    const pair=(values,format)=>astig?values.map(format).join(' / '):format(values[0]);
    const measurements=[
      ['Loại mắt',eye.title],['Khoảng cách vật',formatDistance(distance)],
      ['Kính',vals.wears?`${signedPower(sphere)}${vals.toric?' cầu · '+signedPower(cylinder)+' trụ':''}`:'Không kính'],
      ['Độ tụ mắt',pair(powers,x=>decimal.format(x)+' D')],
      ['Điều tiết',decimal.format(accommodation)+' D · '+Math.round(accommodation/eye.limit*100)+' %'],
      ['Cực viễn không kính',pair(far,value=>value)],['Cực cận không kính',pair(near,value=>value)],
      ['Vệt mờ trên võng mạc',pair(blur,x=>millimeters.format(x)+' mm')]
    ];
    if(astig)measurements.push(['Kinh tuyến A',focusLabel(offsets[0])],['Kinh tuyến B',focusLabel(offsets[1])]);
    else measurements.push(['Tiêu điểm',focusLabel(offsets[0])]);
    writeReadout(measurements);
    hint.textContent='Mô hình mắt thu gọn dùng đồng tử 4,5 mm và bỏ qua khoảng cách từ kính đến mắt. Các số đo và độ mờ dùng để minh họa trong bài học.';
  }

  function clean() {
    if(!lab.hasAttribute('data-light-lab'))return;
    lab.removeAttribute('data-light-lab');
    svg.setAttribute('viewBox','0 0 640 420');
    svg.setAttribute('aria-label',previousLabel);
  }

  window.draw=function(){
    if(cur?.id!==COLOR&&cur?.id!==EYE){
      clean();
      return previousDraw.apply(this,arguments);
    }
    lab.removeAttribute('data-optics');
    lab.dataset.lightLab=cur.id;
    svg.setAttribute('viewBox',cur.id===EYE?`0 0 ${W} ${H}`:'0 0 960 570');
    svg.setAttribute('aria-label',cur.name);
    if(cur.id===COLOR)drawColor();
    else drawEye();
  };
  window.back=function(){clean();return previousBack.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==COLOR&&cur?.id!==EYE)return previousCapture.apply(this,arguments);
    const values=[...readout.querySelectorAll('.light-data div')].map(row=>row.textContent.trim());
    if(cur.id===COLOR) values.unshift(...channels.map(([id,name])=>name+' '+vals[id]+' %'));
    history.push(values.join(' · '));
    showHistory();
  };
})();
