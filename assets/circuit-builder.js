(() => {
  'use strict';

  const templates={
    dc:{name:'Nguồn DC',mark:'DC',pins:['+','−'],value:5,unit:'V',min:1,max:12,step:.5},
    ac:{name:'Nguồn AC',mark:'AC',pins:['~1','~2'],value:5,unit:'V RMS',min:1,max:12,step:.5},
    resistor:{name:'Điện trở',mark:'R',pins:['1','2'],value:330,unit:'Ω',min:10,max:10000,step:10},
    diode:{name:'Diode',mark:'D',pins:['Anôt','Catôt']},
    led:{name:'LED đỏ',mark:'LED',pins:['Anôt (+)','Catôt (−)']},
    capacitor:{name:'Tụ điện',mark:'C',pins:['1','2'],value:47,unit:'µF',min:1,max:470,step:1},
    npn:{name:'Transistor NPN',mark:'NPN',pins:['B · Bazơ','C · Cực góp','E · Cực phát'],value:100,unit:'β',min:20,max:200,step:5},
    switch:{name:'Công tắc',mark:'K',pins:['1','2']}
  };
  const rowNames=['T+','T−','A','B','C','D','E','F','G','H','I','J','D+','D−'];
  const railRows=new Set([0,1,12,13]);
  const holes=new Map();
  const columns=16;
  const width=857;
  const columnX=col=>69+col*49;
  const rowY=[57,106,190,239,288,337,386,466,515,564,613,662,0,0];
  // Power rails sit above and below the two five-hole strips.
  for(let row=0;row<rowNames.length;row++) {
    for(let col=0;col<columns;col++) {
      const y=row<12?rowY[row]:row===12?744:793;
      const id=rowNames[row]+(col+1);
      const bus=railRows.has(row)?rowNames[row]:(row<7?'trên':'dưới')+col;
      holes.set(id,{id,x:columnX(col),y,bus,row,col});
    }
  }
  const boardHeight=834;
  const theme=['#e44948','#315d86','#159375','#b8791e'];
  const savedKey='thinghiemao-circuit-builder-v1';
  const blank=()=>({parts:[],wires:[],probe:[],next:1});
  function makePart(id,type,pins,value,settings={}) {
    return {id,type,pins,value:value??templates[type].value??0,frequency:50,closed:true,...settings};
  }
  const samples={
    led:()=>({next:4,parts:[
      makePart(1,'dc',['T+1','T−1']),
      makePart(2,'resistor',['B3','B7']),
      makePart(3,'led',['D7','D10'])
    ],wires:[['T+3','A3'],['A10','T−10']],probe:['E7','E10']}),
    ac:()=>({next:5,parts:[
      makePart(1,'ac',['T+1','T−1']),
      makePart(2,'diode',['B3','B7']),
      makePart(3,'capacitor',['D8','D12'],47),
      makePart(4,'resistor',['B8','B12'],1000)
    ],wires:[['T+3','A3'],['C7','C8'],['A12','T−12']],probe:['E8','E12']}),
    npn:()=>({next:6,parts:[
      makePart(1,'dc',['T+1','T−1']),
      makePart(2,'switch',['B2','B4']),
      makePart(3,'resistor',['C4','C7'],10000),
      makePart(4,'npn',['E7','F8','F9']),
      makePart(5,'resistor',['H5','H8'],330)
    ],wires:[['T+2','A2'],['F5','D+5'],['T+13','D+13'],['G9','D−9'],['T−14','D−14']],probe:['I8','I9']})
  };

  const topics=SUBJECT_CATALOG.technology.topics;
  const thumbnail=`<svg viewBox="0 0 240 130"><rect width="240" height="130" fill="#eaf1f9"/><rect x="19" y="14" width="201" height="101" rx="13" fill="#fffdf6" stroke="#aebccd"/><path d="M30 34H210M30 96H210" stroke="#e35d5b" stroke-width="3"/><path d="M30 46H210M30 84H210" stroke="#4b7fa6" stroke-width="3"/><path d="M50 34V67H130M163 67H189V96" fill="none" stroke="#218a73" stroke-width="5" stroke-linecap="round"/><rect x="79" y="60" width="47" height="14" rx="5" fill="#d1a671"/><path d="M93 60V74M111 60V74" stroke="#73452a" stroke-width="4"/><circle cx="147" cy="67" r="13" fill="#ff5959"/><circle cx="143" cy="63" r="4" fill="#ffc8bd"/></svg>`;
  topics.push({topicVi:'THPT · Thực hành lắp ráp mạch điện',topicEn:'Hands-on circuit assembly',experiments:[{
    id:'circuit-builder',ready:true,code:'CN-BB',titleVi:'Lắp ráp và kiểm thử mạch điện',titleEn:'Breadboard circuit builder',
    descVi:'Lắp linh kiện trên breadboard, nối dây, chạy mô phỏng và đo điện áp, dòng điện.',
    descEn:'Design, wire, simulate and measure circuits on a breadboard.',thumbSvg:thumbnail
  }]});

  const root=document.createElement('section');
  root.id='circuit-builder';
  root.hidden=true;
  root.innerHTML=`
    <header class="builder-header">
      <button type="button" class="lab-nav-back">← Công nghệ</button>
      <h2>Lắp ráp và kiểm thử mạch điện</h2>
      <button type="button" data-command="run" class="builder-primary">▶ Chạy thử</button>
    </header>
    <div class="builder-layout">
      <main class="builder-workbench">
        <div class="builder-board-title">
          <div><h3>Breadboard</h3><span>A–E và F–J nối dọc theo từng cột</span></div>
          <div class="builder-zoom" role="group" aria-label="Thu phóng breadboard">
            <button type="button" data-board-zoom="out" aria-label="Thu nhỏ" title="Thu nhỏ (Ctrl + con lăn)">−</button>
            <output aria-label="Tỉ lệ hiển thị">100%</output>
            <button type="button" data-board-zoom="in" aria-label="Phóng to" title="Phóng to (Ctrl + con lăn)">+</button>
            <button type="button" data-board-zoom="reset" aria-label="Về tỉ lệ mặc định" title="Về 100%">↺</button>
          </div>
        </div>
        <div class="builder-board-scroll" tabindex="0" aria-label="Vùng cuộn breadboard">
          <svg class="builder-board" viewBox="0 0 ${width} ${boardHeight}" aria-label="Breadboard 16 cột"></svg>
        </div>
      </main>
      <aside class="builder-sidebar" aria-label="Điều khiển bàn mạch">
        <div class="builder-toolbar">
          <button type="button" data-command="undo">Hoàn tác</button>
        </div>
        <p class="builder-status" role="status"></p>
        <p class="builder-meter" aria-label="Điện áp que đo">—</p>
        <div class="builder-card">
          <h3>Thêm linh kiện</h3>
          <div class="builder-palette"></div>
        </div>
        <div class="builder-card">
          <h3>Mạch mẫu</h3>
          <div class="builder-samples">
            <button type="button" data-sample="led">LED DC</button>
            <button type="button" data-sample="ac">Chỉnh lưu AC</button>
            <button type="button" data-sample="npn">Transistor</button>
            <button type="button" data-sample="blank">Mạch trống</button>
          </div>
        </div>
        <div class="builder-card">
          <h3>Đấu nối</h3>
          <div class="builder-items"></div>
          <div class="builder-properties"></div>
        </div>
        <div class="builder-card">
          <h3>Số đo mô phỏng</h3>
          <canvas class="builder-trace" width="340" height="100" aria-label="Đồ thị điện áp của que đo theo thời gian"></canvas>
          <button type="button" data-command="record" disabled>Ghi kết quả</button>
          <div class="builder-results">
            <table><thead><tr><th>t (s)</th><th>Que đo</th><th>U (V)</th></tr></thead>
            <tbody id="builder-measurements"></tbody></table>
          </div>
        </div>
        <details class="builder-card">
          <summary>Cách lắp và mô hình tính</summary>
          <p>Chọn linh kiện rồi chạm các lỗ theo thứ tự chân. Hai dải đỏ và hai dải xanh là bốn đường nguồn riêng biệt. Nối dây giữa các nhóm lỗ để hoàn thành mạch.</p>
          <p>Nguồn AC tạo sóng sin. Mô hình diode dùng điện áp ngưỡng, còn transistor NPN mô phỏng ngắt, khuếch đại và bão hòa. Tụ điện bắt đầu với điện áp bằng 0.</p>
        </details>
      </aside>
    </div>`;
  document.body.append(root);
  const select=selector=>root.querySelector(selector);
  const board=select('.builder-board'), status=select('.builder-status');
  const boardViewport=select('.builder-board-scroll'), zoomControls=select('.builder-zoom');
  const items=select('.builder-items'), properties=select('.builder-properties');
  const runButton=select('[data-command="run"]'), recordButton=select('[data-command="record"]');
  const trace=select('.builder-trace').getContext('2d');
  let circuit;
  try { circuit=JSON.parse(localStorage.getItem(savedKey)); } catch {}
  if (!validCircuit(circuit)) circuit=samples.led();
  let mode='wire', pending=[], selected=null, engine=null, frame=0, time=0;
  let results=null, history=[], samplesTrace=[], previousOverflow='';
  const netOf=id=>holes.get(id).bus;
  const locale=(v,digits=2)=>Number(v).toLocaleString('vi-VN',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const schematic=window.circuitSchematic.attach(boardViewport,'breadboard',()=>{
    const node=window.circuitSolver.linkNets(circuit.wires,netOf);
    const labels=new Map();
    function label(pin){
      const root=node(pin);
      if(!labels.has(root))labels.set(root,'N'+(labels.size+1));
      return labels.get(root);
    }
    return {
      parts:circuit.parts.map(({id,type,value,pins,closed})=>({id,type,value,closed,nodes:pins.map(label)})),
      probe:circuit.probe.map(label)
    };
  },{label:'Breadboard',also:()=>[select('.builder-board-title')]});
  select('.builder-board-title').before(schematic.bar);

  let boardZoom=1, pinchGap=0;
  const touchPointer=window.matchMedia('(any-pointer: coarse)');
  const zoomMinimum=()=>touchPointer.matches?1:.65;
  const maxZoom=2.8;

  function updateZoomControls() {
    zoomControls.querySelector('output').value=Math.round(boardZoom*100)+'%';
    zoomControls.querySelector('[data-board-zoom="out"]').disabled=boardZoom<=zoomMinimum();
    zoomControls.querySelector('[data-board-zoom="in"]').disabled=boardZoom>=maxZoom;
  }

  function zoomBoard(next, eventX, eventY) {
    next=Math.max(zoomMinimum(),Math.min(maxZoom,next));
    if (next===boardZoom) { updateZoomControls(); return; }

    const view=boardViewport.getBoundingClientRect();
    const previous=board.getBoundingClientRect();
    const x=eventX===undefined?boardViewport.clientWidth/2:eventX-view.left;
    const y=eventY===undefined?boardViewport.clientHeight/2:eventY-view.top;
    const relativeX=(boardViewport.scrollLeft+x)/previous.width;
    const relativeY=(boardViewport.scrollTop+y)/previous.height;
    boardZoom=next;
    board.style.setProperty('--builder-board-zoom',next);
    const measured=board.getBoundingClientRect();
    boardViewport.scrollLeft=relativeX*measured.width-x;
    boardViewport.scrollTop=relativeY*measured.height-y;
    updateZoomControls();
  }

  zoomControls.addEventListener('click',event=>{
    const action=event.target.closest('[data-board-zoom]')?.dataset.boardZoom;
    if(action==='out')zoomBoard(boardZoom/1.2);
    if(action==='in')zoomBoard(boardZoom*1.2);
    if(action==='reset')zoomBoard(1);
  });
  boardViewport.addEventListener('wheel',event=>{
    if (!event.ctrlKey) return;
    event.preventDefault();
    const direction=Math.sign(event.deltaY);
    zoomBoard(boardZoom*Math.pow(1.12,-direction),event.clientX,event.clientY);
  },{passive:false});
  function pinch(event) {
    if (event.touches.length!==2) return;
    event.preventDefault();
    const [a,b]=event.touches;
    const gap=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if (pinchGap>4 && gap>4) {
      zoomBoard(boardZoom*gap/pinchGap,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
    }
    pinchGap=gap;
  }
  boardViewport.addEventListener('touchstart',pinch,{passive:false});
  boardViewport.addEventListener('touchmove',pinch,{passive:false});
  for (const type of ['touchend','touchcancel']) {
    boardViewport.addEventListener(type,()=>{pinchGap=0;});
  }
  touchPointer.addEventListener('change',()=>{
    if (!root.hidden) zoomBoard(boardZoom);
  });

  function validCircuit(value) {
    if(!value || !Array.isArray(value.parts) || !Array.isArray(value.wires) || !Array.isArray(value.probe)) return false;
    if(!Number.isInteger(value.next) || value.parts.length>28 || value.wires.length>64) return false;
    return value.parts.every(p=>p && Object.hasOwn(templates,p.type) && Number.isInteger(p.id) && Array.isArray(p.pins) &&
      p.pins.length===templates[p.type].pins.length && p.pins.every(id=>holes.has(id)) &&
      Number.isFinite(p.value) && (!templates[p.type].min || p.value>=templates[p.type].min && p.value<=templates[p.type].max) &&
      (p.type!=='ac' || Number.isFinite(p.frequency) && p.frequency>=10 && p.frequency<=100)) &&
      value.wires.every(w=>Array.isArray(w)&&w.length===2&&w.every(id=>holes.has(id))) &&
      (value.probe.length===0||value.probe.length===2)&&value.probe.every(id=>holes.has(id));
  }

  function persist() {
    try { localStorage.setItem(savedKey,JSON.stringify(circuit)); } catch {}
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame=0;
    engine=null;
    runButton.textContent='▶ Chạy thử';
  }

  function saveChange(change) {
    history.push(structuredClone(circuit));
    if (history.length>25) history.shift();
    stop();
    results=null;
    samplesTrace=[];
    change();
    persist();
    render();
  }

  function description() {
    if (mode==='probe') return pending.length?'Chọn vị trí que đen (−).':'Chọn vị trí que đỏ (+).';
    if (mode==='wire') return pending.length?'Chọn lỗ ở đầu còn lại của dây.':'Chọn hai lỗ để nối dây.';
    const type=templates[mode];
    return type?'Chọn lỗ cho '+type.name+' · chân '+type.pins[pending.length]+'.':'Chọn linh kiện hoặc dây nối để tiếp tục.';
  }

  function setMode(key) {
    mode=key;
    pending=[];
    status.textContent=description();
    renderBoard();
    renderPalette();
  }

  function attachPin(id) {
    if (!mode) {
      status.textContent='Chọn linh kiện, dây nối hoặc que đo trước.';
      return;
    }
    if (pending.includes(id)) {
      status.textContent='Chọn một lỗ khác.';
      return;
    }
    pending.push(id);
    const quantity=templates[mode]?.pins.length||2;
    if (pending.length!==quantity) {
      renderBoard();
      status.textContent=description();
      return;
    }
    const pins=pending;
    pending=[];
    if (mode==='probe') {
      circuit.probe=pins;
      persist();
      samplesTrace=[];
      render();
      status.textContent='Đã đặt hai que đo tại '+pins.join(' và ')+'.';
      return;
    }
    if ((mode==='wire' && circuit.wires.length>=64) || (mode!=='wire' && circuit.parts.length>=28)) {
      status.textContent='Bàn mạch đã đạt giới hạn linh kiện hoặc dây nối.';
      renderBoard();
      return;
    }
    saveChange(()=>{
      if (mode==='wire') {
        circuit.wires.push(pins);
        selected={kind:'wire',id:circuit.wires.length-1};
      } else {
        const part=makePart(circuit.next++,mode,pins);
        circuit.parts.push(part);
        selected={kind:'part',id:part.id};
      }
    });
    status.textContent=description();
  }

  const escape=text=>String(text).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const markedText=(x,y,label)=>`<text x="${x}" y="${y}" class="builder-chip-label">${escape(label)}</text>`;
  function drawPart(part) {
    const pins=part.pins.map(id=>holes.get(id));
    const [first,second,third]=pins;
    const cx=(first.x+second.x)/2;
    const cy=(first.y+second.y)/2;
    const active=selected?.kind==='part'&&selected.id===part.id;
    const value=templates[part.type];
    const strength=part.type==='led'?Math.min(1,Math.max(0,(results?.readings.get(part.id)?.amps??0)/.015)):0;
    const pcbClass='builder-device '+(active?'is-active':'');
    let glyph;
    if(part.type==='led') glyph=`<path d="M-13 8V-3a13 13 0 0 1 26 0V8Z" fill="${strength?'#ff3a43':'#922b37'}"/><path d="M-17 8H17" stroke="#672830" stroke-width="4"/><circle cx="0" cy="-3" r="23" fill="#ff433f" opacity="${strength*.36}"/>`;
    else if(part.type==='resistor') glyph='<rect x="-23" y="-10" width="46" height="20" rx="8" fill="#d7ac73"/><path d="M-12-9V9M9-9V9" stroke="#67462a" stroke-width="4"/>';
    else if(part.type==='diode') glyph='<rect x="-22" y="-11" width="44" height="22" rx="5" fill="#344352"/><path d="M10-10V10" stroke="#e1ebed" stroke-width="5"/>';
    else if(part.type==='capacitor') glyph='<rect x="-18" y="-15" width="36" height="30" rx="8" fill="#4e7aaa"/><path d="M-5-7V7M5-7V7" stroke="white" stroke-width="3"/>';
    else if(part.type==='npn') glyph='<path d="M-20 12V-3a20 16 0 0 1 40 0V12Z" fill="#3c4b5d"/><text y="5" class="builder-device-text">NPN</text>';
    else if(part.type==='switch') glyph=`<rect x="-24" y="-13" width="48" height="26" rx="5" fill="#315071"/><path d="M-13 4L13 ${part.closed?4:-7}" stroke="#eee3cc" stroke-width="5" stroke-linecap="round"/>`;
    else glyph=`<rect x="-28" y="-15" width="56" height="30" rx="7" fill="#244d70"/><text y="5" class="builder-device-text">${value.mark}</text>`;
    const offsetY=third?-28:0;
    const legs=pins.map(p=>`<path d="M${p.x} ${p.y}L${cx} ${cy+offsetY}" class="builder-leg"/>`).join('');
    return `<g class="${pcbClass}" data-part="${part.id}"><title>${value.name} · ${escape(part.pins.join(' / '))}</title>${legs}<g transform="translate(${cx} ${cy+offsetY})">${glyph}</g>${markedText(cx,cy+offsetY+24,value.mark+part.id)}</g>`;
  }

  const paper=`<rect x="11" y="12" width="${width-22}" height="${boardHeight-24}" rx="25" class="builder-paper"/>
    <rect x="19" y="413" width="${width-38}" height="24" rx="4" class="builder-notch"/>
    ${[57,106,744,793].map((y,i)=>`<path d="M44 ${y+21}H${width-44}" class="builder-rail ${i%2?'negative':'positive'}"/>
      <text x="32" y="${y+4}" class="builder-rail-sign">${i%2?'−':'+'}</text>`).join('')}
    ${Array.from({length:columns},(_,i)=>`<text x="${columnX(i)}" y="154" class="builder-grid-label">${i+1}</text>`).join('')}
    ${rowNames.slice(2,12).map((n,i)=>`<text x="32" y="${rowY[i+2]+5}" class="builder-grid-label">${n}</text>`).join('')}`;
  const targets=[...holes.values()].map((h,index)=>`<g role="button" data-hole="${h.id}" tabindex="${index===0?'0':'-1'}"
    aria-label="Lỗ ${h.id}" class="builder-hole">
    <circle cx="${h.x}" cy="${h.y}" r="22" fill="transparent"/><circle cx="${h.x}" cy="${h.y}" r="8" class="builder-hole-dot"/>
    </g>`).join('');
  board.innerHTML=paper+targets+'<g class="builder-wire-layer"></g><g class="builder-part-layer"></g>';
  const partLayer=select('.builder-part-layer'), wireLayer=select('.builder-wire-layer');

  function renderBoard() {
    const focusBus=pending.length?netOf(pending[0]):null;
    for (const node of board.querySelectorAll('[data-hole]')) {
      const id=node.dataset.hole;
      node.classList.toggle('is-bus',focusBus===netOf(id));
      node.classList.toggle('is-picked',pending.includes(id));
      node.classList.toggle('has-lead',circuit.probe.includes(id) || circuit.wires.some(w=>w.includes(id)) ||
        circuit.parts.some(p=>p.pins.includes(id)));
    }
    wireLayer.innerHTML=circuit.wires.map(([from,to],index)=>{
      const a=holes.get(from), b=holes.get(to), x=(a.x+b.x)/2,y=(a.y+b.y)/2;
      const color=from.includes('−')||to.includes('−')?'#314158':theme[index%theme.length];
      return `<path d="M${a.x} ${a.y}Q${x+12} ${y-25} ${b.x} ${b.y}" fill="none" stroke="${color}" class="builder-jumper ${selected?.kind==='wire'&&selected.id===index?'is-selected':''}"/>`;
    }).join('');
    partLayer.innerHTML=circuit.parts.map(drawPart).join('');
  }

  function renderPalette() {
    select('.builder-palette').innerHTML=Object.entries({...templates,wire:{mark:'↔',name:'Dây nối'},probe:{mark:'V',name:'Que đo điện áp'}})
      .map(([type,data])=>`<button type="button" data-mode="${type}" aria-pressed="${mode===type}"><b>${data.mark}</b>${data.name}</button>`).join('');
  }

  function setting(key,label,value,min,max,step,unit) {
    return `<div class="builder-setting"><label for="builder-range-${key}">${label}<output>${value} ${unit}</output></label>
     <div><button type="button" data-step="${key}:-1" aria-label="Giảm ${label}">−</button>
     <input id="builder-range-${key}" aria-label="${label}" data-setting="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
     <button type="button" data-step="${key}:1" aria-label="Tăng ${label}">+</button></div></div>`;
  }

  function renderItems() {
    const part=circuit.parts.find(p=>selected?.kind==='part'&&p.id===selected.id);
    items.innerHTML=[
      ...circuit.parts.map(p=>`<button type="button" data-pick="part:${p.id}" aria-pressed="${part===p}"><b>${templates[p.type].mark}${p.id}</b><span>${templates[p.type].name} · ${escape(p.pins.join(' / '))}</span></button>`),
      ...circuit.wires.map((pixels,i)=>`<button type="button" data-pick="wire:${i}" aria-pressed="${selected?.kind==='wire'&&selected.id===i}"><b>↗${i+1}</b><span>${escape(pixels.join(' ↔ '))}</span></button>`)
    ].join('')||'<p>Chưa có linh kiện hoặc dây nối.</p>';
    properties.innerHTML=selected?'<button type="button" data-command="remove">Xóa mục đã chọn</button>':'';
    if (part) {
      const cfg=templates[part.type];
      const pins=cfg.pins.map((pin,i)=>pin+' → '+part.pins[i]).join(' · ');
      properties.insertAdjacentHTML('beforeend','<p>'+escape(pins)+'</p>');
      if(cfg.min!==undefined) {
        properties.insertAdjacentHTML('beforeend',setting('value',cfg.name,part.value,cfg.min,cfg.max,cfg.step,cfg.unit));
      }
      if(part.type==='ac') properties.insertAdjacentHTML('beforeend',setting('frequency','Tần số',part.frequency,10,100,1,'Hz'));
      if(part.type==='switch') properties.insertAdjacentHTML('beforeend',`<div class="builder-switch" role="group" aria-label="Trạng thái công tắc">
        <button type="button" data-closed="1" aria-pressed="${part.closed}">Đóng</button>
        <button type="button" data-closed="0" aria-pressed="${!part.closed}">Mở</button></div>`);
      properties.insertAdjacentHTML('beforeend','<p class="builder-part-result"></p>');
    }
  }

  function paintTrace() {
    const {width:w,height:h}=trace.canvas;
    trace.fillStyle='#edf4fc';trace.fillRect(0,0,w,h);
    trace.strokeStyle='#bdcddb';
    trace.beginPath();trace.moveTo(7,h/2);trace.lineTo(w-7,h/2);trace.stroke();
    if (samplesTrace.length<2) return;
    const scale=Math.max(1,...samplesTrace.map(Math.abs));
    trace.strokeStyle='#246cbb';trace.lineWidth=2;
    trace.beginPath();
    samplesTrace.forEach((n,i)=>{
      const x=8+i*(w-16)/Math.max(1,samplesTrace.length-1), y=h/2-n/scale*(h-16)/2;
      if(i===0)trace.moveTo(x,y);else trace.lineTo(x,y);
    });
    trace.stroke();
  }

  function probeReading() {
    if (!results || circuit.probe.length!==2) return null;
    return results.probe(...circuit.probe);
  }

  function paintMeasurements() {
    const meter=select('.builder-meter'), value=probeReading();
    const label=circuit.probe.length===2?circuit.probe.join(' → '):'Chưa đặt que đo';
    meter.textContent=label+' · '+(value===null?'—':locale(value,3)+' V');
    recordButton.disabled=value===null;
    const detail=select('.builder-part-result');
    const m=selected?.kind==='part'?results?.readings.get(selected.id):null;
    if(detail) detail.textContent=m?'U = '+locale(m.volts,3)+' V · I = '+locale(m.amps*1000,2)+' mA'
      +(m.baseCurrent===undefined?'':' · I_B = '+locale(m.baseCurrent*1000,2)+' mA'):'';
    paintTrace();
  }

  function render() {
    renderBoard();
    schematic.update();
    renderPalette();
    renderItems();
    paintMeasurements();
    select('[data-command="undo"]').disabled=!history.length;
  }

  function updatePart(key,value) {
    const part=circuit.parts.find(p=>selected?.kind==='part'&&p.id===selected.id);
    if(!part || part[key]===value) return;
    saveChange(()=>{part[key]=value;});
    status.textContent='Đã cập nhật '+templates[part.type].name+'. Chạy thử để lấy số đo mới.';
  }

  function drawSimulation() {
    if(!engine) return;
    try {
      for(let i=0;i<8;i++){
        time+=engine.dt;
        results=engine.step(time,engine.dt);
        const probe=probeReading();
        if(probe!==null)samplesTrace.push(probe);
      }
      if(samplesTrace.length>160)samplesTrace.splice(0,samplesTrace.length-160);
      const tooMuch=circuit.parts.some(part=>part.type==='led'&&results.readings.get(part.id).amps>.025);
      const highSource=circuit.parts.some(part=>['dc','ac'].includes(part.type)&&Math.abs(results.readings.get(part.id).amps)>2);
      const message=highSource?'Dòng nguồn vượt 2 A trong mô phỏng. Kiểm tra nhánh ngắn mạch.':
        tooMuch?'Dòng qua LED vượt 25 mA. Kiểm tra điện trở hạn dòng.':'Đang mô phỏng.';
      if(status.textContent!==message)status.textContent=message;
      partLayer.innerHTML=circuit.parts.map(drawPart).join('');
      paintMeasurements();
      frame=requestAnimationFrame(drawSimulation);
    } catch(error) {
      stop();
      results=null;
      paintMeasurements();
      status.textContent=error.message;
    }
  }

  function runSimulation() {
    if(engine){stop();status.textContent='Đã dừng ở t = '+locale(time,3)+' s.';return;}
    try {
      engine=window.circuitSolver.create(circuit.parts,circuit.wires,netOf);
      time=0;
      samplesTrace=[];
      runButton.textContent='⏸ Dừng';
      drawSimulation();
    } catch(error) { status.textContent=error.message; }
  }

  function record() {
    const value=probeReading();
    if(value===null)return;
    const row=select('#builder-measurements').insertRow();
    for(const entry of [locale(time,3),circuit.probe.join(' → '),locale(value,3)])row.insertCell().textContent=entry;
  }

  function loadCircuit(key) {
    saveChange(()=>{circuit=key==='blank'?blank():samples[key]();selected=null;pending=[];});
    status.textContent=key==='blank'?'Bàn mạch trống. Chọn linh kiện để bắt đầu.':'Đã mở mạch mẫu. Chọn Chạy thử để xem kết quả.';
  }

  board.addEventListener('click',event=>{
    const key=event.target.closest('[data-hole]')?.dataset.hole;
    if (key) attachPin(key);
  });
  board.addEventListener('keydown',event=>{
    const target=event.target.closest('[data-hole]');
    if(!target)return;
    const h=holes.get(target.dataset.hole);
    if(event.key==='Enter'||event.key===' '){event.preventDefault();attachPin(h.id);return;}
    const delta={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[event.key];
    if(!delta)return;
    event.preventDefault();
    const row=Math.min(rowNames.length-1,Math.max(0,h.row+delta[0]));
    const column=Math.min(columns-1,Math.max(0,h.col+delta[1]));
    const next=[...board.querySelectorAll('[data-hole]')][row*columns+column];
    target.setAttribute('tabindex','-1');
    next.tabIndex=0;
    next.focus();
  });

  root.addEventListener('click',event=>{
    const key=event.target.closest('button');
    if(!key)return;
    const {mode,sample,pick,step,closed,command}=key.dataset;
    if(mode)return setMode(mode);
    if(sample)return loadCircuit(sample);
    if(pick){
      const [kind,id]=pick.split(':');
      selected={kind,id:Number(id)};
      render();
    }
    if(step){
      const [name,dir]=step.split(':');
      const input=select('[data-setting="'+name+'"]');
      if(dir==='1')input.stepUp();else input.stepDown();
      updatePart(name,+input.value);
    }
    if(closed!==undefined)updatePart('closed',closed==='1');
    if(command==='run')runSimulation();
    if(command==='record')record();
    if(command==='remove'&&selected) {
      saveChange(()=>{
        if(selected.kind==='part')circuit.parts=circuit.parts.filter(p=>p.id!==selected.id);
        else circuit.wires.splice(selected.id,1);
        selected=null;
      });
    }
    if(command==='undo'&&history.length){
      stop();circuit=history.pop();selected=null;pending=[];results=null;samplesTrace=[];
      persist();render();status.textContent='Đã hoàn tác thao tác cuối.';
    }
  });
  root.addEventListener('input',event=>{
    const key=event.target.dataset.setting;
    if(key) {
      const output=event.target.closest('.builder-setting').querySelector('output');
      const unit=key==='frequency'?'Hz':templates[circuit.parts.find(p=>p.id===selected?.id).type].unit;
      output.value=event.target.value+' '+unit;
    }
  });
  root.addEventListener('change',event=>{
    const key=event.target.dataset.setting;
    if(key)updatePart(key,Number(event.target.value));
  });

  function closeBuilder() {
    stop();
    root.hidden=true;
    document.body.style.overflow=previousOverflow;
  }
  select('.lab-nav-back').addEventListener('click',closeBuilder);
  window.openCircuitBuilder=()=>{
    previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    root.hidden=false;
    zoomBoard(boardZoom);
    render();
    status.textContent=description();
  };
  updateSubjectCounts();
})();
