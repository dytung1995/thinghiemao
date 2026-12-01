(() => {
  const tools = window.labCircuitGeometry;
  if (!tools) return;
  const {T, setup, mat, box, cyl, label} = tools;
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
    .circuit-warning { margin:4px 0 8px; color:#91411a; font:600 13px/1.45 system-ui,sans-serif; }
    .circuit-view-options[hidden], .circuit-warning[hidden], .circuit-stage[hidden],
    .circuit-diagram-hidden { display:none !important; }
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

  function cableEnd(x, y, z, direction = null, floor = .32) {
    return {point:new T.Vector3(x,y,z),direction,floor};
  }

  function terminal(b, x, z, polarity = 'red', y = .52, direction = null) {
    cyl(b.root, .13, .07, b.palette.steel, x, y, z);
    cyl(b.root, .09, .16, b.palette[polarity], x, y + .09, z);
    return cableEnd(x,y+.16,z,direction);
  }

  function mark(b, item, action) {
    if (action) {
      item.userData.circuitAction = action;
      b.hits.push(item);
    }
    return item;
  }

  function socketExit(end) {
    const {point,direction,floor}=end;
    if (!direction) return [point];
    const [dx,dz]=direction;
    // Leave the socket above the faceplate before dropping toward the board.
    return [point,
      new T.Vector3(point.x+dx*.12,point.y+.05,point.z+dz*.12),
      new T.Vector3(point.x+dx*.41,point.y+.025,point.z+dz*.41),
      new T.Vector3(point.x+dx*.51,floor,point.z+dz*.51)];
  }

  function roundedCable(points) {
    const route = points.filter((point,index)=>index===0 || point.distanceTo(points[index-1])>.012);
    const curve = new T.CurvePath();
    let from = route[0];
    for (let i=1;i<route.length-1;i++) {
      const corner=route[i], before=route[i-1], after=route[i+1];
      // Trim the bend on the original segments. A spline can dip under the
      // board or cut a device corner when the route changes height sharply.
      const radius=Math.min(.23,corner.distanceTo(before)*.38,corner.distanceTo(after)*.38);
      const entry=corner.clone().lerp(before,radius/corner.distanceTo(before));
      const exit=corner.clone().lerp(after,radius/corner.distanceTo(after));
      curve.add(new T.LineCurve3(from,entry));
      curve.add(new T.QuadraticBezierCurve3(entry,corner,exit));
      from=exit;
    }
    curve.add(new T.LineCurve3(from,route.at(-1)));
    return curve;
  }

  function line(b, start, end, color = 'red', via = []) {
    const points=[...socketExit(start),...via.map(([x,z,y=.28])=>new T.Vector3(x,y,z)),
      ...socketExit(end).reverse()];
    const path=roundedCable(points);
    const segments=Math.max(28,Math.ceil(path.getLength()*22));
    const cable=new T.Mesh(new T.TubeGeometry(path,segments,.054,8,false),b.palette[color]);
    cable.castShadow=true;
    cable.receiveShadow=true;
    b.root.add(cable);
    return cable;
  }

  function register(b, update) {
    b.updates.push(update);
  }

  function meter(b, x, z, name, options = {}) {
    const {action, width = 2.45, color = '#a8ffcd', positiveRight = false} = options;
    const offset = width * .34 * (positiveRight ? -1 : 1);
    mark(b, plate(b, x, z, width, 1.72, b.palette.case, .46, .65), action);
    plate(b, x, z, width - .18, 1.57, b.palette.plastic, .82, .08);
    const title = text(b, x, z - .51, width - .31, .3, name, {y:.87});
    const screen = text(b, x, z-.015, width - .28, .58, '—', {color, background:'#071519', y:.875});
    return {
      title, screen,
      red: terminal(b, x - offset, z + .64, 'red', .87, [0,1]),
      black: terminal(b, x + offset, z + .64, 'black', .87, [0,1])
    };
  }

  function lever(b, x, z, action, isClosed, name = 'KHÓA K') {
    mark(b, plate(b, x, z, 1.83, 1.22, b.palette.plastic), action);
    text(b, x, z + .43, 1.55, .24, name);
    const left = terminal(b, x - .63, z, 'brass', .52, [-1,0]);
    const right = terminal(b, x + .63, z, 'brass', .52, [1,0]);
    const pivot = new T.Group();
    pivot.position.copy(left.point);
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
    const {action, width = 2.38, depth = 1.15, read, reversed} = options;
    mark(b, plate(b, x, z, width, depth, b.palette.plastic, .28, .26), action);
    text(b,x,z+(read?-depth/2+.145:.41),width-.15,.27,name,{y:.43});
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
    return {left:terminal(b,x-reach,z,'red',.52,[-1,0]),right:terminal(b,x+reach,z,'black',.52,[1,0])};
  }

  function dial(b, x, z, title, action, value, display) {
    mark(b, plate(b, x, z, 2.56, 1.9, b.palette.case, .40, .54), action);
    text(b, x, z - .68, 2.32, .27, title, {y:.69,color:'#edf5ff'});
    const knobX=x-.28;
    cyl(b.root,.55,.12,b.palette.steel,knobX,.75,z);
    const pointer = new T.Group();
    pointer.position.set(knobX,.91,z);
    b.root.add(pointer);
    mark(b, cyl(pointer, .42, .32, b.palette.black, 0, 0, 0), action);
    box(pointer, .07, .022, .27, b.palette.plastic, 0, .17, -.17);
    const screen = text(b,x+.68,z+.25,.97,.36,'—',{y:.7,color:'#d9f9ff',background:'#0c1c2b'});
    register(b, state => {
      pointer.rotation.y = 2.36 - value(state) * 4.72;
      screen.set(display(state));
    });
    return {
      plus:terminal(b,x+.98,z+.67,'red',.68,[.6,.8]),
      minus:terminal(b,x-.98,z+.67,'black',.68,[-.6,.8]),
      wiper:terminal(b,x,z+.88,'red',.68,[0,1])
    };
  }

  function lamp(b, x, z, action, brightness, title = 'ĐÈN') {
    mark(b, plate(b, x, z, 1.65, 1.54, b.palette.case), action);
    text(b, x, z - .57, 1.35, .28, title, {y:.60,color:'#eef5fe'});
    cyl(b.root, .23, .28, b.palette.steel, x, .68, z);
    const unlit = new T.Color(0x94a4b1);
    const dimRed = new T.Color(0xa60915);
    const brightRed = new T.Color(0xff202d);
    const material = mat(unlit, 0, .66, {emissive:0xdc0b19,emissiveIntensity:0,toneMapped:false});
    const bulb = new T.Mesh(new T.SphereGeometry(.28, 24, 16), material);
    bulb.position.set(x, 1.05, z);
    bulb.scale.y = 1.22;
    bulb.castShadow = true;
    b.root.add(bulb);
    mark(b, bulb, action);
    register(b, state => {
      const level = T.MathUtils.clamp(brightness(state),0,1);
      const lit = level > .01;
      if (lit) material.color.copy(dimRed).lerp(brightRed,Math.sqrt(level));
      else material.color.copy(unlit);
      material.emissiveIntensity = lit ? .25 + .75 * level : 0;
    });
    return {red:terminal(b,x-.56,z+.45,'red',.57,[0,1]),black:terminal(b,x+.56,z+.45,'black',.57,[0,1])};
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
      const left=positive.point, right=negative.point;
      line(b,volt.red,positive,'red',[
        [-1.56,3.58],[-1.58,1.48],[left.x-.55,1.46],[left.x-.57,left.z+.36]
      ]);
      line(b,volt.black,negative,'black',[
        [1.56,3.60],[1.62,1.49],[right.x+.56,1.44],[right.x+.61,right.z+.35]
      ]);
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
    line(b,source.red,key.left,'red',[[-4.55,-1.19],[-1.88,-1.30],[-1.78,-2.45]]);
    line(b,key.right,amp.red,'red',[[.86,-2.45],[1.62,-1.46],[2.64,-1.30]]);
    line(b,amp.black,diode.left,'red',[[4.92,-1.21],[4.90,-.91],[-5.02,-.92],[-5.04,.12]]);
    line(b,diode.right,limit.left);
    line(b,limit.right,pot.wiper,'red',[[1.00,1.39],[1.73,2.18],[3.50,2.22]]);
    line(b,source.red,pot.plus,'red',[[-5.14,-1.15],[-5.25,-3.53],[5.17,-3.53],[5.19,1.78]]);
    line(b,source.black,pot.minus,'black',[[-2.62,-1.08],[1.23,-1.09],[1.59,1.77],[2.14,1.80]]);
    line(b,diode.left,volt.red,'red',[[-5.14,.31],[-5.11,3.55],[-3.41,3.74]]);
    line(b,diode.right,volt.black,'black',[[-2.05,1.07],[-1.14,1.47],[-1.09,3.64],[-1.66,3.74]]);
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
    line(b,source.red,key.left,'red',[[-4.40,-1.15],[-1.38,-1.16],[-1.33,-2.46]]);
    line(b,key.right,am.red,'red',[[1.31,-2.46],[1.62,-1.50],[2.63,-1.23]]);
    const modules = isRLC ?
      [['r',-3.55,.22,'ĐIỆN TRỞ R','resistor','Ω'],['l',0,.22,'CUỘN CẢM L','coil','mH'],['c',3.55,.22,'TỤ ĐIỆN C','capacitor','µF']] :
      single ? [['r',0,.25,'ĐIỆN TRỞ R','resistor','Ω']] :
      parallel ? [['r1',0,-.13,'ĐIỆN TRỞ R₁','resistor','Ω'],['r2',0,1.05,'ĐIỆN TRỞ R₂','resistor','Ω']] :
      [['r1',-2.10,.25,'ĐIỆN TRỞ R₁','resistor','Ω'],['r2',2.10,.25,'ĐIỆN TRỞ R₂','resistor','Ω']];
    const parts = modules.map(([key,x,z,title,type,unit]) =>
      [key,module(b,x,z,title,type,{action:key,read:s=>s[key]+' '+unit})]);
    const first = parts[0][1], last = parts.at(-1)[1];
    const left=first.left.point;
    const right=last.right.point;
    line(b,am.black,first.left,'red',[[4.95,-1.20],[4.91,-.84],[left.x-.63,-.84],[left.x-.60,left.z]]);
    line(b,last.right,source.black,'black',[[right.x+.62,right.z+.34],[5.13,1.98],[5.12,3.55],
      [-5.19,3.53],[-5.18,-.97],[-2.72,-.96]]);
    if (parallel) {
      line(b,first.left,last.left,'red',[[-1.60,.28],[-1.62,.71]]);
      line(b,first.right,last.right,'black',[[1.59,.28],[1.60,.71]]);
    } else {
      for (let i=1;i<parts.length;i++) line(b,parts[i-1][1].right,parts[i][1].left);
    }
    const endpoints = Object.fromEntries(parts.map(([k,p])=>[k,[p.left,p.right]]));
    endpoints.total = [first.left,last.right];
    voltageLeads(b,volt,endpoints);
    register(b, s => {
      source.screen.set(round(s.u,1)+' V');
      am.screen.set(round(s.ma,1)+' mA');
      volt.title.set('VÔN KẾ'+(s.target==='total'?'':' · '+s.target.toUpperCase()));
      volt.screen.set(round(s.volt)+' V');
    });
  }

  function capacitorBench(b, {mode}) {
    const source = meter(b,-3.65,-2.38,'NGUỒN DC',{positiveRight:true});
    source.screen.set('6,00 V');
    const volt = meter(b,-3.45,1.86,'VÔN KẾ · U BỘ TỤ',{width:2.7});
    const resistor = module(b,3.39,-2.25,'ĐIỆN TRỞ R','resistor',{depth:1.44,read:s=>s.resistance});
    const capacitor = (x,z,index) => {
      const subscript = index===1 ? '₁' : '₂';
      return module(b,x,z,'TỤ ĐIỆN C'+subscript,'filter',{
        width:2.66,depth:1.44,read:s=>s['capacity'+index]+' · '+s['voltage'+index]
      });
    };
    const first = mode==='series' ? capacitor(.09,.11,1) : capacitor(3.14,-.06,1);
    const second = mode==='single' ? null : capacitor(3.14,mode==='series'?.11:1.52,2);
    const last = second || first;

    plate(b,-.21,-2.36,1.93,2.12,b.palette.plastic,.31,.32);
    text(b,-.2,-3.22,1.72,.25,'CÔNG TẮC',{y:.485});
    text(b,-.57,-2.92,.79,.24,'NẠP',{y:.485,color:'#a62e43'});
    text(b,-.57,-1.81,.79,.24,'XẢ',{y:.485});
    const charge = terminal(b,-.65,-2.62,'red',.52,[-1,0]);
    const discharge = terminal(b,-.65,-1.55,'black',.52,[0,1]);
    const common = terminal(b,.57,-2.09,'brass',.52,[1,0]);
    const arm = new T.Group();
    arm.position.copy(common.point);
    b.root.add(arm);
    const length = charge.point.distanceTo(common.point);
    const throwAngle = end=>Math.atan2(end.point.z-common.point.z,common.point.x-end.point.x);
    box(arm,length,.07,.125,b.palette.brass,-length/2,0,0);
    box(arm,.29,.21,.27,b.palette.black,-.75,.12,0);
    register(b,s=>{
      const contact=s.stage==='charge'?charge:s.stage==='discharge'?discharge:null;
      arm.rotation.set(0,contact?throwAngle(contact):0,contact?0:-.31);
      volt.screen.set(s.total);
    });

    const input = terminal(b,mode==='series'?-1.54:1.40,.08,'red',.23);
    const ground = terminal(b,4.97,2.86,'black',.23);
    line(b,source.red,charge,'red',[[-2.48,-1.12],[-2.22,-2.61],[-1.43,-2.66]]);
    line(b,common,resistor.left,'red',[[1.35,-2.09],[1.61,-2.25]]);
    // The series feed passes above the return lead where the two routes cross.
    const feed = mode==='series' ?
      [[-.44,-1.10,.52],[-.96,-1.10,.52],[-1.54,-1.10],[-1.54,-.82,.52],[-1.54,-.38,.52]] :
      [[input.point.x,-1.10]];
    line(b,resistor.right,input,'red',[[5.00,-2.19],[5.01,-1.10],...feed]);
    line(b,input,first.left);
    const returnLead = mode==='parallel' ? terminal(b,4.97,1.52,'black',.23) : ground;
    line(b,last.right,returnLead,'black',[[4.97,last.right.point.z]]);
    if (mode==='parallel') {
      line(b,input,second.left,'red',[[1.39,1.52]]);
      line(b,first.right,returnLead,'black',[[4.97,first.right.point.z]]);
      line(b,returnLead,ground,'black');
    } else if (mode==='series') {
      line(b,first.right,second.left);
    }
    const negative = terminal(b,-5.02,.26,'black',.23);
    line(b,source.black,negative,'black',[[-4.52,-1.07],[-5.03,-1.07]]);
    line(b,discharge,negative,'black',[[-.65,-.59],[-4.67,-.60],[-5.02,-.37]]);
    const returnCorner = terminal(b,-2.54,3.45,'black',.23);
    line(b,negative,returnCorner,'black',[[-5.18,3.45]]);
    line(b,returnCorner,ground,'black',[[4.98,3.45]]);
    line(b,volt.red,input,'red',[[-4.36,3.06],[-1.84,3.03],[-1.62,.56],[input.point.x,.56]]);
    line(b,volt.black,returnCorner,'black');
    text(b,1.54,2.65,3.35,.43,
      {single:'MỘT TỤ',parallel:'HAI TỤ SONG SONG',series:'HAI TỤ NỐI TIẾP'}[mode],{y:.17});
  }

  function rectifierBench(b) {
    const source = meter(b,-4,-1.58,'NGUỒN AC',{action:'power',width:2.15});
    const key = lever(b,-2.56,-2.91,'power',s=>s.on);
    const load = lamp(b,3.97,-1.60,null,s=>s.bright,'ĐÈN 6 V');
    line(b,source.red,key.left,'red',[[-5.39,-.31],[-5.39,-3.56],[-3.86,-3.56],[-3.91,-2.91]]);
    const capacitor = module(b,3.48,.65,'TỤ LỌC','filter',{action:'filter',read:s=>s.cap?s.capValue+' µF':'NGẮT'});
    const power = meter(b,-3.50,2.13,'ĐẦU RA RMS',{width:2.54});
    const emitting = mat(0x4f915c,.13,.39,{emissive:0x27a244,emissiveIntensity:.6});
    const diodeVisuals = [];
    const layers = [
      layer(b,()=>{
        line(b,key.right,load.red,'red',[[-.94,-3.09],[2.81,-3.08],[2.80,-.54]]);
        line(b,load.black,source.black,'black',[[5.04,-.51],[5.08,2.74],[-2.22,2.77],[-2.12,-.32]]);
      }),
      layer(b,()=>{
        const diode = module(b,-.25,-.95,'DIODE','diode');
        line(b,key.right,diode.left,'red',[[-1.37,-2.08],[-1.54,-1.63]]);
        line(b,diode.right,load.red,'red',[[2.73,-.95],[2.82,-.56]]);
        line(b,load.black,source.black,'black',[[5.06,-.48],[5.11,2.89],[-2.22,2.89],[-2.14,-.33]]);
      }),
      layer(b,()=>{
        const [A,B,P,N]=[[-2.37,-.33],[1.36,-.33],[-.48,-2.19],[-.48,1.53]]
          .map(([x,z])=>terminal(b,x,z,'steel',.25));
        const bridges = [[A,P],[B,P],[N,A],[N,B]];
        bridges.forEach(([start,end],index)=>{
          const from=start.point,to=end.point;
          const x=(from.x+to.x)/2,z=(from.z+to.z)/2;
          const group=new T.Group();group.position.set(x,from.y,z);
          group.rotation.y=-Math.atan2(to.z-from.z,to.x-from.x);
          const current=b.root;current.add(group);b.root=group;
          axle(b,0,0,0,.043,from.distanceTo(to),b.palette.steel);
          diodeVisuals.push(axle(b,0,0,0,.14,.69,b.palette.black));
          axle(b,.23,0,0,.144,.070,b.palette.steel);
          b.root=current;
          text(b,x,z+.30,.57,.21,'D'+(index+1),{y:.22});
        });
        line(b,key.right,A,'red',[[-1.38,-2.06],[-2.12,-1.72],[-2.59,-.77]]);
        line(b,source.black,B,'black',[[-2.8,.91],[1.31,.87]]);
        line(b,P,load.red,'red',[[1.43,-2.27],[2.83,-2.25],[2.84,-.56]]);
        line(b,load.black,N,'black',[[5.06,-.52],[5.08,1.67],[.55,1.77]]);
      })
    ];
    const cap = layer(b,()=>{
      line(b,load.red,capacitor.left,'red',[[2.53,-.53],[1.87,-.05]]);
      line(b,capacitor.right,load.black,'black',[[5.17,.64],[5.16,-.55]]);
    });
    line(b,power.red,load.red,'red',[[-2.2,3.31],[2.04,3.34],[2.12,-.07]]);
    line(b,power.black,load.black,'black',[[-1.62,3.06],[5.32,3.04],[5.32,-.65],[4.84,-.65]]);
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

  function logicBench(b, initial) {
    const a = meter(b,-3.7,-1.58,'ĐẦU VÀO A',{action:'A',width:2.13});
    const inputB = initial.unary ? null : meter(b,-3.7,1.46,'ĐẦU VÀO B',{action:'B',width:2.13});
    const gate = meter(b,0,-.23,'CỔNG '+initial.gate,{width:2.45});
    const supply = meter(b,0,2.62,'NGUỒN DC',{width:2.24});
    const led = lamp(b,3.86,-.25,null,s=>s.out,'LED Y');
    const inA = terminal(b,-1.03,-.72,'red',.86,[-1,0]);
    const inB = initial.unary ? null : terminal(b,-1.03,.11,'red',.86,[-1,0]);
    const out = terminal(b,1.03,-.27,'red',.86,[1,0]);
    line(b,a.red,inA,'red',[[-3.39,-.45],[-1.70,-.44]]);
    if (inputB) line(b,inputB.red,inB,'red',[[-5.23,2.63],[-5.21,.32],[-1.78,.32]]);
    line(b,out,led.red,'red',[[2.75,-.28],[2.78,.72]]);
    line(b,led.black,supply.black,'black',[[5.07,.72],[4.9,3.35],[1.2,3.42]]);
    line(b,supply.red,gate.red,'red',[[-1.16,3.5],[-1.34,1.35]]);
    line(b,gate.black,supply.black,'black',[[1.61,.91],[1.58,3.61],[1.22,3.69]]);
    line(b,a.black,supply.black,'black',[[-2.28,-.45],[-2.24,3.61],[.37,3.64]]);
    if (inputB) line(b,inputB.black,supply.black,'black',[[-2.08,2.66],[-2.05,3.76],[.39,3.76]]);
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
    const left=terminal(b,-3.14,1.26,'red',.52,[-1,0]),right=terminal(b,-.86,1.26,'black',.52,[1,0]);
    const materials=[b.palette.steel,b.palette.blue,b.palette.beige,mat(0x88ccec,.1,.18,{transparent:true,opacity:.58})];
    const sample=mark(b,plate(b,-2,1.26,2.23,.35,materials[0],.68,.18),'sample');
    const name=text(b,-2,1.74,2.8,.25,'');
    line(b,source.red,key.left,'red',[[-4.34,-.83],[-1.33,-.84],[-1.35,-2.15]]);
    line(b,key.right,bulb.red,'red',[[1.28,-1.18],[2.7,-1.07]]);
    line(b,bulb.black,right,'black',[[4.94,-.71],[4.06,.08],[-.10,.20],[-.12,1.23]]);
    line(b,left,source.black,'black',[[-4.53,1.44],[-4.55,-.64],[-2.67,-.62]]);
    line(b,bulb.red,volt.red,'red',[[1.45,-.55],[1.42,2.74],[1.79,2.84]]);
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
        line(b,ohm.black,cableEnd(x1,.72,z,[-1,0]),'black',[[4.94,3.30],[-5.18,3.31],[-5.18,z]]),
        line(b,ohm.red,cableEnd(clip.position.x,.90,z,[0,1],.65),'red',[[2.30,2.37],[1.68,z+.62,.65],[clip.position.x,z+.58,.65]])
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
    line(b,coil.left,meterI.red,'red',[[-.43,.37],[1.45,.43],[1.89,2.47]]);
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
    ['capacitor-lab',()=>{
      const current=window.readCapacitorCircuit();
      return {
        id:'capacitor-'+current.mode, original:$('capacitor-lab').querySelector('.cap-circuit'),
        build:capacitorBench,read:window.readCapacitorCircuit,
        cameraScale:aspect=>Math.max(.76,1.17/aspect),actions:{}
      };
    }],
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
  let viewer = null, active = null, bench = null, renderer = null;
  let lastFrame = '', drag = null;
  const pointer = new T.Vector2(), ray = new T.Raycaster();

  function addView(original) {
    const doc=original.ownerDocument;
    addStyle(doc);
    const bar=doc.createElement('div'), stage=doc.createElement('div');
    const schematic=window.circuitSchematic.create(doc);
    const warning=doc.createElement('p');
    warning.className='circuit-warning';
    warning.setAttribute('role','status');
    warning.hidden=true;
    bar.className='circuit-view-options no-print';
    stage.className='circuit-stage';
    stage.setAttribute('aria-label','Mô hình thiết bị mạch điện 3D');
    stage.hidden=true;
    const zoom=createZoom(doc,()=>{lastFrame='';});
    const record={original,bar,stage,schematic,zoom,warning,error:'',mode:'model'};
    const pages=[['model','Thiết bị 3D'],['schematic','Sơ đồ mạch'],['flat','Mô phỏng 2D']];
    const buttons=pages.map(([mode,name])=>{
      const button=doc.createElement('button');
      button.type='button';
      button.dataset.circuitMode=mode;
      button.textContent=name;
      button.onclick=()=>{
        record.mode=mode;
        if (mode==='model' && record.error) {
          disposeRenderer();
          record.error='';
        }
        syncView(record);
      };
      bar.append(button);
      return button;
    });
    record.buttons=buttons;
    bar.append(zoom.group);
    original.before(bar,warning,stage,schematic);
    views.set(original,record);
    return record;
  }

  function syncView(view) {
    const id=schematicId(active.id);
    const selected=view.mode==='model'&&view.error?'flat':view.mode;
    const is3D=selected==='model', isSchematic=selected==='schematic';
    view.bar.hidden=false;
    view.bar.dataset.circuitSheetFor=id;
    view.warning.textContent=view.error;
    view.warning.hidden=!view.error||view.mode!=='model';
    view.buttons[0].textContent=view.error?'Thử lại 3D':'Thiết bị 3D';
    view.stage.hidden=!is3D;
    view.zoom.group.hidden=!is3D;
    view.schematic.hidden=!isSchematic;
    view.original.classList.toggle('circuit-diagram-hidden',is3D||isSchematic);
    view.buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.circuitMode===selected)));
    if(isSchematic)displaySchematic();
  }

  function schematicId(id) {
    return id.startsWith('logic-')?'logic':id.startsWith('capacitor-')?'capacitor':id;
  }

  function displaySchematic(){
    const state=active.read();
    if(!state)return;
    window.circuitSchematic.render(viewer.schematic,schematicId(active.id),state);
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
    if (renderer && (renderer.lost || renderer.r.domElement.ownerDocument!==stage.ownerDocument)) disposeRenderer();
    if (!renderer) {
      try {
        renderer=setup(stage);
      } catch {
        // Some WebGL devices support the basic scene but cannot use studio reflections.
        renderer=setup(stage,{antialias:false,studio:false});
      }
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
      canvas.addEventListener('webglcontextlost',event=>{
        if (renderer?.r.domElement!==canvas) return;
        event.preventDefault();
        renderer.lost=true;
        renderer.affectedView=viewer;
        if (viewer?.mode==='model') {
          showDiagram('Đồ họa 3D bị gián đoạn. Chọn Thử lại 3D để mở lại mô hình.');
        }
      });
      canvas.addEventListener('webglcontextrestored',()=>{
        if (renderer?.r.domElement!==canvas) return;
        renderer.lost=false;
        const affected=renderer.affectedView;
        renderer.affectedView=null;
        if (affected) affected.error='';
        lastFrame='';
        currentResize='';
        if (viewer===affected && viewer) syncView(viewer);
      });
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
    viewer.warning.hidden=true;
    viewer.stage.hidden=true;
    viewer.schematic.hidden=true;
    viewer.original.classList.remove('circuit-diagram-hidden');
    renderer?.r.domElement.remove();
    releaseBench();
    viewer=null;
    active=null;
  }

  function disposeRenderer() {
    if (!renderer) return;
    releaseBench();
    const old=renderer;
    renderer=null;
    old.r.domElement.remove();
    old.dispose();
    currentResize='';
    lastFrame='';
  }

  function showDiagram(message) {
    if (!viewer) return;
    viewer.error=message;
    syncView(viewer);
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
      const distance=Math.max(1,1.47/aspect)*(active.cameraScale?.(aspect) ?? 1);
      renderer.cam.aspect=aspect;
      renderer.cam.position.set(0,11.8*distance,11.1*distance);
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
    requestAnimationFrame(tick);
    for (const model of window.readLegacyCircuit3D?.() ?? []) addLegacyZoom(model);
    if ($('khtn-screen').style.display==='block') {
      const generator=$('khtn-frame').contentWindow?.readGeneratorCircuit3D?.();
      if (generator) addLegacyZoom(generator);
    }
    try {
      const root=topLevel.find(([id])=>$(id)?.getClientRects().length);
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
        if (viewer.mode==='schematic'){
          displaySchematic();
        } else if (viewer.mode==='model' && !viewer.error) {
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
      disposeRenderer();
      showDiagram('Trình duyệt chưa mở được đồ họa WebGL. Có thể dùng mô phỏng 2D hoặc sơ đồ mạch.');
    }
  }

  addStyle(document);
  requestAnimationFrame(tick);
})();
