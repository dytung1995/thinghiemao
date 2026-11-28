(() => {
  const tools = window.labCircuitGeometry;
  if (!tools) return;
  const {T, setup, mat, box, cyl, label, tube} = tools;
  const $ = id => document.getElementById(id);
  const round = (n, digits = 2) => Number(n).toFixed(digits);
  const style = `
    .circuit-view-options { display:flex; flex-wrap:wrap; gap:6px; margin:0 0 6px; }
    .circuit-view-options button {
      min-height:44px; padding:6px 12px; border:1px solid #c4d7f1;
      border-radius:10px; background:#f2f7fe; color:#2456a6;
      font:600 13px system-ui,sans-serif; cursor:pointer;
    }
    .circuit-zoom { display:flex; align-items:center; gap:4px; padding:0; }
    .circuit-zoom button {
      width:44px; height:44px; padding:0; border:1px solid #c4d7f1; border-radius:10px;
      background:#f2f7fe; color:#2456a6; font:700 19px system-ui,sans-serif; cursor:pointer;
    }
    .circuit-zoom button:disabled { opacity:.45; cursor:default; }
    .circuit-zoom output { min-width:3.4em; color:#294c73; text-align:center; font:600 12px system-ui,sans-serif; }
    .circuit-zoom[hidden] { display:none !important; }
    .circuit-zoom-floating { position:absolute; top:6px; right:6px; z-index:9; border-radius:12px; padding:3px; background:#f8fbffdc; }
    .circuit-view-options button[aria-pressed="true"] { background:#dbeafe; border-color:#8eb3e2; }
    .circuit-view-options button:focus-visible { outline:2px solid #2563eb; outline-offset:2px; }
    .circuit-view-options[hidden], .circuit-stage[hidden], .circuit-diagram-hidden { display:none !important; }
    .circuit-stage {
      display:block; position:relative; width:100%; height:clamp(245px,52dvh,520px);
      overflow:hidden; border:1px solid #cbddeb; border-radius:14px; background:#e4edf5;
    }
    #diode-view:has(.circuit-stage),#zener-view:has(.circuit-stage) {
      height:auto !important; background:none !important; border-radius:0 !important;
    }
    #diode-view:has(.circuit-stage) #diode-fallback,#zener-view:has(.circuit-stage) #zener-fallback {
      height:clamp(245px,52dvh,520px) !important;
    }
    .circuit-stage canvas { display:block; width:100%; height:100%; touch-action:none; }
  `;

  function addStyle(doc) {
    if (doc.getElementById('circuit-visual-style')) return;
    const node = doc.createElement('style');
    node.id = 'circuit-visual-style';
    node.textContent = style;
    doc.head.append(node);
  }

  function createZoom(doc, changed) {
    const min=.8, max=2.8, increment=1.2;
    let factor=1, offsetX=0, offsetY=0;
    const group=doc.createElement('div');
    group.className='circuit-zoom';
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Thu phóng thiết bị 3D');
    group.addEventListener('pointerdown', event=>event.stopPropagation());

    const output=doc.createElement('output');
    output.setAttribute('aria-label','Mức thu phóng');
    const button=(text,name,fn)=>{
      const control=doc.createElement('button');
      control.type='button';
      control.textContent=text;
      control.setAttribute('aria-label',name);
      control.title=name;
      control.onclick=fn;
      return control;
    };
    const minus=button('−','Thu nhỏ mô hình',()=>zoom.scale(1/increment));
    const plus=button('+','Phóng to mô hình',()=>zoom.scale(increment));
    const reset=button('↺','Về mức thu phóng mặc định',()=>set(1,0,0));
    group.append(minus,output,plus,reset);

    function set(next,x,y) {
      const slack=Math.max(0,(next-1)*.5);
      factor=next;
      offsetX=Math.max(-slack,Math.min(slack,x));
      offsetY=Math.max(-slack,Math.min(slack,y));
      output.value=Math.round(factor*100)+'%';
      minus.disabled=factor<=min;
      plus.disabled=factor>=max;
      changed();
    }

    const zoom={
      group,
      apply(camera,width,height) {
        if (!width || !height) return;
        camera.zoom=factor;
        camera.setViewOffset(width,height,-offsetX*width,-offsetY*height,width,height);
      },
      scale(multiplier,x=.5,y=.5) {
        const next=Math.max(min,Math.min(max,factor*multiplier));
        if (next===factor) return;
        const ratio=next/factor;
        set(next,offsetX*ratio+(x-.5)*(1-ratio),offsetY*ratio+(y-.5)*(1-ratio));
      }
    };
    output.value='100%';
    return zoom;
  }

  function connectZoom(canvas, readZoom, adjusts, cancelAction) {
    const touches=new Map();
    let pinching=false, distance=0;
    const pinchDistance=()=>{
      const [a,b]=touches.values();
      return Math.hypot(a.x-b.x,a.y-b.y);
    };
    function zoomAt(multiplier,x,y) {
      const rect=canvas.getBoundingClientRect();
      readZoom()?.scale(multiplier,(x-rect.left)/rect.width,(y-rect.top)/rect.height);
    }
    canvas.style.touchAction='none';
    canvas.addEventListener('wheel',event=>{
      if (event.defaultPrevented || adjusts(event) || !readZoom()) return;
      event.preventDefault();
      event.stopPropagation();
      const unit=event.deltaMode===1?16:event.deltaMode===2?200:1;
      zoomAt(Math.exp(-Math.max(-500,Math.min(500,event.deltaY*unit))*.0016),event.clientX,event.clientY);
    },{passive:false});
    canvas.addEventListener('pointerdown',event=>{
      if (event.pointerType!=='touch') return;
      touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
      canvas.setPointerCapture(event.pointerId);
      if (touches.size<2) return;
      pinching=true;
      distance=pinchDistance();
      cancelAction();
      event.stopImmediatePropagation();
    },true);
    canvas.addEventListener('pointermove',event=>{
      if (!touches.has(event.pointerId)) return;
      touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
      if (!pinching) return;
      if (touches.size>=2) {
        const current=pinchDistance();
        const [a,b]=touches.values();
        if (distance>4 && current>4) zoomAt(current/distance,(a.x+b.x)/2,(a.y+b.y)/2);
        distance=current;
      }
      event.stopImmediatePropagation();
    },true);
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      canvas.addEventListener(type,event=>{
        if (!touches.delete(event.pointerId)) return;
        if (pinching) event.stopImmediatePropagation();
        if (touches.size<2) distance=0;
        if (touches.size===0) pinching=false;
      },true);
    }
  }

  const legacyZooms=new WeakSet();
  function addLegacyZoom(model) {
    if (!model) return;
    const {host,cam,r,zoomOptions={}}=model;
    const canvas=r.domElement;
    if (legacyZooms.has(canvas)) return;
    legacyZooms.add(canvas);
    const doc=host.ownerDocument;
    addStyle(doc);
    if (doc.defaultView.getComputedStyle(host).position==='static') host.style.position='relative';
    const zoom=createZoom(doc,()=>zoom.apply(cam,host.clientWidth,host.clientHeight));
    zoom.group.classList.add('circuit-zoom-floating','no-print');
    host.append(zoom.group);
    connectZoom(canvas,()=>zoom,zoomOptions.adjusts||(()=>false),zoomOptions.cancel||
      (()=>host.dispatchEvent(new doc.defaultView.PointerEvent('pointercancel'))));
  }

  function makeWorkbench() {
    const group = new T.Group();
    const palette = {
      bench: mat(0xf0e6d3, .02, .8), board: mat(0x7995ac, .18, .56),
      case: mat(0x263d59, .22, .41), plastic: mat(0xebf0f5, .09, .48),
      steel: mat(0xc3d1dc, .75, .26), black: mat(0x232931, .12, .50),
      red: mat(0xcc263e, .12, .38), copper: mat(0xb96b2d, .60, .34),
      brass: mat(0xd5a64e, .55, .32), beige: mat(0xd5b784, .08, .57),
      blue: mat(0x295cb3, .17, .39)
    };
    box(group, 23, .16, 18, palette.bench, 0, -.20, 0);
    box(group, 11.4, .25, 7.6, palette.board, 0, 0, 0);
    return {group, palette, root: group, hits: [], updates: []};
  }

  function plate(b, x, z, width, depth, material, y = .35, height = .44) {
    return box(b.root, width, height, depth, material, x, y, z);
  }

  function text(b, x, z, width, height, content, options = {}) {
    const {color = '#172940', background = null, y = .62} = options;
    const plane = label(b.root, x, y, z, width, height, content, color, background);
    plane.o.rotation.x = -Math.PI / 2;
    plane.o.castShadow = false;
    plane.o.receiveShadow = false;
    plane.set(content);
    return plane;
  }

  function terminal(b, x, z, polarity = 'red', y = .52) {
    cyl(b.root, .13, .07, b.palette.steel, x, y, z);
    cyl(b.root, .09, .15, b.palette[polarity], x, y + .08, z);
    return [x, y + .16, z];
  }

  function mark(b, item, action) {
    if (action) {
      item.userData.circuitAction = action;
      b.hits.push(item);
    }
    return item;
  }

  function line(b, start, end, color = 'red', via = [], radius = .052) {
    const points = [start, ...via.map(([x,z,y = .27]) => [x,y,z]), end];
    tube(b.root, points, b.palette[color], radius);
    return b.root.children.at(-1);
  }

  function register(b, update) {
    b.updates.push(update);
  }

  function meter(b, x, z, name, options = {}) {
    const {action, width = 2.45, color = '#a8ffcd'} = options;
    mark(b, plate(b, x, z, width, 1.72, b.palette.case, .46, .65), action);
    plate(b, x, z, width - .18, 1.57, b.palette.plastic, .82, .08);
    const title = text(b, x, z - .51, width - .31, .3, name, {y:.87});
    const screen = text(b, x, z, width - .34, .52, '—', {color, background:'#071519', y:.87});
    return {
      title, screen,
      red: terminal(b, x - width * .34, z + .62, 'red', .87),
      black: terminal(b, x + width * .34, z + .62, 'black', .87)
    };
  }

  function lever(b, x, z, action, isClosed, name = 'KHÓA K') {
    mark(b, plate(b, x, z, 1.83, 1.22, b.palette.plastic), action);
    text(b, x, z + .43, 1.55, .24, name);
    const left = terminal(b, x - .63, z, 'brass');
    const right = terminal(b, x + .63, z, 'brass');
    const pivot = new T.Group();
    pivot.position.set(...left);
    b.root.add(pivot);
    mark(b, box(pivot, 1.26, .075, .16, b.palette.brass, .63, 0, 0), action);
    mark(b, box(pivot, .25, .22, .30, b.palette.black, 1.04, .09, 0), action);
    register(b, state => { pivot.rotation.z = isClosed(state) ? 0 : .53; });
    return {left, right};
  }

  function axle(b, x, y, z, radius, length, material) {
    const piece = cyl(b.root, radius, length, material, x, y, z);
    piece.rotation.z = Math.PI / 2;
    return piece;
  }

  function module(b, x, z, name, kind, options = {}) {
    const {action, width = 2.38, read, reversed} = options;
    mark(b, plate(b, x, z, width, 1.15, b.palette.plastic, .28, .26), action);
    text(b, x, z - .40, width - .15, .26, name, {y:.42});
    const reach = width * .39;
    axle(b, x, .55, z, .045, reach * 2, b.palette.steel);
    if (kind === 'coil') {
      axle(b, x, .62, z, .21, width * .53, b.palette.steel);
      for (let i = 0; i < 13; i++) {
        const turn = new T.Mesh(new T.TorusGeometry(.25, .027, 8, 24), b.palette.copper);
        turn.position.set(x + (i - 6) * width * .038, .64, z);
        turn.rotation.y = Math.PI / 2;
        turn.castShadow = true;
        b.root.add(turn);
      }
    } else if (kind === 'capacitor') {
      mark(b, plate(b,x,z,width*.47,.43,b.palette.blue,.65,.39), action);
    } else {
      const isDiode = kind === 'diode' || kind === 'zener';
      const body = kind === 'filter' ? b.palette.blue : isDiode ?
        (kind === 'zener' ? b.palette.copper : b.palette.black) : b.palette.beige;
      mark(b, axle(b, x, .63, z, .19, width * .46, body), action);
      if (isDiode || kind === 'filter') {
        const band = axle(b, x + width * .15, .63, z, .196, .085, b.palette.steel);
        if (reversed) register(b, s=>{ band.position.x=x+width*.15*(reversed(s)?-1:1); });
      } else {
        for (const end of [-1,1]) axle(b,x+end*width*.19,.63,z,.195,.085,b.palette.steel);
      }
    }
    if (read) {
      const screen = text(b, x, z + .43, width - .13, .28, '—', {y:.43});
      register(b, state => screen.set(read(state)));
    }
    return {left:terminal(b, x - reach, z), right:terminal(b, x + reach, z, 'black')};
  }

  function dial(b, x, z, title, action, value, display) {
    mark(b, plate(b, x, z, 2.56, 1.9, b.palette.case, .40, .54), action);
    text(b, x, z - .68, 2.32, .27, title, {y:.69,color:'#edf5ff'});
    cyl(b.root, .55, .12, b.palette.steel, x, .75, z);
    const pointer = new T.Group();
    pointer.position.set(x, .91, z);
    b.root.add(pointer);
    mark(b, cyl(pointer, .42, .32, b.palette.black, 0, 0, 0), action);
    box(pointer, .07, .022, .27, b.palette.plastic, 0, .17, -.17);
    const screen = text(b, x, z + .55, 1.12, .31, '—', {y:.7,color:'#d9f9ff',background:'#0c1c2b'});
    register(b, state => {
      pointer.rotation.y = 2.36 - value(state) * 4.72;
      screen.set(display(state));
    });
    return {
      plus:terminal(b, x + .98, z + .67, 'red', .68),
      minus:terminal(b, x - .98, z + .67, 'black', .68),
      wiper:terminal(b, x, z + .90, 'red', .68)
    };
  }

  function lamp(b, x, z, action, brightness, title = 'ĐÈN') {
    mark(b, plate(b, x, z, 1.65, 1.54, b.palette.case), action);
    text(b, x, z - .57, 1.35, .28, title, {y:.60,color:'#eef5fe'});
    cyl(b.root, .23, .28, b.palette.steel, x, .68, z);
    const material = mat(0xd0e1ed, .11, .27, {emissive:0xffad34,emissiveIntensity:0});
    const bulb = new T.Mesh(new T.SphereGeometry(.28, 24, 16), material);
    bulb.position.set(x, 1.05, z);
    bulb.scale.y = 1.22;
    bulb.castShadow = true;
    b.root.add(bulb);
    mark(b, bulb, action);
    register(b, state => { material.emissiveIntensity = brightness(state) * 1.7; });
    return {red:terminal(b, x - .56, z + .45), black:terminal(b, x + .56, z + .45, 'black')};
  }

  function layer(b, build) {
    const old = b.root;
    const nodes = new T.Group();
    b.root = nodes;
    build();
    b.root = old;
    old.add(nodes);
    return nodes;
  }

  function voltageLeads(b, volt, pairs) {
    const layers = Object.entries(pairs).map(([key,[positive,negative]]) => [key, layer(b, () => {
      line(b, volt.red, positive, 'red', [[positive[0] - .18, 3.27], [positive[0] - .13, positive[2] + .67]]);
      line(b, volt.black, negative, 'black', [[negative[0] + .19, 3.53], [negative[0] + .15, negative[2] + .74]]);
    })]);
    register(b, state => {
      for (const [key, group] of layers) group.visible = key === state.target;
    });
  }

  function diodeBench(b, zener) {
    const source = meter(b,-3.65,-2.35,'NGUỒN DC',{action:'source'});
    const key = lever(b,-.5,-2.45,'power',state=>state.on);
    const amp = meter(b,3.55,-2.35,'AMPE KẾ',{color:'#ffc773'});
    const diode = module(b,-3.55,.12,zener?'DIODE ZENER 3,3 V':'DIODE SILIC',zener?'zener':'diode',{action:'polarity',reversed:s=>s.sign<0});
    const limit = module(b,-.53,.12,'ĐIỆN TRỞ 10 Ω','resistor');
    const pot = dial(b,3.52,.58,'BIẾN TRỞ 100 Ω','pot',s=>s.r/100,s=>s.r+' Ω');
    const volt = meter(b,-2.55,2.64,'VÔN KẾ');
    line(b,source.red,key.left,'red',[[-4.82,-3.34],[-1.58,-3.33]]);
    line(b,key.right,amp.red,'red',[[.48,-1.31],[2.56,-1.34]]);
    line(b,amp.black,diode.left,'red',[[4.83,-.86],[1.15,-.86],[-4.68,-.86]]);
    line(b,diode.right,limit.left);
    line(b,limit.right,pot.wiper,'red',[[1.2,.83],[2.87,1.69]]);
    line(b,source.red,pot.plus,'red',[[-5.12,-2.63],[-4.7,-3.59],[4.96,-3.5],[5.12,1.11]]);
    line(b,source.black,pot.minus,'black',[[-2.46,-1.05],[1.83,-1.02],[1.83,1.31]]);
    line(b,diode.left,volt.red,'red',[[-4.86,2.85],[-4.02,3.37]]);
    line(b,diode.right,volt.black,'black',[[-2.12,1.09],[-1.42,2.56]]);
    const polarity = text(b, 2.72, 2.87, 3.85, .36, 'PHÂN CỰC THUẬN', {y:.19});
    register(b, s => {
      source.screen.set(round(s.vs)+' V');
      const microamp = !zener && s.sign < 0;
      amp.title.set(microamp?'MICROAMPE KẾ':'AMPE KẾ');
      amp.screen.set(round(s.i*(microamp?1000:1),microamp?3:2)+(microamp?' µA':' mA'));
      volt.screen.set(round(s.v,3)+' V');
      polarity.set(s.sign < 0?'PHÂN CỰC NGƯỢC':'PHÂN CỰC THUẬN');
    });
  }

  function seriesBench(b, kind) {
    const isRLC = kind === 'rlc';
    const parallel = kind === 'parallel';
    const single = kind === 'ohm';
    const source = meter(b,-3.55,-2.4,isRLC?'NGUỒN AC':'NGUỒN DC',{action:'source'});
    const key = lever(b,0,-2.46,'power',s=>s.on);
    const am = meter(b,3.55,-2.4,'AMPE KẾ',{color:'#ffc773'});
    const volt = meter(b,0,2.64,'VÔN KẾ',{action:single||isRLC?null:'total'});
    line(b,source.red,key.left,'red',[[-4.65,-3.37],[-.84,-3.38]]);
    line(b,key.right,am.red,'red',[[1.02,-1.32],[2.55,-1.35]]);
    const modules = isRLC ?
      [['r',-3.55,.22,'ĐIỆN TRỞ R','resistor','Ω'],['l',0,.22,'CUỘN CẢM L','coil','mH'],['c',3.55,.22,'TỤ ĐIỆN C','capacitor','µF']] :
      single ? [['r',0,.25,'ĐIỆN TRỞ R','resistor','Ω']] :
      parallel ? [['r1',0,-.13,'ĐIỆN TRỞ R₁','resistor','Ω'],['r2',0,1.22,'ĐIỆN TRỞ R₂','resistor','Ω']] :
      [['r1',-2.10,.25,'ĐIỆN TRỞ R₁','resistor','Ω'],['r2',2.10,.25,'ĐIỆN TRỞ R₂','resistor','Ω']];
    const parts = modules.map(([key,x,z,title,type,unit]) =>
      [key,module(b,x,z,title,type,{action:key,read:s=>s[key]+' '+unit})]);
    const first = parts[0][1], last = parts.at(-1)[1];
    line(b,am.black,first.left,'red',[[4.88,-.8],[first.left[0]-.20,-.71]]);
    line(b,last.right,source.black,'black',[[last.right[0]+.24,last.right[2]+.46],[5.02,1.95],[4.95,3.55],[-5.03,3.57],[-5.05,-1.33],[-2.52,-1.25]]);
    if (parallel) {
      line(b,first.left,last.left,'red',[[-1.6,.37],[-1.53,.98]]);
      line(b,first.right,last.right,'black',[[1.65,.37],[1.59,.98]]);
    } else {
      for (let i=1;i<parts.length;i++) line(b,parts[i-1][1].right,parts[i][1].left);
    }
    const endpoints = Object.fromEntries(parts.map(([k,p])=>[k,[p.left,p.right]]));
    if (!isRLC) endpoints.total = [first.left,last.right];
    voltageLeads(b,volt,endpoints);
    register(b, s => {
      source.screen.set(round(s.u,1)+' V');
      am.screen.set(round(s.ma,1)+' mA');
      volt.title.set('VÔN KẾ'+(s.target==='total'?'':' · '+s.target.toUpperCase()));
      volt.screen.set(round(s.volt)+' V');
    });
  }

  function rectifierBench(b) {
    const source = meter(b,-4,-1.58,'NGUỒN AC',{action:'power',width:2.15});
    const key = lever(b,-2.56,-2.91,'power',s=>s.on);
    const load = lamp(b,3.97,-1.60,null,s=>s.bright,'ĐÈN 6 V');
    line(b,source.red,key.left,'red',[[-5.08,-1.5],[-4.92,-3.48],[-3.38,-3.52]]);
    const capacitor = module(b,3.48,.65,'TỤ LỌC','filter',{action:'filter',read:s=>s.cap?s.capValue+' µF':'NGẮT'});
    const power = meter(b,-3.50,2.13,'ĐẦU RA RMS',{width:2.54});
    const A = [-2.37,.38,-.33], B = [1.36,.38,-.33];
    const P = [-.48,.38,-2.19], N = [-.48,.38,1.53];
    const emitting = mat(0x4f915c,.13,.39,{emissive:0x27a244,emissiveIntensity:.6});
    const diodeVisuals = [];
    const layers = [
      layer(b,()=>{
        line(b,key.right,load.red,'red',[[-.94,-3.08],[2.56,-2.94],[2.92,-1.69]]);
        line(b,load.black,source.black,'black',[[4.8,2.74],[-2.2,2.8],[-2.05,-.9]]);
      }),
      layer(b,()=>{
        const diode = module(b,-.25,-.95,'DIODE','diode');
        line(b,key.right,diode.left,'red',[[-1.83,-2.18],[-1.53,-1.31]]);
        line(b,diode.right,load.red);
        line(b,load.black,source.black,'black',[[4.84,2.91],[-2.23,2.88],[-2.20,-.5]]);
      }),
      layer(b,()=>{
        for (const [x,,z] of [A,B,P,N]) terminal(b,x,z,'steel',.25);
        const bridges = [[A,P],[B,P],[N,A],[N,B]];
        bridges.forEach(([from,to],index)=>{
          const x=(from[0]+to[0])/2,z=(from[2]+to[2])/2;
          const group=new T.Group();group.position.set(x,0,z);
          group.rotation.y=-Math.atan2(to[2]-from[2],to[0]-from[0]);
          const current=b.root;current.add(group);b.root=group;
          const span=Math.hypot(to[0]-from[0],to[2]-from[2]);
          axle(b,0,.38,0,.043,span,b.palette.steel);
          diodeVisuals.push(axle(b,0,.38,0,.14,.69,b.palette.black));
          axle(b,.23,.38,0,.144,.070,b.palette.steel);
          b.root=current;
          text(b,x,z+.30,.57,.21,'D'+(index+1),{y:.22});
        });
        line(b,key.right,A,'red',[[-2.12,-2.13],[-2.65,-.73]]);
        line(b,source.black,B,'black',[[-2.8,.91],[1.31,.87]]);
        line(b,P,load.red,'red',[[1.43,-2.24],[2.93,-1.78]]);
        line(b,load.black,N,'black',[[4.95,-.24],[4.82,1.65],[.55,1.77]]);
      })
    ];
    const cap = layer(b,()=>{
      line(b,load.red,capacitor.left);
      line(b,capacitor.right,load.black,'black');
    });
    line(b,power.red,load.red,'red',[[-2.2,3.31],[2.04,3.34],[2.12,-.07]]);
    line(b,power.black,load.black,'black',[[-1.55,2.61],[4.75,2.63],[4.88,.35]]);
    const modeLabel = text(b,.7,3.14,3.64,.35,'',{y:.2});
    register(b,s=>{
      source.screen.set(round(s.u)+' V');
      power.screen.set(round(s.rms)+' V');
      layers.forEach((g,i)=>{g.visible=i===s.mode;});
      cap.visible=s.cap;
      diodeVisuals.forEach((diode,i)=>{
        const conducts=s.conducting && (s.positive ? i===0 || i===3 : i===1 || i===2);
        diode.material=conducts?emitting:b.palette.black;
      });
      modeLabel.set(['XOAY CHIỀU','CHỈNH LƯU NỬA CHU KỲ','CHỈNH LƯU CẦU TOÀN PHẦN'][s.mode]);
    });
  }

  function photoBench(b) {
    plate(b, 0,-.35,9.7,5.2,b.palette.plastic,.37,.48);
    text(b,0,-2.49,8,.39,'THIẾT BỊ KHẢO SÁT DÒNG QUANG ĐIỆN',{y:.64});
    const diode = new T.MeshStandardMaterial({color:0x213248,emissive:0xff0000,emissiveIntensity:0});
    const led = axle(b,-3,1,-1.25,.32,.72,diode);
    mark(b, led, 'color');
    axle(b,-.22,1,-1.25,.38,4.93,b.palette.black);
    for (const x of [-2.48,1.84]) axle(b,x,1,-1.25,.405,.15,b.palette.steel);
    const detector = plate(b,2.8,-1.25,1.23,1.32,b.palette.case,.87,.85);
    text(b,2.8,-1.27,1.13,.29,'TẾ BÀO',{y:1.32,color:'#ecf5ff'});
    const iMeter = meter(b,-2.83,1.36,'DÒNG QUANG ĐIỆN');
    const volt = meter(b,2.83,1.36,'ĐIỆN ÁP');
    const switcher = lever(b,0,1.48,'reverse',s=>!s.reverse,'ĐẢO CỰC');
    const panelName = text(b,0,.36,2.5,.26,'',{y:.66});
    mark(b,detector,'volt');
    mark(b,plate(b,-3.31,-.05,1.4,.57,b.palette.case,.68,.20),'color');
    text(b,-3.31,-.05,1.27,.30,'MÀU LED',{y:.80,color:'#f3f7ff'});
    mark(b,plate(b,-1.75,-.05,1.37,.57,b.palette.case,.68,.20),'light');
    text(b,-1.75,-.05,1.30,.29,'ĐỘ SÁNG',{y:.80,color:'#f3f7ff'});
    mark(b,plate(b,3.4,-.07,1.38,.57,b.palette.case,.68,.20),'volt');
    text(b,3.4,-.07,1.28,.30,'ĐIỆN ÁP',{y:.80,color:'#f3f7ff'});
    line(b,iMeter.black,switcher.left,'black',[[-1.34,2.48],[-1.08,1.72,.72]]);
    line(b,switcher.right,volt.red,'red',[[1.11,1.62,.72],[1.29,2.38,.68]]);
    register(b,s=>{
      diode.emissive.setHex([0x161c22,0xff3b35,0x1ee65e,0x236dff][s.color]);
      diode.emissiveIntensity = s.color ? s.light / 38 : 0;
      iMeter.screen.set(round(s.i)+' µA');
      volt.screen.set(round(s.u,1)+' V');
      panelName.set(['LED TẮT','ĐỎ · 630 nm','LỤC · 525 nm','LAM · 470 nm'][s.color]+' · '+s.light+'%');
    });
  }

  function logicBench(b, initial) {
    const a = meter(b,-3.7,-1.58,'ĐẦU VÀO A',{action:'A',width:2.13});
    const inputB = initial.unary ? null : meter(b,-3.7,1.46,'ĐẦU VÀO B',{action:'B',width:2.13});
    const gate = meter(b,0,-.23,'CỔNG '+initial.gate,{width:2.45});
    const supply = meter(b,0,2.62,'NGUỒN DC',{width:2.24});
    const led = lamp(b,3.86,-.25,null,s=>s.out,'LED Y');
    const inA = terminal(b,-1.03,-.72,'red',.86);
    const inB = initial.unary ? null : terminal(b,-1.03,.11,'red',.86);
    const out = terminal(b,1.03,-.27,'red',.86);
    line(b,a.red,inA,'red',[[-5.05,-.92],[-2.0,-.91]]);
    if (inputB) line(b,inputB.red,inB,'red',[[-4.97,2.7],[-2.02,2.68],[-1.61,.63]]);
    line(b,out,led.red,'red',[[1.81,-.26],[2.58,.09]]);
    line(b,led.black,supply.black,'black',[[5.07,.72],[4.9,3.35],[1.2,3.42]]);
    line(b,supply.red,gate.red,'red',[[-1.16,3.5],[-1.34,1.35]]);
    line(b,gate.black,supply.black,'black',[[1.63,.97],[1.5,2.56]]);
    line(b,a.black,supply.black,'black',[[-2.48,2.5],[-2.38,3.63],[.38,3.66]]);
    if (inputB) line(b,inputB.black,supply.black,'black',[[-2.1,3.14],[.40,3.5]]);
    register(b,s=>{
      a.screen.set('A = '+s.a);
      inputB?.screen.set('B = '+s.b);
      gate.screen.set('Y = '+s.out);
      supply.screen.set('5 V');
    });
  }

  function conductionBench(b) {
    const source=meter(b,-3.55,-2.05,'NGUỒN DC',{action:'source'});
    const key=lever(b,0,-2.14,'power',s=>s.on);
    const bulb=lamp(b,3.52,-1.8,null,s=>Math.min(1,s.volt/6));
    const volt=meter(b,2.92,1.69,'VÔN KẾ');
    mark(b,plate(b,-2,1.13,3.05,1.55,b.palette.plastic), 'sample');
    text(b,-2,.56,2.6,.24,'MẪU KIỂM TRA');
    const left=terminal(b,-3.14,1.26),right=terminal(b,-.86,1.26,'black');
    const materials=[b.palette.steel,b.palette.blue,b.palette.beige,mat(0x88ccec,.1,.18,{transparent:true,opacity:.58})];
    const sample=mark(b,plate(b,-2,1.26,2.23,.35,materials[0],.68,.18),'sample');
    const name=text(b,-2,1.74,2.8,.25,'');
    line(b,source.red,key.left,'red',[[-4.76,-2.64],[-1.22,-2.99]]);
    line(b,key.right,bulb.red,'red',[[1.28,-1.18],[2.7,-1.07]]);
    line(b,bulb.black,right,'black',[[4.94,-.65],[4.06,.15],[.03,.17]]);
    line(b,left,source.black,'black',[[-4.53,1.44],[-4.55,-.64],[-2.67,-.62]]);
    line(b,bulb.red,volt.red,'red',[[2.15,-.50],[1.78,2.24]]);
    line(b,bulb.black,volt.black,'black',[[4.65,-.64],[4.69,2.52]]);
    register(b,s=>{
      source.screen.set(round(s.u,1)+' V');
      volt.screen.set(round(s.volt,1)+' V');
      sample.visible=s.sample!==4;
      if (sample.visible) sample.material=materials[s.sample];
      name.set(['KIM LOẠI','NHỰA','GỖ KHÔ','THỦY TINH','KHÔNG CÓ MẪU'][s.sample]);
    });
  }

  function wireBench(b) {
    const ohm=meter(b,3.71,1.19,'ÔM KẾ',{action:'range'});
    const x1=-4.35,x2=1.01;
    plate(b,-1.67,-.46,6.3,5,b.palette.beige,.30,.34);
    text(b,-1.71,-2.65,5.9,.34,'DÂY ĐIỆN TRỞ TRÊN THƯỚC 100 cm',{y:.50});
    const wires=[['CONSTANTAN 0,3 mm',.043],['CONSTANTAN 0,4 mm',.053],
      ['CONSTANTAN 0,5 mm',.065],['NICROM 0,3 mm',.043]].map(([title,r],i)=>{
      const z=-1.61+i*.99;
      mark(b,plate(b,-1.67,z,5.9,.78,b.palette.case,.47,.09),'sample'+(i+1));
      text(b,-1.68,z+.26,5.05,.23,title,{y:.535,color:'#eef6ff'});
      terminal(b,x1,z,'brass',.56);
      terminal(b,x2,z,'brass',.56);
      return {piece:axle(b,-1.67,.68,z,r,x2-x1,b.palette.copper),z};
    });
    const clip=mark(b,plate(b,x1,-1.61,.32,.39,b.palette.red,.78,.24),'length');
    const length=text(b,-1.7,2.38,3.0,.31,'',{y:.51});
    let connectors=[],previous='';
    register(b,s=>{
      ohm.screen.set(s.reading);
      length.set(s.length+' cm');
      const key=s.wire+'|'+s.length;
      if (key===previous) return;
      previous=key;
      for (const cable of connectors) { b.root.remove(cable); cable.geometry.dispose(); }
      const z=wires[s.wire-1].z;
      wires.forEach((w,i)=>{w.piece.material=i===s.wire-1?b.palette.brass:b.palette.copper;});
      clip.position.x=x1+(x2-x1)*s.length/100;
      clip.position.z=z;
      connectors=[
        line(b,ohm.black,[x1,.71,z],'black',[[4.9,3.27],[-4.94,3.26],[-4.91,z+.34]]),
        line(b,ohm.red,[clip.position.x,.90,z],'red',[[2.24,2.3],[1.79,z+.49],[clip.position.x,z+.55]])
      ];
    });
  }

  function inductionBench(b) {
    const meterI=meter(b,3.46,1.37,'ĐIỆN KẾ',{action:'auto'});
    const coil=module(b,1.50,-.64,'CUỘN DÂY','coil',{width:3.42,read:s=>s.turns+' vòng'});
    plate(b,-2.86,-.64,4.55,1.06,b.palette.case,.28,.22);
    const magnet = new T.Group();
    b.root.add(magnet);
    mark(b,box(magnet,.90,.54,.60,b.palette.blue,-.45,0,0),'position');
    mark(b,box(magnet,.90,.54,.60,b.palette.red,.45,0,0),'position');
    const old=b.root;b.root=magnet;
    text(b,-.45,0,.48,.28,'S',{y:.29,color:'#fff'});
    text(b,.45,0,.48,.28,'N',{y:.29,color:'#fff'});
    b.root=old;
    mark(b,plate(b,-3.45,1.78,2.1,.81,b.palette.plastic),'pole');
    text(b,-3.45,1.79,1.88,.30,'ĐẢO CỰC',{y:.63});
    line(b,coil.left,meterI.red,'red',[[.11,.11],[1.15,1.01],[1.9,2.12]]);
    line(b,coil.right,meterI.black,'black',[[4.25,-.64],[4.89,.61],[4.93,2.20]]);
    const direction=text(b,0,2.55,2.3,.39,'',{y:.18});
    register(b,s=>{
      magnet.position.set(-4.03 + s.position *.036,.81,-.64);
      magnet.rotation.y=s.pole ? 0 : Math.PI;
      meterI.screen.set(round(s.current,3)+' mA');
      direction.set(round(s.emf,2)+' mV');
    });
  }

  function range(id, doc = document, activated = null) {
    const input = () => doc.getElementById(id);
    const set = v => {
      const field = input(), step = Number(field.step) || 1;
      const min = Number(field.min), max = Number(field.max);
      field.value = Math.min(max, Math.max(min, min + Math.round((v-min)/step)*step));
      field.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));
    };
    return {
      activate:activated,
      value:()=>Number(input().value),
      drag:(value,pixels)=>set(value+pixels*(Number(input().max)-Number(input().min))/230),
      wheel:direction=>set(Number(input().value)+direction*(Number(input().step)||1))
    };
  }

  function inputChoice(id, value) {
    const input = $(id);
    input.value = value;
    input.dispatchEvent(new Event('change',{bubbles:true}));
  }

  function toggleInput(id, event = 'change') {
    const input = $(id);
    if (input.disabled) return;
    input.checked = !input.checked;
    input.dispatchEvent(new Event(event,{bubbles:true}));
  }

  const diodeContext = zener => {
    const name=zener?'zener':'diode', prefix=zener?'z':'d';
    return {
      id:name, original:$(name+'-fallback'), build:b=>diodeBench(b,zener),
      read:zener?zenerCalc:diodeCalc,
      actions:{
        power:{activate:()=>toggleInput(prefix+'-sw')},
        source:range(name+'-slider'),
        pot:range(prefix+'-pot'),
        polarity:{activate:()=>inputChoice(name+'-pol', -Number($(name+'-pol').value))}
      }
    };
  };

  const topLevel = [
    ['diode-app',()=>diodeContext(false)],
    ['zener-app',()=>diodeContext(true)],
    ['rlc-app',()=>({
      id:'rlc', original:$('rlc-scene'), build:b=>seriesBench(b,'rlc'),
      read:()=>{
        const p=rlcCalc(),target=$('rlc-target').value;
        return {...p,on:rlcOn,ma:p.i*1000,volt:p['u'+target],target};
      },
      actions:{
        power:{activate:rlcToggle},source:range('rlc-u'),
        r:range('rlc-r',document,()=>inputChoice('rlc-target','r')),
        l:range('rlc-l',document,()=>inputChoice('rlc-target','l')),
        c:range('rlc-c',document,()=>inputChoice('rlc-target','c'))
      }
    })],
    ['rectPage',()=>({
      id:'rectifierLab', original:$('rectSvg'), build:rectifierBench, read:window.readRectifierCircuit,
      actions:{
        power:{activate:()=>toggleInput('rectPower','input')},
        filter:{activate:()=>toggleInput('rectCapOn','input')}
      }
    })],
    ['peDialog',()=>({
      id:'photoelectric', original:$('peDialog').querySelector('.pe-device > svg'), build:photoBench,
      read:()=>{
        const color=Number($('peColor').value),light=Number($('peLight').value),reverse=$('peRev').checked;
        const u=Number($('peVolt').value)*(reverse?-1:1);
        return {color,light,u,reverse,i:peCalc(u,color,light)};
      },
      actions:{
        color:{activate:()=>inputChoice('peColor',(Number($('peColor').value)+1)%4)},
        light:range('peLight'),volt:range('peVolt'),reverse:{activate:()=>toggleInput('peRev')}
      }
    })],
    ['logicPage',()=>({
      id:'logic-'+logicN, original:$('logicSvg'), build:logicBench,
      read:()=>({gate:logicN,unary:logicUnary(logicN),a:logicA,b:logicB,out:logicY(logicN,logicA,logicB)}),
      actions:{A:{activate:()=>logicToggle('A')},B:{activate:()=>logicToggle('B')}}
    })]
  ];

  const embeddedBuilders = {
    ohm:b=>seriesBench(b,'ohm'), series:b=>seriesBench(b,'series'),
    parallel:b=>seriesBench(b,'parallel'), conductTest:conductionBench,
    wireResistance:wireBench, inductionLab:inductionBench
  };

  function embeddedContext() {
    const frame=$('khtn-frame').contentWindow;
    const current=frame?.readKhtnCircuit?.();
    if (!current || !embeddedBuilders[current.id]) return null;
    const doc=frame.document, id=current.id, action=key=>()=>frame.setKhtnCircuitControl(key);
    return {
      id, original:doc.getElementById('drawing'), build:embeddedBuilders[id],
      read:()=>frame.readKhtnCircuit().state,
      actions:{
        power:{activate:action('power')}, source:range('s_u',doc),
        r:range('s_r',doc), r1:range('s_r1',doc,action('r1')), r2:range('s_r2',doc,action('r2')),
        total:{activate:action('total')}, sample:{activate:action('sample')},
        sample1:{activate:action('sample1')}, sample2:{activate:action('sample2')},
        sample3:{activate:action('sample3')}, sample4:{activate:action('sample4')},
        range:{activate:action('range')}, length:range('s_length',doc),
        position:range('s_pos',doc,action('position')),
        pole:{activate:action('pole')}, auto:{activate:action('auto')}
      }
    };
  }

  const views = new WeakMap();
  let viewer = null, active = null, bench = null, renderer = null, unavailable = false;
  let lastFrame = '', drag = null;
  const pointer = new T.Vector2(), ray = new T.Raycaster();

  function addView(original) {
    const doc=original.ownerDocument;
    addStyle(doc);
    const bar=doc.createElement('div'), stage=doc.createElement('div');
    bar.className='circuit-view-options no-print';
    stage.className='circuit-stage';
    stage.setAttribute('aria-label','Mô hình thiết bị mạch điện 3D');
    stage.hidden=true;
    const zoom=createZoom(doc,()=>{lastFrame='';});
    const record={original,bar,stage,zoom,requested3D:true};
    const buttons=['Thiết bị 3D','Sơ đồ mạch'].map((name,index)=>{
      const button=doc.createElement('button');
      button.type='button';
      button.textContent=name;
      button.onclick=()=>{
        record.requested3D=index===0;
        syncView(record);
      };
      bar.append(button);
      return button;
    });
    record.buttons=buttons;
    bar.append(zoom.group);
    original.before(bar,stage);
    views.set(original,record);
    return record;
  }

  function syncView(view) {
    const is3D=view.requested3D && !unavailable;
    view.bar.hidden=unavailable;
    view.stage.hidden=!is3D;
    view.zoom.group.hidden=!is3D;
    view.original.classList.toggle('circuit-diagram-hidden',is3D);
    view.buttons.forEach((button,index)=>button.setAttribute('aria-pressed',String(is3D===(index===0))));
  }

  function hit(event) {
    if (!bench || !viewer) return null;
    const rect=viewer.stage.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(pointer,renderer.cam);
    const match=ray.intersectObjects(bench.hits).find(({object})=>object.visible);
    return active.actions[match?.object.userData.circuitAction];
  }

  function attachRenderer(stage) {
    if (!renderer) {
      renderer=setup(stage);
      const canvas=renderer.r.domElement;
      renderer.scene.background=new T.Color(0xe4edf5);
      renderer.r.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
      for (const light of renderer.scene.children) {
        if (light.isDirectionalLight && light.castShadow) light.shadow.mapSize.set(1024,1024);
      }
      renderer.cam.fov=37;
      connectZoom(canvas,()=>viewer?.zoom,event=>Boolean(hit(event)?.wheel),()=>{drag=null;});
      canvas.addEventListener('pointerdown',ev=>{
        const action=hit(ev);
        if (!action || ev.button!==0) return;
        const touch=ev.pointerType==='touch';
        if (!touch) action.activate?.();
        if (!touch && !action.drag) return;
        ev.preventDefault();
        drag={action,id:ev.pointerId,value:action.value?.(),x:ev.clientX,y:ev.clientY,pending:touch,moved:false};
        canvas.setPointerCapture(ev.pointerId);
      });
      canvas.addEventListener('pointermove',ev=>{
        if (drag?.id===ev.pointerId) {
          const dx=ev.clientX-drag.x,dy=drag.y-ev.clientY;
          if (!drag.moved && Math.hypot(dx,dy)>5) {
            drag.moved=true;
            if (drag.pending && drag.action.drag) drag.action.activate?.();
            drag.pending=false;
          }
          if (drag.action.drag && drag.moved) drag.action.drag(drag.value,dx+dy);
        }
        canvas.style.cursor=drag?'grabbing':hit(ev)?'pointer':'default';
      });
      canvas.addEventListener('pointerup',event=>{
        if (drag?.id!==event.pointerId) return;
        if (drag.pending) drag.action.activate?.();
        drag=null;
      });
      for (const event of ['pointercancel','lostpointercapture']) {
        canvas.addEventListener(event,()=>{ drag=null; });
      }
      canvas.addEventListener('wheel',ev=>{
        const action=hit(ev);
        if (!action?.wheel) return;
        ev.preventDefault();
        action.wheel(ev.deltaY<0?1:-1);
      },{passive:false});
      canvas.addEventListener('webglcontextlost',fallback);
    } else {
      stage.append(renderer.r.domElement);
    }
  }

  function releaseBench() {
    if (!bench) return;
    renderer.scene.remove(bench.group);
    const materials=new Set(Object.values(bench.palette));
    bench.group.traverse(node=>{
      if (!node.isMesh) return;
      node.geometry.dispose();
      materials.add(node.material);
    });
    for (const material of materials) {
      material.map?.dispose();
      material.dispose();
    }
    bench=null;
    drag=null;
  }

  function deactivate() {
    if (!viewer) return;
    viewer.bar.hidden=true;
    viewer.stage.hidden=true;
    viewer.original.classList.remove('circuit-diagram-hidden');
    renderer?.r.domElement.remove();
    releaseBench();
    viewer=null;
    active=null;
  }

  function fallback() {
    unavailable=true;
    deactivate();
  }

  let currentResize='';
  function display(state) {
    const width=viewer.stage.clientWidth,height=viewer.stage.clientHeight;
    if (!width || !height) return;
    const size=width+'x'+height;
    if (size!==currentResize) {
      currentResize=size;
      renderer.r.setSize(width,height,false);
      const aspect=width/height;
      const distance=Math.max(1,1.47/aspect);
      renderer.cam.aspect=aspect;
      renderer.cam.position.set(0,9.6*distance,12.6*distance);
      renderer.cam.lookAt(0,.44,0);
      renderer.cam.updateProjectionMatrix();
    }
    const signature=size+JSON.stringify(state);
    if (signature===lastFrame) return;
    lastFrame=signature;
    viewer.zoom.apply(renderer.cam,width,height);
    for (const update of bench.updates) update(state);
    renderer.r.render(renderer.scene,renderer.cam);
  }

  function tick() {
    for (const model of window.readLegacyCircuit3D()) addLegacyZoom(model);
    if ($('khtn-screen').style.display==='block') {
      const generator=$('khtn-frame').contentWindow?.readGeneratorCircuit3D?.();
      if (generator) addLegacyZoom(generator);
    }
    if (unavailable) { requestAnimationFrame(tick); return; }
    try {
      const root=topLevel.find(([id])=>$(id).getClientRects().length);
      const context=root?root[1]():$('khtn-screen').style.display==='block'?embeddedContext():null;
      if (!context) {
        deactivate();
      } else {
        if (active?.id!==context.id || active.original!==context.original) {
          deactivate();
          active=context;
          viewer=views.get(context.original)||addView(context.original);
          syncView(viewer);
          lastFrame='';
          currentResize='';
        }
        if (viewer.requested3D) {
          const state=active.read();
          if (state) {
            if (!bench) {
              attachRenderer(viewer.stage);
              bench=makeWorkbench();
              active.build(bench,state);
              renderer.scene.add(bench.group);
            }
            display(state);
          }
        }
      }
    } catch (error) {
      console.warn('Không thể hiển thị thiết bị mạch điện 3D',error);
      fallback();
    }
    requestAnimationFrame(tick);
  }

  addStyle(document);
  requestAnimationFrame(tick);
})();
