(() => {
  'use strict';

  const svg=document.getElementById('drawing'), lab=document.getElementById('lab');
  const panel=document.getElementById('sliders'), readout=document.getElementById('readout');
  const previous={draw:window.draw,back:window.back,capture:window.capture,controls:window.sourceControls};
  const defaultLabel=svg.getAttribute('aria-label'), half=62, centerY=207;
  const pairIndex=names.length;
  names.push('Hai nam châm thẳng');

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-dual-magnets] #drawing { display:block;width:100%;height:auto;max-height:70dvh;border:1px solid #a8c1d3;border-radius:12px;background:#152e43;touch-action:none;cursor:crosshair; }
    .dual-choices { display:flex;flex-wrap:wrap;gap:5px;margin:5px 0 9px; }
    #lab[data-dual-magnets] .dual-choices button { min-width:44px;min-height:44px;padding:6px 8px;background:#edf5fe;color:#214562;box-shadow:none;border:1px solid #bad1e6; }
    #lab[data-dual-magnets] .dual-choices button[aria-pressed=true] { background:#2159a5;color:white;border-color:#2159a5; }
    @media(min-width:850px){#lab[data-dual-magnets] .panel{grid-template-columns:minmax(0,1fr) minmax(256px,315px);gap:10px;}}
  `;
  document.head.append(style);

  const selected=()=>cur?.id==='magnet'&&source===pairIndex;
  function pairState() {
    vals.pairGap??=78;
    vals.leftFlipped??=false;
    vals.rightFlipped??=false;
    vals.compass??=[320,centerY];
    const offset=half+vals.pairGap/2;
    const bars=[
      {x:320-offset,nLeft:!vals.leftFlipped,name:'Thanh A'},
      {x:320+offset,nLeft:!vals.rightFlipped,name:'Thanh B'}
    ];
    const poles=bars.flatMap(({x,nLeft})=>[
      {x:x-half+7,q:nLeft?1:-1},
      {x:x+half-7,q:nLeft?-1:1}
    ]);
    return {bars,poles};
  }

  function vector(poles,x,y) {
    let horizontal=0,vertical=0;
    for(const pole of poles){
      const dx=x-pole.x,dy=y-centerY;
      const weight=pole.q/(dx*dx+dy*dy+46)**1.5;
      horizontal+=weight*dx;
      vertical+=weight*dy;
    }
    return [horizontal,vertical];
  }

  function outside(bars,x,y) {
    return !bars.some(bar=>Math.abs(x-bar.x)<=half&&Math.abs(y-centerY)<=22);
  }

  function fieldLines({bars,poles}) {
    function direction(x,y){
      const [a,b]=vector(poles,x,y), length=Math.hypot(a,b);
      return length<1e-10?null:[a/length,b/length];
    }
    function trace(x,y,sign) {
      const path=[[x,y]];
      let escaped=false;
      for(let step=0;step<530;step++){
        const d=direction(x,y);
        if(!d)break;
        const middle=direction(x+sign*d[0],y+sign*d[1]);
        if(!middle)break;
        x+=2*sign*middle[0]; y+=2*sign*middle[1];
        escaped=x<6||x>634||y<12||y>408;
        if(escaped||!outside(bars,x,y))break;
        path.push([x,y]);
      }
      return {path,escaped};
    }
    let result='';
    for(const pole of poles){
      for(let k=0;k<14;k++){
        const theta=k*Math.PI/7;
        const x=pole.x+29*Math.cos(theta),y=centerY+29*Math.sin(theta);
        if(!outside(bars,x,y))continue;
        const {path,escaped}=trace(x,y,pole.q);
        if(path.length<5)continue;
        if(pole.q<0){
          if(!escaped)continue;
          path.reverse();
        }
        const points=path.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ');
        result+=`<polyline class="dual-field-line" points="${points}" fill="none" stroke="#7ed7f4" opacity=".82" stroke-width="1.5"/>`;
        for(const fraction of path.length>70?[.32,.68]:[.5]){
          const i=Math.max(3,Math.min(path.length-1,Math.floor(path.length*fraction)));
          result+=`<path d="M${path[i-3].join(' ')}L${path[i].join(' ')}" fill="none" stroke="#a5eaf8" stroke-width="1.4" marker-end="url(#dual-arrow)"/>`;
        }
      }
    }
    return result;
  }

  function bar({x,nLeft,name}) {
    const left=nLeft?'N':'S', right=nLeft?'S':'N';
    const fill=p=>p==='N'?'url(#dual-north)':'url(#dual-south)';
    return `<g transform="translate(${x} ${centerY})">
      <rect x="-${half}" y="-22" width="${2*half}" height="45" rx="7" fill="#142b3e" stroke="#97bbca" stroke-width="2"/>
      <path d="M-${half-7} -20H0V20H-${half-7}Q-${half} 20 -${half} 13V-13Q-${half} -20 -${half-7} -20Z" fill="${fill(left)}"/>
      <path d="M0 -20H${half-7}Q${half} -20 ${half} -13V13Q${half} 20 ${half-7} 20H0Z" fill="${fill(right)}"/>
      <path d="M-${half-5} -17H${half-5}" stroke="#fff" stroke-opacity=".34"/>
      <text x="-${half/2}" y="6" text-anchor="middle" fill="white" font-size="21" font-weight="700">${left}</text>
      <text x="${half/2}" y="6" text-anchor="middle" fill="white" font-size="21" font-weight="700">${right}</text>
      <text x="0" y="46" text-anchor="middle" fill="#edf9ff" font-size="16" font-weight="700" paint-order="stroke" stroke="#152e43" stroke-width="3">${name}</text>
    </g>`;
  }

  function updateCompass(state) {
    const [x,y]=vals.compass, [u,v]=vector(state.poles,x,y);
    const length=Math.hypot(u,v), degrees=Math.atan2(v,u)*180/Math.PI;
    svg.querySelector('#dual-compass').setAttribute('transform',`translate(${x} ${y})`);
    const needle=svg.querySelector('#dual-needle');
    needle.setAttribute('transform',`rotate(${degrees})`);
    needle.setAttribute('visibility',length<1e-10?'hidden':'visible');
    const facing=[state.bars[0].nLeft?'S':'N',state.bars[1].nLeft?'N':'S'];
    const same=facing[0]===facing[1];
    readout.dataset.facing=facing.join('-');
    const direction=length<1e-10?'Từ trường tổng hợp triệt tiêu tại vị trí la bàn.':
      'Đầu Bắc của la bàn chỉ theo hướng từ trường tại vị trí đặt.';
    readout.innerHTML=`<strong>Hai cực đối diện ${facing.join(' – ')}</strong><br>`+
      (same?'Cùng tên. Đường sức uốn ra ngoài khe.':'Khác tên. Đường sức đi qua khe từ N đến S.')+
      '<br>'+direction;
  }

  function mountControls() {
    pairState();
    panel.innerHTML=`<h4>Nguồn từ trường</h4><div class="dual-choices" role="group" aria-label="Nguồn từ trường">
      ${names.map((name,i)=>`<button type="button" data-source-index="${i}" aria-pressed="${i===pairIndex}">${name}</button>`).join('')}
      </div><h4>Hướng các cực</h4><div class="dual-choices" role="group" aria-label="Đổi cực từng thanh">
      <button type="button" data-flip="leftFlipped">Đảo cực thanh A</button><button type="button" data-flip="rightFlipped">Đảo cực thanh B</button></div>
      <label>Khoảng cách tương đối <b id="dual-gap-value"></b><input id="dual-gap" type="range" min="36" max="130" step="2" value="${vals.pairGap}"></label>`;
    panel.querySelectorAll('[data-source-index]').forEach(button=>button.onclick=()=>{
      source=+button.dataset.sourceIndex;
      sourceControls();
      draw();
    });
    panel.querySelectorAll('[data-flip]').forEach(button=>button.onclick=()=>{
      vals[button.dataset.flip]=!vals[button.dataset.flip];
      draw();
    });
    panel.querySelector('#dual-gap').oninput=event=>{
      vals.pairGap=+event.target.value;
      draw();
    };
    document.getElementById('theory').textContent='Từ trường tổng hợp tuân theo nguyên lý chồng chất. Bên ngoài thanh, đường sức đi từ cực N tới cực S. Với hai thanh giống nhau, khi hai cực cùng tên đối diện, hai từ trường có thể triệt tiêu tại trung điểm.';
  }

  window.sourceControls=function(){
    if(!selected())return previous.controls.apply(this,arguments);
    spatial=false;
    mountControls();
  };

  function drawPair() {
    const state=pairState();
    if(!outside(state.bars,...vals.compass))vals.compass=[320,centerY];
    if(!panel.querySelector('[data-flip]'))mountControls();
    for(const button of panel.querySelectorAll('[data-flip]'))button.setAttribute('aria-pressed',vals[button.dataset.flip]);
    panel.querySelector('#dual-gap-value').textContent=vals.pairGap;
    svg.setAttribute('viewBox','0 0 640 420');
    svg.setAttribute('aria-label','Đường sức và la bàn trong từ trường hai thanh nam châm');
    svg.onpointerdown=svg.onpointermove=svg.onpointerup=svg.onpointercancel=svg.onwheel=null;
    svg.innerHTML=`<defs>
      <linearGradient id="dual-board" x2="0" y2="1"><stop stop-color="#152c41"/><stop offset="1" stop-color="#1a4451"/></linearGradient>
      <linearGradient id="dual-north" x2="0" y2="1"><stop stop-color="#eb777a"/><stop offset="1" stop-color="#a82c46"/></linearGradient>
      <linearGradient id="dual-south" x2="0" y2="1"><stop stop-color="#729ff4"/><stop offset="1" stop-color="#25529c"/></linearGradient>
      <pattern id="dual-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" fill="none" stroke="#94c5d5" stroke-opacity=".14"/></pattern>
      <marker id="dual-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#a5eaf8"/></marker>
      </defs><rect width="640" height="420" fill="url(#dual-board)"/><rect width="640" height="420" fill="url(#dual-grid)"/>
      ${fieldLines(state)}${state.bars.map(bar).join('')}
      <g id="dual-compass"><circle r="16" fill="#10263d" stroke="#cce4ed" stroke-width="2"/>
        <g id="dual-needle"><path d="M-12 0L0 -4L11 0L0 4Z" fill="#4fa9dc"/><path d="M0 -4L11 0L0 4Z" fill="#f37c69"/></g></g>`;
    updateCompass(state);
    document.getElementById('hint').textContent='Chạm hoặc kéo trên mặt cắt để dời la bàn. Hai thanh giống nhau được minh họa bằng các đường sức trong mặt phẳng.';
  }

  let pointer=null;
  function clean() {
    if(!lab.hasAttribute('data-dual-magnets'))return;
    lab.removeAttribute('data-dual-magnets');
    delete readout.dataset.facing;
    svg.setAttribute('viewBox','0 0 640 420');
    svg.setAttribute('aria-label',defaultLabel);
    pointer=null;
  }

  window.draw=function(){
    if(!selected()){
      clean();
      return previous.draw.apply(this,arguments);
    }
    lab.dataset.dualMagnets='';
    drawPair();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(!selected())return previous.capture.apply(this,arguments);
    const parts=[...readout.childNodes].map(node=>node.textContent.trim()).filter(Boolean);
    history.push('Hai nam châm thẳng · khoảng cách tương đối '+vals.pairGap+' · '+parts.join(' · '));
    showHistory();
  };

  function move(event){
    const matrix=svg.getScreenCTM();
    if(!matrix)return;
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const state=pairState();
    if(p.x<18||p.x>622||p.y<18||p.y>402||!outside(state.bars,p.x,p.y))return;
    vals.compass=[p.x,p.y];
    updateCompass(state);
  }
  svg.addEventListener('pointerdown',event=>{
    if(!selected()||!event.isPrimary||event.button!==0)return;
    pointer=event.pointerId;
    svg.setPointerCapture(pointer);
    event.preventDefault();move(event);
  });
  svg.addEventListener('pointermove',event=>{if(selected()&&event.pointerId===pointer)move(event);});
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    svg.addEventListener(type,event=>{if(event.pointerId===pointer)pointer=null;});
  }
})();
