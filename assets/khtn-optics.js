(() => {
  'use strict';

  const ids = new Set(['reflect','refract','totalReflection']);
  const svg = document.getElementById('drawing');
  const lab = document.getElementById('lab');
  const readout = document.getElementById('readout');
  const hint = document.getElementById('hint');
  const cx = 480, cy = 317, outer = 246, glassRadius = 192;
  const deg = Math.PI / 180;
  const rad = radians => radians / deg;
  const vi = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1,minimumFractionDigits:1});
  const indices = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3,minimumFractionDigits:3});
  const polar = (theta,r) => [cx+r*Math.cos(theta),cy+r*Math.sin(theta)];
  const normal = -Math.PI/2;
  const red = '#e34442', green = '#13965f', amber = '#ba6a04';

  const style = document.createElement('style');
  style.textContent = `
    #lab[data-optics] .surface { padding:6px; }
    #lab[data-optics] #drawing { display:block; width:100%; height:auto; max-height:min(72dvh,720px); border:1px solid #c7d6e5; border-radius:12px; background:#f4f8fc; touch-action:none; cursor:crosshair; }
    #lab[data-optics] #hint { padding:0 7px; color:#385773; }
    #lab[data-optics] #readout { margin-top:10px; padding:10px 11px; border:1px solid #cddcec; background:#f9fcff; }
    .optics-results { margin:0; font-size:14px; font-variant-numeric:tabular-nums; }
    .optics-results div { display:flex; align-items:start; justify-content:space-between; gap:8px; padding:4px 0; border-bottom:1px solid #dfebf4; }
    .optics-results dd { margin:0; text-align:right; font-weight:700; color:#134b78; }
    .optics-equation { margin:8px 0 0; color:#1d516e; font-weight:700; }
    @media (min-width:850px) { #lab[data-optics] .panel {grid-template-columns:minmax(0,1fr) minmax(252px,295px); gap:10px;} }
    @media (max-width:580px) { #lab[data-optics] #drawing { max-height:58dvh; } }
  `;
  document.head.append(style);

  function calculate(id,angle,n) {
    const mirror = id === 'reflect', fromGlass = id === 'totalReflection';
    const n1 = fromGlass ? n : 1;
    const n2 = fromGlass || mirror ? 1 : n;
    const i = angle*deg;
    const sine = (n1/n2)*Math.sin(i), tir = !mirror && sine>1;
    const r = mirror || tir ? null : Math.asin(sine);
    const critical = n1>n2 ? Math.asin(n2/n1) : null;
    let reflection = 1;
    if (r !== null) {
      const a=Math.cos(i), b=Math.cos(r);
      const s=(n1*a-n2*b)/(n1*a+n2*b);
      const p=(n2*a-n1*b)/(n2*a+n1*b);
      reflection=(s*s+p*p)/2;
    }
    return {i,n1,n2,r,critical,reflection,mirror,fromGlass,tir};
  }

  function line(from,to,stroke,width,opacity=1,dash='') {
    return `<path d="M${from.join(' ')}L${to.join(' ')}" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-dasharray="${dash}" fill="none" stroke-linecap="round"/>`;
  }

  function text(x,y,label,size=20,fill='#24425d',weight=600,anchor='start') {
    return `<text x="${x}" y="${y}" fill="${fill}" font-family="Arial,sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${label}</text>`;
  }

  const frame = (() => {
    let marks = '';
    for(let d=0;d<360;d++){
      const theta = (d-90)*deg, major = d%10===0, mid = d%5===0;
      marks += line(polar(theta,outer-8),polar(theta,outer-(major?25:mid?20:14)),'#263a47',major?2:mid?1.2:.75);
      if (major) {
        const [x,y] = polar(theta,outer-37), span=d%180;
        marks += text(x,y+4,Math.min(span,180-span),14,'#2d4153',600,'middle');
      }
    }
    return `<defs>
      <pattern id="opt-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 24V0H24" fill="none" stroke="#dce7f1" stroke-width="1"/></pattern>
      <linearGradient id="opt-metal" x2=".25" y2="1"><stop stop-color="#e8edf2"/><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#d6e1e9"/></linearGradient>
      <linearGradient id="opt-glass" x2=".1" y2="1"><stop stop-color="#d0edf9"/><stop offset=".54" stop-color="#a9d7ec"/><stop offset="1" stop-color="#8bc6e5"/></linearGradient>
      <linearGradient id="opt-mirror" x2="0" y2="1"><stop stop-color="#f4faff"/><stop offset=".35" stop-color="#b0c5d4"/><stop offset="1" stop-color="#72869a"/></linearGradient>
      <linearGradient id="opt-laser" x2="0" y2="1"><stop stop-color="#7b91a2"/><stop offset=".28" stop-color="#41566d"/><stop offset=".6" stop-color="#182d42"/><stop offset="1" stop-color="#081929"/></linearGradient>
      <filter id="opt-shadow" x="-16%" y="-16%" width="132%" height="140%"><feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="#25405a" flood-opacity=".22"/></filter>
      <radialGradient id="opt-flash"><stop stop-color="#fff1eb"/><stop offset=".28" stop-color="#f56d53"/><stop offset="1" stop-color="#fa694c" stop-opacity="0"/></radialGradient>
      </defs><rect width="960" height="634" fill="#f5f8fc"/><rect width="960" height="634" fill="url(#opt-grid)"/>
      <circle cx="${cx}" cy="${cy}" r="${outer}" fill="url(#opt-metal)" stroke="#8795a5" stroke-width="5" filter="url(#opt-shadow)"/>
      <circle cx="${cx}" cy="${cy}" r="${outer-29}" fill="none" stroke="#b1bdc9" stroke-width="1.7"/>
      ${marks}<g id="optical-rays"></g>`;
  })();

  function ray(from,to,weight=1) {
    if (weight < .001) return '';
    const opacity = .24+.76*Math.sqrt(weight);
    const width = 1.1+3.6*Math.sqrt(weight);
    const dx=to[0]-from[0],dy=to[1]-from[1],l=Math.hypot(dx,dy);
    const x=from[0]+dx*.57,y=from[1]+dy*.57,ux=dx/l,uy=dy/l;
    return line(from,to,'#f39788',width+5,opacity*.29)+line(from,to,red,width,opacity)+
      `<path d="M${x-10*ux-5*uy} ${y-10*uy+5*ux}L${x} ${y}L${x-10*ux+5*uy} ${y-10*uy-5*ux}" fill="none" stroke="${red}" stroke-opacity="${opacity}" stroke-width="${Math.max(1.4,width*.57)}" stroke-linecap="round"/>`;
  }

  function arc(a,b,r,color,label) {
    if (Math.abs(b-a)<.035) return '';
    const [x,y]=polar((a+b)/2,r+15);
    return `<path d="M${polar(a,r).join(' ')}A${r} ${r} 0 0 ${b>a?1:0} ${polar(b,r).join(' ')}" stroke="${color}" stroke-width="2" fill="none"/>`+
      text(x,y+6,label,21,color,700,'middle');
  }

  function laser(theta) {
    const at=polar(theta,253);
    const direction=rad(theta)+180;
    return `<g transform="translate(${at.join(' ')}) rotate(${direction})" data-optics-laser>
      <rect x="-58" y="-12" width="63" height="24" rx="5" fill="url(#opt-laser)" stroke="#111f2b"/>
      <path d="M-50 -9V9M-45 -9V9M-40 -9V9" stroke="#8197a9" stroke-width="2"/>
      <rect x="-32" y="-11" width="18" height="22" rx="1" fill="#eebe4c"/>
      <path d="M-27 5l6-11 6 11Z" fill="#463716"/>
      <rect x="-6" y="-11" width="11" height="22" rx="3" fill="#9eb1bf"/>
      <circle cx="6" r="5.7" fill="#f77c64"/>
    </g>`;
  }

  function medium(y,number,name,n) {
    return text(28,y,'MÔI TRƯỜNG '+number,15,'#136b9c',700)+
      text(28,y+26,name,21,'#21394e',700)+text(28,y+49,'n'+(number===1?'₁':'₂')+' = '+indices.format(n),16,'#3c5a71');
  }

  const center=[cx,cy];
  function diagram(s) {
    const {i,r,n1,n2,mirror,fromGlass}=s;
    const incoming=fromGlass?Math.PI/2+i:normal-i;
    const outgoing=fromGlass?Math.PI/2-i:normal+i;
    const transmitted=fromGlass?normal+r:Math.PI/2-r;
    const trNormal=fromGlass?normal:Math.PI/2;
    const air='Không khí', solid=fromGlass?'Bản bán trụ':Math.abs(n2-1.5)<.001?'Thủy tinh':'Chất trong suốt';
    let drawing = mirror ?
      `<rect x="${cx-glassRadius}" y="${cy}" width="${2*glassRadius}" height="16" rx="3" fill="url(#opt-mirror)" stroke="#879daf"/>`+
      text(36,400,'Gương phẳng',21,'#27455d',700) :
      `<path d="M${cx-glassRadius} ${cy}L${cx+glassRadius} ${cy}A${glassRadius} ${glassRadius} 0 0 1 ${cx-glassRadius} ${cy}Z" fill="url(#opt-glass)" fill-opacity=".73" stroke="#72aac7" stroke-width="2.8"/>`+
      `<path d="M${polar(.35,glassRadius-10).join(' ')}A${glassRadius-10} ${glassRadius-10} 0 0 1 ${polar(.73,glassRadius-10).join(' ')}" stroke="#f0fbff" stroke-width="5" fill="none"/>`+
      medium(90,fromGlass?2:1,air,fromGlass?n2:n1)+
      medium(397,fromGlass?1:2,solid,fromGlass?n1:n2);
    drawing += line([cx,cy-218],[cx,cy+218],'#547c9d',1.6,.72,'7 6');
    drawing += ray(polar(incoming,249),center)+ray(center,polar(outgoing,246),s.reflection);
    if(r!==null) drawing += ray(center,polar(transmitted,263),1-s.reflection);
    drawing += laser(incoming)+`<circle cx="${cx}" cy="${cy}" r="13" fill="url(#opt-flash)"/>`;
    drawing += arc(fromGlass?Math.PI/2:normal,incoming,66,amber,'i');
    if(mirror) drawing += arc(normal,outgoing,66,green,'r');
    else if(s.tir) drawing += arc(Math.PI/2,outgoing,66,green,'i′');
    else if(r!==null) drawing += arc(trNormal,transmitted,75,green,'r');
    return drawing;
  }

  const defaultDraw = window.draw, defaultBack=window.back;
  const defaultLabel=svg.getAttribute('aria-label');
  function cleanScene() {
    if (!lab.hasAttribute('data-optics')) return;
    lab.removeAttribute('data-optics');
    svg.setAttribute('viewBox','0 0 640 420');
    svg.setAttribute('aria-label',defaultLabel);
    pointer=null;
  }

  let pointer=null;
  window.draw=function(){
    if(!ids.has(cur?.id)){
      cleanScene();
      return defaultDraw.apply(this,arguments);
    }
    const id=cur.id, s=calculate(id,vals.angle,vals.n);
    if(lab.dataset.optics!==id||!svg.querySelector('#optical-rays')){
      lab.dataset.optics=id;
      svg.setAttribute('viewBox','0 0 960 634');
      svg.setAttribute('aria-label',cur.name+' với đèn laser, pháp tuyến và thước đo góc');
      svg.innerHTML=frame;
    }
    svg.querySelector('#optical-rays').innerHTML=diagram(s);
    cur.controls.forEach(([,key,,,,unit])=>{
      const value=document.getElementById('v_'+key);
      if(value) value.textContent=(key==='n'?indices.format(vals[key]):vals[key])+unit;
    });
    const angle = v => vi.format(rad(v))+'°';
    const rows = [['Góc tới i',angle(s.i)]];
    if(s.mirror) rows.push(['Góc phản xạ r',angle(s.i)]);
    else {
      rows.push(['Góc khúc xạ r',s.r===null?'—':angle(s.r)]);
      if(s.critical!==null) rows.push(['Góc giới hạn',angle(s.critical)]);
      if(s.tir) rows.push(['Góc phản xạ',angle(s.i)]);
      rows.push(['Phản xạ',vi.format(100*s.reflection)+' %'],['Truyền qua',vi.format(100*(1-s.reflection))+' %']);
    }
    const reason = s.mirror ? 'r = i' : s.tir ? 'Phản xạ toàn phần' : 'n₁ sin i = n₂ sin r';
    readout.innerHTML = '<dl class="optics-results">'+rows.map(([label,value])=>
      `<div><dt>${label}</dt> <dd>${value}</dd></div>`).join('')+
      '</dl><p class="optics-equation">'+reason+'</p>';
    hint.textContent=s.fromGlass?'Kéo đèn laser trong nửa dưới hoặc dùng thanh Góc tới.':'Kéo đèn laser trong nửa trên hoặc dùng thanh Góc tới.';
  };
  window.back=function(){cleanScene();return defaultBack.apply(this,arguments);};

  function getPoint(event) {
    const transform=svg.getScreenCTM();
    return transform?new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse()):null;
  }
  function changeAngle(position) {
    const dx=Math.max(0,cx-position.x);
    const dy=cur.id==='totalReflection'?position.y-cy:cy-position.y;
    ohmSet('angle',rad(Math.atan2(dx,Math.max(.01,dy))));
  }
  svg.addEventListener('pointerdown',event=>{
    if(!ids.has(cur?.id)||!event.isPrimary||event.button!==0)return;
    const position=getPoint(event);
    if(!position)return;
    const half=cur.id==='totalReflection'?position.y>cy:position.y<cy;
    if(!half||position.x>cx||Math.hypot(position.x-cx,position.y-cy)<34)return;
    pointer=event.pointerId;
    svg.setPointerCapture(pointer);
    event.preventDefault();
    changeAngle(position);
  });
  svg.addEventListener('pointermove',event=>{
    if(event.pointerId!==pointer||!ids.has(cur?.id))return;
    const position=getPoint(event);
    if(position)changeAngle(position);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    svg.addEventListener(type,event=>{if(event.pointerId===pointer)pointer=null;});
  }
})();
