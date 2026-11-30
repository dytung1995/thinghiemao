(() => {
  'use strict';

  const id = 'alphaScattering';
  const lab = $('lab'), svg = $('drawing'), controls = $('sliders'), readout = $('readout');
  const original = {draw, back, capture};
  const originalLabel = svg.getAttribute('aria-label');
  const decimal = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});
  const format = n => decimal.format(n);
  const rad = Math.PI/180;
  const coupling = 2*79*1.439964; // Zα ZAu e²/(4πε₀), MeV·fm
  const foilThickness = 0.4e-6;
  const arealDensity = 19320*foilThickness*6.02214076e23/.19696657;
  const samplingRadius = 1e15/Math.sqrt(Math.PI*arealDensity);
  const atomRadius = 144000;
  const duration = 1.08;
  const cx = 566, cy = 338, screen = 229;
  const labels = {rutherford:'Rutherford', thomson:'Thomson'};
  let beam, frame=0, last=0, running=false, painted;

  const style = document.createElement('style');
  style.textContent = `
    #lab[data-alpha-scattering] .surface{padding:6px;min-width:0}
    #lab[data-alpha-scattering] #drawing{display:block;width:100%;height:auto;max-height:77dvh;background:#09131e}
    #lab[data-alpha-scattering] [hidden]{display:none!important}
    .alpha-buttons{display:flex;flex-wrap:wrap;gap:5px;margin:5px 0 8px}
    .alpha-buttons button{min-width:44px;min-height:44px;padding:6px 9px;background:#edf5ff;color:#244762;border:1px solid #bdd3e6}
    .alpha-buttons button[aria-pressed=true]{background:#135e64;color:white;border-color:#135e64}
    .alpha-toggle{display:flex!important;align-items:center;gap:8px;min-height:44px;cursor:pointer;margin:0!important}
    .alpha-toggle input{width:22px;height:22px}
    .alpha-readout{margin:0;font-size:14px}.alpha-readout div{display:flex;justify-content:space-between;gap:7px;padding:5px 0;border-bottom:1px solid #dce7f2}
    .alpha-readout dd{margin:0;font-weight:700;text-align:right}
    @media(min-width:850px){#lab[data-alpha-scattering] .panel{grid-template-columns:minmax(0,1fr) minmax(269px,323px);gap:10px}}
  `;
  document.head.append(style);

  const txt=(x,y,word,size=17,color='#d4e7f8',align='middle')=>
    `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" font-weight="600" text-anchor="${align}" fill="${color}">${word}</text>`;
  const circle=(x,y,r,fill,attrs='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`;
  const rect=(x,y,w,h,fill,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attrs}/>`;
  const line=(x1,y1,x2,y2,color,width=1.5,attrs='')=>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${attrs}/>`;
  const coords=(angle,radius)=>[cx+radius*Math.cos(angle),cy-radius*Math.sin(angle)];
  const a=()=>coupling/(2*vals.energy);
  const central=()=>vals.atomic;
  const isRutherford=()=>vals.model==='rutherford';

  function deflection(b) {
    if(isRutherford())return 2*Math.atan2(a(),b);
    // Transverse impulse along a straight chord through the diffuse positive sphere.
    const fraction=Math.min(1,b/atomRadius);
    return (2*a()/atomRadius)*fraction*Math.sqrt(1-fraction*fraction);
  }

  function definitions() {
    return `<defs>
      <linearGradient id="alpha-bg" x2="0" y2="1"><stop stop-color="#08131f"/><stop offset="1" stop-color="#111a29"/></linearGradient>
      <linearGradient id="alpha-metal" x2="0" y2="1"><stop stop-color="#c4d4e4"/><stop offset=".48" stop-color="#6d8399"/><stop offset="1" stop-color="#43596e"/></linearGradient>
      <radialGradient id="alpha-source"><stop stop-color="#fff3ad" stop-opacity=".87"/><stop offset="1" stop-color="#e8a03b" stop-opacity="0"/></radialGradient>
      <radialGradient id="alpha-charge" cx=".32" cy=".29"><stop stop-color="#ffd59f"/><stop offset=".55" stop-color="#d38950"/><stop offset="1" stop-color="#6d3b43"/></radialGradient>
      <marker id="alpha-arrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
        <path d="M0 0L8 4.5 0 9Z" fill="#ffd383"/>
      </marker>
    </defs><rect width="1120" height="690" fill="url(#alpha-bg)"/>`;
  }

  function chamber() {
    const ticks = Array.from({length:72},(_,i)=>{
      const angle=i*5*rad;
      return line(...coords(angle,i%6?267:256),...coords(angle,276),i%6?'#53687c':'#9ab4c9')+
        (i%6?'':txt(...coords(angle,241).map((v,j)=>v+(j?5:0)),(i>36?360-i*5:i*5)+'°',12,'#bfd4e8'));
    }).join('');
    return definitions()+
      rect(821,488,299,29,'url(#alpha-metal)')+
      circle(cx,cy,298,'#0a111a','stroke="url(#alpha-metal)" stroke-width="24"')+
      circle(cx,cy,screen,'none','stroke="#397679" stroke-opacity=".47" stroke-dasharray="3 6"')+
      ticks+txt(cx,25,'Buồng tán xạ · Nhìn từ trên xuống',18)+
      rect(282,cy-28,67,56,'url(#alpha-metal)','rx="4"')+
      circle(332,cy,24,'url(#alpha-source)')+circle(332,cy,4,'#ffeabb')+
      rect(393,cy-35,13,30,'#647b93')+rect(393,cy+5,13,30,'#647b93')+
      line(cx,cy-46,cx,cy+46,'#ffcf6a',3)+
      rect(cx-5,cy-48,10,9,'#728698')+rect(cx-5,cy+40,10,9,'#728698')+
      txt(310,cy-44,'Nguồn hạt α',15)+txt(400,cy+57,'Khe chuẩn trực',15)+txt(cx,cy+78,'Lá vàng · 0,4 µm',15)+
      txt(101,459,'Quan sát qua kính',16,'#9fc0d7')+
      circle(101,535,51,'#061415','stroke="#637d92" stroke-width="3"')+
      '<g id="alpha-flashes"></g><g id="alpha-paths"></g><g id="alpha-particles"></g><g id="alpha-scope"></g><g id="alpha-chart"></g>';
  }

  function atomTrajectory(b) {
    const scale = .24;
    const convert = (x,y) => [cx+x*scale,cy-y*scale];
    if (!isRutherford()) {
      const y=cy-b*.3;
      return [[143,y],[cx,y],[977,y]];
    }
    const extent = 913;
    if (b===0) return [convert(-extent,0),convert(-2*a(),0),convert(-extent,0)];
    const p=b*b/a();
    const eccentricity=Math.hypot(1,b/a());
    const periapsis=Math.PI-Math.acos(1/eccentricity);
    const limit=Math.acos(Math.min(1,(1+p/extent)/eccentricity));
    return Array.from({length:101},(_,i)=>{
      const psi=limit*(1-i/50);
      const radius=p/(eccentricity*Math.cos(psi)-1);
      return convert(radius*Math.cos(periapsis+psi),radius*Math.sin(periapsis+psi));
    });
  }

  function atomicView() {
    const b=vals.impact;
    const points=atomTrajectory(b);
    const electronCloud=isRutherford() ?
      circle(cx,cy,201,'#223b58','fill-opacity=".27" stroke="#688ca8" stroke-width="1.7" stroke-dasharray="5 7"')+
      circle(cx,cy,5.5,'url(#alpha-charge)') :
      circle(cx,cy,201,'url(#alpha-charge)','fill-opacity=".63" stroke="#e7af88" stroke-width="2"');
    const electrons=[[-83,-93],[68,-125],[126,16],[52,87],[-111,79],[-49,27]].map(([x,y])=>
      circle(cx+x,cy+y,6,'#7ccdec','stroke="#d6f3ff" stroke-width="1"')).join('');
    const trajectory = `<polyline points="${points.map(p=>p.join(',')).join(' ')}"
      fill="none" stroke="#ffd383" stroke-width="3.3" marker-end="url(#alpha-arrow)"/>`;
    return definitions()+txt(cx,85,labels[vals.model]+' · Cấp độ nguyên tử',27)+
      electronCloud+electrons+
      (isRutherford()?'':txt(cx,cy+20,'Điện tích dương dàn đều',21,'#ffe4ca'))+
      trajectory+
      circle(...points[0],5,'#ffe1a0')+
      (isRutherford()&&b===0 ? circle(...points[1],4.5,'#fff0b4')+
        txt(points[1][0]-20,cy+37,'Điểm đổi chiều',16,'#ffd383','end') : '')+
      txt(cx,583,'Góc lệch '+format(deflection(b)/rad)+'° · b = '+format(b)+' fm',23,'#ffd383')+
      txt(cx,620,'Hình vẽ dùng tỉ lệ minh họa',16,'#a9bfd6');
  }

  function resetBeam() {
    beam={time:0,scopeTime:0,credit:0,particles:[],flashes:[],total:0,large:0,back:0,scope:0,bins:Array(18).fill(0)};
  }

  function advance(dt) {
    beam.time+=dt;
    beam.scopeTime+=dt;
    beam.credit+=dt*vals.rate;
    while(beam.credit>=1){
      beam.credit--;
      const b=samplingRadius*Math.sqrt(Math.random());
      const signed=deflection(b)*(Math.random()<.5?-1:1);
      beam.particles.push({angle:signed,at:beam.time,y:cy+(Math.random()-.5)*9});
    }
    beam.particles=beam.particles.filter(p=>{
      if(beam.time-p.at<duration)return true;
      const angle=Math.abs(p.angle)/rad;
      beam.total++;
      if(angle>10)beam.large++;
      if(angle>=90)beam.back++;
      beam.bins[Math.min(17,Math.floor(angle/10))]++;
      const delta=Math.abs((p.angle/rad-vals.detector+540)%360-180);
      const scope=delta<=6;
      if(scope)beam.scope++;
      beam.flashes.push({angle:p.angle,at:beam.time,y:p.y,scope});
      return false;
    });
    if(beam.flashes.length>180)beam.flashes.splice(0,beam.flashes.length-180);
  }

  function histogram() {
    const x=938,y=436,w=142,h=126;
    const scale=Math.max(1,Math.log10(1+Math.max(...beam.bins)));
    const bars=beam.bins.map((n,i)=>{
      const height=h*Math.log10(1+n)/scale;
      return rect(x+i*w/18,y+h-height,w/18-1,height,i===0?'#f5bf72':'#70c2e4');
    }).join('');
    return rect(905,398,192,205,'#101f30','rx="10" stroke="#415a72"')+
      txt(1001,423,'Phân bố góc',14)+line(x,y+h,x+w,y+h,'#7994ac')+
      bars+txt(x,y+h+19,'0°',11)+txt(x+w,y+h+19,'180°',11)+txt(1001,594,'Trục đếm: log(1 + N)',11,'#9cb8cf');
  }

  function drawBeam() {
    if(painted!=='chamber'){svg.innerHTML=chamber();painted='chamber';}
    const [dx,dy]=coords(vals.detector*rad,screen);
    const [ex,ey]=coords(vals.detector*rad,screen+111);
    $('alpha-scope').innerHTML=line(dx,dy,ex,ey,'#243443',27)+line(dx,dy,ex,ey,'url(#alpha-metal)',19)+
      circle(dx,dy,6,'#90e0b0')+txt(965,167,'Kính hiển vi · màn ZnS',17)+
      txt(965,197,'θ = '+format(vals.detector)+'°',21,'#99e8b6');
    const recent=beam.flashes.filter(hit=>beam.time-hit.at<.7);
    const visibleFlashes=vals.marks?beam.flashes.map(hit=>{
      const [x,y]=coords(hit.angle,screen);
      return circle(x,y,2,hit.scope?'#a1ffc1':'#67a5bd',`opacity="${hit.scope ? .88 : .43}"`);
    }).join(''):'';
    $('alpha-flashes').innerHTML=visibleFlashes+
      (recent.some(hit=>hit.scope)?circle(101,535,35,'url(#alpha-source)')+circle(101,535,4,'#d6ffc2'):'')+
      txt(101,606,format(beam.scope)+' chớp ghi nhận',15,'#a1e3bc');
    $('alpha-paths').innerHTML=vals.paths?recent.slice(-23).map(hit=>{
      const [x,y]=coords(hit.angle,screen);
      return line(cx,hit.y,x,y,'#e5a755',1,'opacity=".27"');
    }).join(''):'';
    $('alpha-particles').innerHTML=beam.particles.map(p=>{
      const t=(beam.time-p.at)/duration;
      const [x,y]=coords(p.angle,screen);
      return t<.47 ? circle(332+(cx-332)*t/.47,p.y,2.2,'#ffd48d') :
        circle(cx+(x-cx)*(t-.47)/.53,p.y+(y-p.y)*(t-.47)/.53,2.2,'#ffe0a0');
    }).join('');
    $('alpha-chart').innerHTML=histogram();
  }

  function writeReadout() {
    const rows=central()?[
      ['Mô hình',labels[vals.model]],['Động năng',format(vals.energy)+' MeV'],
      ['Tham số va chạm b',format(vals.impact)+' fm'],
      ['Góc lệch',format(deflection(vals.impact)/rad)+'°'],
      ['Tiến gần nhất',isRutherford()?format(a()+Math.hypot(a(),vals.impact))+' fm':'—']
    ]:[
      ['Mô hình',labels[vals.model]],['Số hạt ghi nhận',format(beam.total)],
      ['Lệch trên 10°',format(beam.large)+(beam.total?' · '+format(100*beam.large/beam.total)+' %':'')],
      ['Bật ngược từ 90°',format(beam.back)],
      ['Góc đặt đầu dò',format(vals.detector)+'°'],['Chớp tại đầu dò',format(beam.scope)],
      ['Tốc độ chớp',beam.scopeTime?format(60*beam.scope/beam.scopeTime)+' / phút':'—']
    ];
    readout.innerHTML='<dl class="alpha-readout">'+rows.map(([name,value])=>`<div><dt>${name}</dt> <dd>${value}</dd></div>`).join('')+'</dl>';
  }

  function update() {
    for(const [,key,,,,unit] of cur.controls)$('v_'+key).textContent=format(vals[key])+unit;
    for(const button of controls.querySelectorAll('[data-alpha-choice]')){
      button.setAttribute('aria-pressed',button.dataset.alphaChoice===(central()?'atom':'apparatus')||
        button.dataset.alphaChoice===vals.model);
    }
    for(const key of ['rate','detector','impact'])$('s_'+key).closest('label').hidden=(key==='impact')!==central();
    controls.querySelector('[data-alpha-apparatus]').hidden=central();
    controls.querySelector('[data-alpha-run]').textContent=running?'Tạm dừng':'Chạy chùm hạt';
    if(central()){svg.innerHTML=atomicView();painted='atom';}else drawBeam();
    writeReadout();
  }

  function tick(now) {
    if(last)advance(Math.min(.075,(now-last)/1000));
    last=now;
    drawBeam();writeReadout();
    frame=requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(frame);
    last=0;
    running=false;
  }

  function mount() {
    const panel=document.createElement('div');
    panel.innerHTML=`
      <div class="alpha-buttons" role="group" aria-label="Góc nhìn">
        <button data-alpha-choice="apparatus" type="button">Bộ thí nghiệm</button><button data-alpha-choice="atom" type="button">Cấp độ nguyên tử</button>
      </div>
      <div class="alpha-buttons" role="group" aria-label="Mô hình nguyên tử">
        <button data-alpha-choice="rutherford" type="button">Rutherford</button><button data-alpha-choice="thomson" type="button">Thomson</button>
      </div>
      <div data-alpha-apparatus>
        <div class="alpha-buttons"><button data-alpha-run type="button">Chạy chùm hạt</button><button data-alpha-clear type="button">Xóa số liệu</button></div>
        <label class="alpha-toggle"><input type="checkbox" data-alpha-option="paths" checked> Vết quỹ đạo</label>
        <label class="alpha-toggle"><input type="checkbox" data-alpha-option="marks" checked> Điểm đến trên màn</label>
      </div>`;
    controls.prepend(panel);
    panel.onclick=event=>{
      const choice=event.target.dataset.alphaChoice;
      if(choice==='rutherford'||choice==='thomson'){
        if(vals.model!==choice){vals.model=choice;resetBeam();}
      }else if(choice){
        vals.atomic=choice==='atom';
        if(vals.atomic)stop();
      }else if(event.target.hasAttribute('data-alpha-clear')){
        resetBeam();
      }else if(event.target.hasAttribute('data-alpha-run')){
        if(running)stop();
        else {running=true;frame=requestAnimationFrame(tick);}
      }else return;
      update();
    };
    panel.onchange=event=>{
      const key=event.target.dataset.alphaOption;
      if(key){vals[key]=event.target.checked;update();}
    };
    for(const [label,key] of cur.controls){
      const input=$('s_'+key);
      input.setAttribute('aria-label',label);
      input.oninput=()=>{
        vals[key]=Number(input.value);
        if(key==='energy')resetBeam();
        if(key==='detector'){
          beam.scope=0;beam.scopeTime=0;
          beam.flashes.forEach(hit=>{hit.scope=false;});
        }
        update();
      };
    }
  }

  function clean() {
    if(!lab.hasAttribute('data-alpha-scattering'))return;
    stop();
    painted=undefined;
    lab.removeAttribute('data-alpha-scattering');
    delete lab.dataset.labReportId;
    svg.setAttribute('viewBox','0 0 640 420');
    if(originalLabel===null)svg.removeAttribute('aria-label');else svg.setAttribute('aria-label',originalLabel);
  }

  window.draw=function(){
    if(cur?.id!==id){clean();return original.draw.apply(this,arguments);}
    if(!lab.hasAttribute('data-alpha-scattering')){
      lab.dataset.alphaScattering='';
      lab.dataset.labReportId=id;
      svg.setAttribute('viewBox','0 0 1120 690');
      svg.setAttribute('aria-label','Bộ thí nghiệm tán xạ hạt alpha và mô hình nguyên tử');
      svg.onclick=svg.onpointerdown=svg.onpointermove=svg.onpointerup=svg.onpointercancel=svg.onwheel=null;
      Object.assign(vals,{atomic:false,model:'rutherford',paths:true,marks:true});
      resetBeam();mount();
      $('hint').textContent='Đổi mô hình và giữ nguyên động năng để so sánh. Mỗi hạt được lấy mẫu theo tiết diện va chạm hiệu dụng của lá vàng; mô hình Thomson bỏ qua va chạm riêng với electron.';
    }
    update();
  };
  window.back=function(){clean();return original.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return original.capture.apply(this,arguments);
    if(!central()&&!beam.total)return;
    history.push('E = '+format(vals.energy)+' MeV · '+[...readout.querySelectorAll('dl div')].map(row=>row.textContent.trim()).join(' · '));
    showHistory();
  };
})();
