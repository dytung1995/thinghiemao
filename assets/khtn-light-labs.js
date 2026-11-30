(() => {
  'use strict';

  const COLOR='additiveColor', EYE='eyeRefraction';
  const svg=document.getElementById('drawing'), lab=document.getElementById('lab');
  const sliders=document.getElementById('sliders'), readout=document.getElementById('readout');
  const hint=document.getElementById('hint');
  const previousDraw=window.draw, previousBack=window.back, previousCapture=window.capture;
  const previousLabel=svg.getAttribute('aria-label');
  const decimal=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});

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
    myopia:{title:'Cận thị',error:[2,2],limit:4},
    hyperopia:{title:'Viễn thị',error:[-2,-2],limit:4},
    astigmatism:{title:'Loạn thị',error:[2,0],limit:4},
    presbyopia:{title:'Lão thị',error:[0,0],limit:2}
  };
  const distances={far:{title:'Vật xa',demand:0},near:{title:'Vật gần (25 cm)',demand:4}};
  const glasses={
    none:{title:'Không kính',power:[0,0]},
    minus:{title:'Phân kỳ −2 D',power:[-2,-2]},
    plus:{title:'Hội tụ +2 D',power:[2,2]},
    cylinder:{title:'Kính trụ −2 D',power:[-2,0]}
  };

  function eyeControls() {
    if(sliders.querySelector('[data-light-controls]'))return;
    Object.assign(vals,{eye:'normal',distance:'far',glasses:'none'});
    const panel=document.createElement('div');
    panel.className='light-controls';panel.dataset.lightControls='';
    for(const [key,section,choices] of [['eye','Loại mắt',conditions],['distance','Khoảng nhìn',distances],['glasses','Kính minh họa',glasses]]) {
      const box=document.createElement('div'), label=document.createElement('strong'), buttons=document.createElement('div');
      label.textContent=section;buttons.className='light-choices';
      buttons.setAttribute('role','group');
      buttons.setAttribute('aria-label',section);
      for(const [value,{title}] of Object.entries(choices)){
        const button=document.createElement('button');
        button.type='button';button.textContent=title;button.dataset.eyeSetting=key;button.dataset.value=value;
        button.onclick=()=>{
          vals[key]=value;
          if(key==='eye'&&value==='presbyopia')vals.distance='near';
          draw();
        };
        buttons.append(button);
      }
      box.append(label,buttons);panel.append(box);
    }
    sliders.append(panel);
  }

  const retina=765,lensX=466,axis=286;
  function eyeModel() {
    const eye=conditions[vals.eye],distance=distances[vals.distance],lens=glasses[vals.glasses];
    const accommodation=Math.min(eye.limit,distance.demand);
    const offsets=eye.error.map((error,i)=>1000*(1/(60+accommodation+error+lens.power[i]-distance.demand)-1/60));
    return {eye,distance,lens,accommodation,offsets};
  }

  function focusLabel(offset) {
    if(Math.abs(offset)<1e-8)return 'Trên võng mạc';
    return (offset<0?'Trước':'Sau')+' võng mạc '+decimal.format(Math.abs(offset))+' mm';
  }
  function eyeRays(offset,color,dash,spread,distance,power) {
    const focus=retina+offset*82;
    const left=distance.demand?92:112, eyeY=axis-spread, glare=distance.demand?axis:eyeY;
    const topPath = power===0 ? [[left,glare],[lensX,eyeY]] :
      [[left,glare],[253,distance.demand?axis-spread*.58:axis-spread*(power>0?1.38:.64)],[lensX,eyeY]];
    const xEnd=Math.min(926,Math.max(retina+25,focus+31));
    const yEnd=axis+spread*(xEnd-focus)/(focus-lensX);
    const inRay=stroke(topPath,color,2.2,dash,.7)+stroke(topPath.map(([x,y])=>[x,2*axis-y]),color,2.2,dash,.7);
    return inRay+stroke([[lensX,eyeY],[focus,axis],[xEnd,yEnd]],color,3.1,dash)+
      stroke([[lensX,axis+spread],[focus,axis],[xEnd,2*axis-yEnd]],color,3.1,dash)+
      `<circle cx="${focus}" cy="${axis}" r="7" fill="${color}" stroke="#edfaff" stroke-width="2"/>`;
  }

  function drawEye() {
    eyeControls();
    sliders.querySelectorAll('[data-eye-setting]').forEach(button=>
      button.setAttribute('aria-pressed',vals[button.dataset.eyeSetting]===button.dataset.value));
    const data=eyeModel();
    const {eye,distance,lens,accommodation,offsets}=data;
    const astigmatic=vals.eye==='astigmatism'||Math.abs(offsets[0]-offsets[1])>1e-8;
    const lenses={minus:'M244 207Q253 253 244 365H262Q253 316 262 207Z',
      plus:'M253 207Q228 286 253 365Q278 286 253 207Z',
      cylinder:'M246 210Q252 284 246 362L264 356V214Z'};
    const correction=lenses[vals.glasses];
    svg.innerHTML=`<defs>
      <pattern id="eye-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M0 28V0H28" fill="none" stroke="#cddce8"/></pattern>
      <linearGradient id="eye-wall" x2=".23" y2="1"><stop stop-color="#fbe7d7"/><stop offset="1" stop-color="#e7b4a3"/></linearGradient>
      <radialGradient id="eye-gel"><stop stop-color="#effafe"/><stop offset="1" stop-color="#a8d2e2"/></radialGradient>
      <linearGradient id="eye-lens"><stop stop-color="#7ec0da"/><stop offset=".55" stop-color="#edfcff"/><stop offset="1" stop-color="#86bcd3"/></linearGradient>
      <filter id="eye-shadow" x="-20%" y="-20%" width="140%" height="145%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#2e4c63" flood-opacity=".23"/></filter>
      </defs><rect width="960" height="570" fill="#f3f8fc"/><rect width="960" height="570" fill="url(#eye-grid)" opacity=".52"/>
      <path d="M773 260Q822 259 859 292L856 320Q798 304 765 323Z" fill="#dfae86" stroke="#a57964" stroke-width="3"/>
      <path d="M429 147C524 80 679 85 768 153C835 206 837 358 768 418C680 487 521 475 429 425C337 374 337 192 429 147Z" fill="url(#eye-wall)" stroke="#986f6b" stroke-width="4" filter="url(#eye-shadow)"/>
      <path d="M444 171C539 109 675 110 750 172C810 220 817 350 748 399C671 454 535 450 444 402C370 363 365 217 444 171Z" fill="url(#eye-gel)" stroke="#759eb4" stroke-width="2"/>
      <path d="M425 151Q324 285 425 423Q381 354 381 286Q381 218 425 151Z" fill="#c1eaf4" stroke="#6d9bb3" stroke-width="3"/>
      <path d="M428 179Q407 221 421 251M428 398Q409 352 421 319" fill="none" stroke="#48768f" stroke-width="9" stroke-linecap="round"/>
      <path d="M466 185Q${432-accommodation*2} 286 466 387Q${501+accommodation*2} 286 466 185Z" fill="url(#eye-lens)" stroke="#4d8ca7" stroke-width="2.5"/>
      <path d="M732 158Q798 286 732 414" fill="none" stroke="#7a4148" stroke-width="10" stroke-linecap="round"/>
      <path d="M732 158Q798 286 732 414" fill="none" stroke="#f2a366" stroke-width="5" stroke-linecap="round"/>
      ${stroke([[65,axis],[925,axis]],'#6b8ca3',1.2,'6 6')}
      ${correction?`<path d="${correction}" fill="url(#eye-lens)" stroke="#4687a2" stroke-width="2.3"/>`:''}
      ${eyeRays(offsets[0],'#a3520b','',63,distance,lens.power[0])}
      ${astigmatic&&Math.abs(offsets[0]-offsets[1])>1e-8?eyeRays(offsets[1],'#117c81','6 4',44,distance,lens.power[1]):''}
      ${stroke([[365,161],[347,124],[308,124]],'#587a90')}${text(301,131,'Giác mạc',{color:'#254864',align:'end'})}
      ${stroke([[466,388],[469,476],[505,476]],'#587a90')}${text(513,482,'Thể thủy tinh',{color:'#254864'})}
      ${stroke([[756,188],[810,130],[836,130]],'#587a90')}${text(847,137,'Võng mạc',{color:'#254864'})}
      ${text(100,202,distance.title,{color:'#275573',size:19})}
      ${correction?text(253,395,lens.title,{color:'#275573',align:'middle',size:16}):''}
      ${text(42,533,'Độ lệch tiêu điểm được phóng đại trong hình',{color:'#395870',size:16})}
      ${astigmatic?text(918,533,'Kinh tuyến A / B',{color:'#395870',align:'end',size:16}):''}`;
    const measurements=[['Loại mắt',eye.title],['Khoảng nhìn',distance.title],['Kính',lens.title],['Điều tiết',decimal.format(accommodation)+' D']];
    if(astigmatic)measurements.push(['Kinh tuyến A',focusLabel(offsets[0])],['Kinh tuyến B',focusLabel(offsets[1])]);
    else measurements.push(['Tiêu điểm',focusLabel(offsets[0])]);
    writeReadout(measurements);
    hint.textContent='Mô hình cận trục gộp công suất kính và mắt. Lão thị làm giảm điều tiết khi nhìn gần.';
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
    svg.setAttribute('viewBox','0 0 960 570');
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
