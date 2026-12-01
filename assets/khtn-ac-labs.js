(() => {
  'use strict';

  const transformer = 'transformer';
  const generator = 'generatorThreePhase';
  const lab = $('lab'), svg = $('drawing'), sliders = $('sliders'), readout = $('readout');
  const previous = {draw, back, capture};
  const defaultLabel = svg.getAttribute('aria-label');
  const number = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 2});
  const precise = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 3});
  const voltage = value => number.format(value) + ' V';
  const current = value => precise.format(value) + ' A';
  const resistance = value => number.format(value) + ' Ω';
  const ratio = value => precise.format(value);
  const phaseColors = ['#ffc35c','#65e3aa','#f7809d'];

  const css = document.createElement('style');
  css.textContent = `
    #lab[data-ac-lab] .surface { padding:6px; min-width:0; }
    #lab[data-ac-lab] #drawing { display:block; width:100%; height:auto; max-height:min(76dvh,800px); background:#0b1524; border-radius:14px; }
    #lab[data-ac-lab] #hint { padding-inline:6px; }
    .ac-controls { display:grid; gap:8px; }
    .ac-control-card { padding:8px 10px; background:#f7faff; border:1px solid #d7e5f2; border-radius:11px; }
    .ac-control-card strong { color:#254968; font-size:14px; }
    .ac-control-card label { margin:6px 0; }
    .ac-choices { display:flex; flex-wrap:wrap; gap:5px; margin-top:5px; }
    .ac-choices button { flex:1 1 auto; min-width:44px; min-height:44px; padding:5px 8px; background:#edf4fd; color:#224569; border:1px solid #bfd1e5; }
    .ac-choices button[aria-pressed=true] { background:#165e65; color:#fff; border-color:#165e65; }
    .ac-data { margin:0; font-size:14px; font-variant-numeric:tabular-nums; }
    .ac-data div { display:flex; justify-content:space-between; gap:8px; padding:5px 0; border-bottom:1px solid #d8e6f2; }
    .ac-data dd { margin:0; font-weight:700; text-align:right; }
    #lab[data-ac-lab] #readout { margin:9px 0; }
    .ac-rotor { transform-origin:267px 274px; animation:ac-spin var(--period) linear infinite; }
    .ac-flux-forward { animation:ac-flux 2.8s linear infinite; }
    .ac-flux-back { animation:ac-flux 2.8s -1.4s linear infinite; }
    @keyframes ac-spin { to { transform:rotate(360deg); } }
    @keyframes ac-flux { 0%, 50%, 100% { opacity:0; } 25% { opacity:1; } 51%, 99% { opacity:0; } }
    @media (min-width:850px) {
      #lab[data-ac-lab] .panel { grid-template-columns:minmax(0,1fr) minmax(275px,324px); gap:10px; }
      #lab[data-ac-lab] .controls { max-height:calc(100dvh - 22px); overflow-y:auto; overscroll-behavior:contain; }
    }
    @media (prefers-reduced-motion:reduce) {
      .ac-rotor, .ac-flux-forward, .ac-flux-back { animation:none; }
      .ac-flux-back { opacity:0; }
    }
  `;
  document.head.append(css);

  function text(x,y,label,{color='#d7e6f5',size=16,align='start',weight=600}={}) {
    return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${align}"
      font-family="Arial,sans-serif" font-weight="${weight}">${label}</text>`;
  }

  const rect = (x,y,w,h,fill,extra='') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const wire = (points,color='#b9cede',width=3,extra='') =>
    `<polyline points="${points.map(point=>point.join(',')).join(' ')}" fill="none" stroke="${color}"
      stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const dot = (x,y,fill,r=4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

  function gradient(id,stops) {
    return `<linearGradient id="${id}" x2="0" y2="1">${stops.map(([at,color]) =>
      `<stop offset="${at}" stop-color="${color}"/>`).join('')}</linearGradient>`;
  }

  function stage(content) {
    const definitions = [
      gradient('ac-background',[[0,'#102139'],[.53,'#091321'],[1,'#0b1625']]),
      gradient('ac-steel',[[0,'#a1b1c2'],[.42,'#62778c'],[1,'#354959']]),
      gradient('ac-copper',[[0,'#ffdb9c'],[.38,'#da984b'],[1,'#844719']]),
      gradient('ac-bulb',[[0,'#e7f6ff'],[1,'#7894ae']]),
      gradient('ac-north',[[0,'#ff9a8d'],[1,'#c43c48']]),
      gradient('ac-south',[[0,'#68b3fd'],[1,'#2357a6']])
    ].join('');
    return `<defs>${definitions}
      <radialGradient id="ac-glow"><stop stop-color="#ff442f" stop-opacity=".84"/><stop offset="1" stop-color="#ff442f" stop-opacity="0"/></radialGradient>
      <radialGradient id="ac-stator"><stop stop-color="#304356"/><stop offset=".73" stop-color="#556e82"/><stop offset=".82" stop-color="#b1becb"/><stop offset="1" stop-color="#465c72"/></radialGradient>
      <pattern id="ac-grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M0 24V0H24" fill="none" stroke="#31465f" stroke-opacity=".30"/>
      </pattern>
      <marker id="ac-flux-tip" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
        <path d="M0 0L7 3.5 0 7Z" fill="#7ddfff"/>
      </marker>
      </defs>${rect(0,0,1120,685,'url(#ac-background)')}${rect(0,0,1120,685,'url(#ac-grid)')}${content}`;
  }

  function badge(x,y,w,label,color='#bde5f3') {
    return rect(x,y,w,31,'#182b40','rx="10" stroke="#38526b"') +
      text(x+w/2,y+21,label,{color,align:'middle',size:16,weight:700});
  }

  function meter(x,y,label,value,color) {
    return rect(x,y,158,79,'#172c41','rx="11" stroke="#4e6882" stroke-width="1.5"') +
      rect(x+8,y+29,142,42,'#091720','rx="5"') +
      text(x+79,y+19,label,{align:'middle',size:14,color:'#c1d6ea'}) +
      text(x+79,y+58,value,{align:'middle',size:25,color,weight:700});
  }

  function bulb(x,y,relativePower,orientation=0) {
    const glow = Math.min(1,Math.sqrt(relativePower));
    const transparent = glow ? `<circle r="42" fill="url(#ac-glow)" opacity="${glow}"/>` : '';
    return `<g transform="translate(${x} ${y}) rotate(${orientation})">
      ${transparent}
      <circle r="17" fill="${glow?'#a43026':'#53667e'}" stroke="#c4d3df" stroke-width="1.3"/>
      <circle cx="-2" cy="-3" r="11" fill="url(#ac-bulb)" opacity="${glow ? .27 : .68}"/>
      <path d="M-12 0H-8L-5 -6 -1 6 3 -6 7 0H12" fill="none"
        stroke="${glow?'#ffb490':'#d5e1ec'}" stroke-linecap="round" stroke-width="1.8"/>
    </g>`;
  }

  function waveform({x,y,width,height,hz,duration,axisPeak,unit,title,series}) {
    const x1=x+61, x2=x+width-21, y1=y+49, y2=y+height-24, middle=(y1+y2)/2;
    const peaks=series.map(item=>item.rms*Math.SQRT2);
    const peak=Math.max(1,...peaks);
    const increment=10**Math.floor(Math.log10(peak))/2;
    const scale=axisPeak??Math.ceil(peak/increment)*increment;
    const vertical = Array.from({length:5},(_,i)=>{
      const px=x1+(x2-x1)*i/4;
      const label=number.format(duration*1000*i/4)+(i===4?' ms':'');
      return wire([[px,y1],[px,y2]],'#334d64',1) +
        text(px,y2+17,label,{align:i===4?'end':'middle',size:13,color:'#acc1d7'});
    }).join('');
    const plots = series.map((item,i)=>{
      const points=Array.from({length:161},(_,j)=>{
        const t=j/160;
        const signal=peaks[i]*Math.sin(t*duration*hz*2*Math.PI+item.phase);
        return [(x1+(x2-x1)*t).toFixed(1),(middle-(y2-y1)*.5*signal/scale).toFixed(1)];
      });
      return `<g data-ac-series="${item.label}">${wire(points,item.color,2.5,item.dashed?'stroke-dasharray="6 4"':'')}</g>`;
    }).join('');
    const legend = series.map((item,i)=>{
      const lx=x+width-70-series.length*62+i*67;
      return wire([[lx,y+24],[lx+16,y+24]],item.color,2.5,item.dashed?'stroke-dasharray="5 3"':'') +
        text(lx+21,y+29,item.label,{color:item.color,size:14});
    }).join('');
    return `<g data-ac-waveform data-period="${hz>0?1/hz:0}">${rect(x,y,width,height,'#0b1929','rx="13" stroke="#3c566e"')}
      ${text(x+15,y+29,title,{color:'#d3e6f6',size:16,weight:700})}${legend}
      ${wire([[x1,y1],[x2,y1]],'#334d64',1)}${wire([[x1,y2],[x2,y2]],'#334d64',1)}
      ${wire([[x1,middle],[x2,middle]],'#637e94',1)}${vertical}${plots}
      ${text(x1-6,y1+4,number.format(scale),{align:'end',size:13,color:'#a7c0d6'})}
      ${text(x1-6,middle+4,'0',{align:'end',size:13,color:'#a7c0d6'})}
      ${text(x1-6,y2+4,'−'+number.format(scale),{align:'end',size:13,color:'#a7c0d6'})}
      ${text(x+13,y1+20,unit,{size:13,color:'#a7c0d6'})}</g>`;
  }

  const supply = 12;
  const transformerHz = 50;
  const copperResistivity = 0.01724; // Ω·mm²/m
  const meanTurnLength = 0.12; // m, same for both coils in this model

  function transformerModel() {
    const winding = (turns,diameter) => copperResistivity*turns*meanTurnLength/(Math.PI*diameter**2/4);
    const k = vals.turns2/vals.turns1;
    const r1 = winding(vals.turns1,vals.diameter1), r2 = winding(vals.turns2,vals.diameter2);
    const ideal = supply*k;
    const i2 = vals.loaded ? ideal/(vals.load+r2+k*k*r1) : 0;
    return {
      k,r1,r2,ideal,i2,i1:k*i2,
      u2:vals.loaded?i2*vals.load:ideal,
      mode: k>1?'Tăng áp':k<1?'Giảm áp':'1:1'
    };
  }

  window.readTransformerSchematic=()=>({u1:supply,u2:transformerModel().u2});

  function ironCore() {
    let laminations = '';
    for(let y=149;y<=461;y+=6){
      const stretches=y<216||y>401?[[335,785]]:[[335,445],[675,785]];
      laminations+=stretches.map(([a,b])=>wire([[a,y],[b,y]],'#b9cddb',1,'opacity=".32"')).join('');
    }
    const arrows = (left,right) => wire([[left,187],[right,187]],'#7ddfff',2.4,'marker-end="url(#ac-flux-tip)"') +
      wire([[right,434],[left,434]],'#7ddfff',2.4,'marker-end="url(#ac-flux-tip)"');
    const fluxDots = [482,508,539,580,620,652].map(x=>dot(x,187,'#7ddfff',2.5)+dot(x,434,'#7ddfff',2.5)).join('');
    return `<path d="M330 145H790V467H330Z M443 216H677V401H443Z" fill="url(#ac-steel)"
      fill-rule="evenodd" stroke="#9cb5c8" stroke-width="2"/>
      ${laminations}
      ${wire([[334,146],[789,146],[789,464]],'#e1eef7',2,'opacity=".65"')}
      ${wire([[443,401],[677,401],[677,216]],'#aecada',2,'opacity=".40"')}
      <g opacity=".38">${fluxDots}</g>
      <g class="ac-flux-forward">${arrows(470,650)}</g><g class="ac-flux-back">${arrows(650,470)}</g>
      ${text(560,128,'Lõi thép ghép lá',{align:'middle',size:17,color:'#adc7d9'})}
      ${text(560,322,'Φ',{align:'middle',color:'#83ddff',size:35,weight:700})}
      ${text(560,345,'Từ thông xoay chiều',{align:'middle',color:'#8bbcd3',size:15,weight:500})}`;
  }

  function coil(x,turns,diameter,index) {
    const count = Math.round(9+25*(turns-100)/1100);
    const spacing = 167/(count-1);
    const thickness = Math.min(spacing*.82,2.4+4.8*diameter);
    const traces = Array.from({length:count},(_,i)=>{
      const y = 225+i*spacing;
      return wire([[x-69,y+3],[x-59,y],[x+66,y],[x+74,y+3]],'#462913',thickness+1.8) +
        wire([[x-69,y+2],[x-59,y],[x+66,y],[x+74,y+2]],'url(#ac-copper)',thickness) +
        wire([[x-56,y-.6],[x+63,y-.6]],'#ffe0a7',Math.min(1.2,thickness/3),'opacity=".68"');
    }).join('');
    return `<g data-ac-coil="${index}" data-turns="${turns}" data-diameter="${diameter}">${rect(x-65,216,133,184,'#344656','rx="8"')}
      ${traces}${badge(x-78,476,156,`N${index} = ${number.format(turns)} · ${number.format(diameter)} mm`,'#ffe0a7')}</g>`;
  }

  function transformerDiagram(value) {
    const bulbPower=value.u2*value.i2;
    const status = value.mode==='1:1'?'TỈ SỐ 1:1':value.mode.toUpperCase();
    return stage(
      badge(376,40,368,`${status} · N₂/N₁ = ${ratio(value.k)}`,'#ffe19b') +
      text(388,102,'CUỘN SƠ CẤP',{align:'middle',color:'#d5e9fa',size:16}) +
      text(733,102,'CUỘN THỨ CẤP',{align:'middle',color:'#d5e9fa',size:16}) +
      ironCore() +
      wire([[320,227],[149,227],[149,279]]) +
      wire([[320,393],[149,393],[149,341]]) +
      `<circle cx="149" cy="310" r="31" fill="#0c1a2a" stroke="#d4e3ef" stroke-width="2"/>
        <path d="M128 310Q138 289 149 310T170 310" fill="none" stroke="#8bdcff" stroke-width="2.8"/>` +
      text(149,365,'AC · 50 Hz',{align:'middle',color:'#91cbe4',size:14}) +
      wire([[805,227],[868,227]]) + wire([[913,227],[975,227],[975,291]]) +
      wire([[805,393],[975,393],[975,327]]) +
      wire([[868,227],[913,vals.loaded?227:206]],'#d5e2ec',3) +
      dot(868,227,'#bdcede',4)+dot(913,227,'#bdcede',4) +
      bulb(975,309,bulbPower/8,90) +
      text(975,360,vals.loaded?'Tải '+resistance(vals.load):'Không tải',{align:'middle',color:'#c0d5e6',size:16}) +
      coil(389,vals.turns1,vals.diameter1,'₁') + coil(731,vals.turns2,vals.diameter2,'₂') +
      meter(24,111,'U₁ · HIỆU DỤNG',voltage(supply),'#79e8d4') +
      meter(24,414,'I₁ · HIỆU DỤNG',current(value.i1),'#ffd49e') +
      meter(938,111,'U₂ · HIỆU DỤNG',voltage(value.u2),'#90ddff') +
      meter(938,414,'I₂ · HIỆU DỤNG',current(value.i2),'#ffd49e') +
      waveform({x:250,y:528,width:620,height:137,hz:transformerHz,duration:2/transformerHz,unit:'V',title:'Điện áp theo thời gian',
        series:[
          {label:'U₁',rms:supply,phase:0,color:'#50dbc0',dashed:true},
          {label:'U₂',rms:value.u2,phase:0,color:'#82d7ff'}
        ]})
    );
  }

  const nominalPhaseVoltage = 220;
  const nominalSpeed = 3000;
  const loadResistance = nominalPhaseVoltage**2/100;
  const phaseNames = ['A','B','C'];
  const phaseAngles = [0,-2*Math.PI/3,2*Math.PI/3];

  function generatorModel() {
    const frequency = vals.rpm/60;
    const phaseVoltage = nominalPhaseVoltage*vals.rpm/nominalSpeed;
    const lineVoltage = phaseVoltage*Math.sqrt(3);
    const branchVoltage = vals.delta ? lineVoltage : phaseVoltage;
    const branchCurrent = branchVoltage/loadResistance;
    const lineCurrent = vals.delta ? branchCurrent*Math.sqrt(3) : branchCurrent;
    return {frequency,phaseVoltage,lineVoltage,branchVoltage,branchCurrent,lineCurrent,power:branchVoltage*branchCurrent};
  }

  function stator() {
    const centerX=267, centerY=274;
    const rings = Array.from({length:9},(_,i)=>
      `<circle cx="267" cy="274" r="${145+i*3.25}" fill="none" stroke="${i%2?'#5a7287':'#b8cad9'}" stroke-opacity=".54" stroke-width="1"/>`).join('');
    const coils = phaseNames.map((name,i)=>{
      const x=centerX+164*Math.sin(i*2*Math.PI/3);
      const y=centerY-164*Math.cos(i*2*Math.PI/3);
      const strokes = Array.from({length:13},(_,j)=>wire([[237+j*5,124],[239+j*5,150]],phaseColors[i],2.6)).join('');
      return `<g transform="rotate(${i*120} 267 274)">${rect(229,120,78,36,'#2c3e50','rx="7" stroke="#9eb9ca"')}${strokes}</g>` +
        text(x,y+5,name,{align:'middle',color:phaseColors[i],size:18,weight:700});
    }).join('');
    const period=vals.rpm>0?Math.max(.62,4800/vals.rpm):0;
    return `<circle cx="267" cy="274" r="172" fill="url(#ac-stator)" stroke="#92a8ba" stroke-width="2"/>
      <circle cx="267" cy="274" r="139" fill="#091521" stroke="#344d63" stroke-width="3"/>
      ${rings}
      <path d="M267 147V401M157 210L377 338M377 210L157 338" stroke="#426479" stroke-width="1" stroke-dasharray="4 6"/>
      ${coils}
      <g transform="rotate(-35 267 274)"><g ${period?`class="ac-rotor" style="--period:${period}s"`:''}>
        ${rect(239,182,56,96,'url(#ac-north)','rx="9" stroke="#f6b0a3"')}
        ${rect(239,273,56,93,'url(#ac-south)','rx="9" stroke="#78bfff"')}
        ${text(267,214,'N',{align:'middle',size:23,color:'#fff'})}
        ${text(267,347,'S',{align:'middle',size:23,color:'#fff'})}
        <circle cx="267" cy="274" r="14" fill="#aec6db" stroke="#dce8f1" stroke-width="2"/>
        ${dot(267,274,'#314e66',7)}
      </g></g>${text(267,474,'Stato · ba cuộn cách nhau 120°',{align:'middle',size:17,color:'#afcce0'})}`;
  }

  function threePhaseLoad(model) {
    const a=[835,190], b=[689,407], c=[981,407], neutral=[835,328];
    const labels = phaseNames.map((label,i)=>
      dot(540,221+62*i,phaseColors[i],5)+text(507,226+62*i,label,{color:phaseColors[i],size:17,weight:700})).join('');
    const sources = [
      [[540,221],[596,221],[596,144],[835,144],a],
      [[540,283],[643,283],[643,407],b],
      [[540,345],[623,345],[623,452],[981,452],c]
    ].map((points,i)=>wire(points,phaseColors[i],2.6)).join('');
    const branches = vals.delta ? [[a,b],[b,c],[c,a]] : [[a,neutral],[b,neutral],[c,neutral]];
    const lightBranches = branches.map(([from,to])=>{
      const x=(from[0]+to[0])/2,y=(from[1]+to[1])/2;
      const angle=Math.atan2(to[1]-from[1],to[0]-from[0])*180/Math.PI;
      const dx=19*Math.cos(angle*Math.PI/180),dy=19*Math.sin(angle*Math.PI/180);
      return wire([from,[x-dx,y-dy]],'#c9dcea',2.3)+wire([[x+dx,y+dy],to],'#c9dcea',2.3)+
        bulb(x,y,model.power/100,angle);
    }).join('');
    const neutralLine = vals.delta?'':wire([[540,407],[581,407],[581,475],[835,475],neutral],'#80bdf0',2,'stroke-dasharray="5 5"')+
      dot(...neutral,'#e6eef7',5)+dot(540,407,'#80bdf0',5)+text(507,412,'N',{color:'#84bde9',size:17});
    return badge(734,85,202,vals.delta?'TẢI TAM GIÁC Δ':'TẢI HÌNH SAO Y','#e0effc') +
      rect(485,186,76,251,'#172b40','rx="11" stroke="#4b6681"') +
      text(522,173,'ĐẦU RA',{align:'middle',size:14,color:'#c3dbef'}) +
      neutralLine+sources+lightBranches+labels+
      [a,b,c].map(([x,y],i)=>dot(x,y,phaseColors[i],5)).join('')+
      text(833,494,'Ba tải thuần trở · mỗi tải 484 Ω',{align:'middle',size:14,color:'#aabfd4'});
  }

  function generatorDiagram(value) {
    const duration=value.frequency>0?Math.max(.06,1/value.frequency):.06;
    return stage(badge(325,34,470,`n = ${number.format(vals.rpm)} vòng/phút · f = ${number.format(value.frequency)} Hz`,'#ffe2a1') +
      stator()+threePhaseLoad(value)+
      waveform({x:157,y:514,width:806,height:150,hz:value.frequency,duration,axisPeak:2,unit:'A',title:'Dòng điện tức thời trên ba dây pha',
        series:phaseNames.map((name,i)=>({label:'I'+name,rms:value.lineCurrent,phase:phaseAngles[i],color:phaseColors[i]}))})
    );
  }

  function card(title,content) {
    return `<div class="ac-control-card"><strong>${title}</strong>${content}</div>`;
  }

  function choices(key,options) {
    return `<div class="ac-choices" role="group" aria-label="${key}">${options.map(([value,label])=>
      `<button type="button" data-ac-value="${value}">${label}</button>`).join('')}</div>`;
  }

  function mountControls(isTransformer) {
    const panel = document.createElement('div');
    panel.className='ac-controls';
    if(isTransformer) {
      panel.innerHTML=card('Tỉ số vòng dây',choices('Tỉ số vòng dây',[['step-up','Tăng áp'],['step-down','Giảm áp'],['equal','1:1']]))+
        card('Cuộn sơ cấp','<div data-ac-group="primary"></div>')+
        card('Cuộn thứ cấp','<div data-ac-group="secondary"></div>')+
        card('Mạch thứ cấp',choices('Mạch thứ cấp',[['loaded','Có tải'],['open','Không tải']])+'<div data-ac-group="load"></div>');
      const ranges = [['primary',['turns1','diameter1']],['secondary',['turns2','diameter2']],['load',['load']]];
      ranges.forEach(([name,keys])=>keys.forEach(key=>{
        panel.querySelector(`[data-ac-group="${name}"]`).append(sliders.querySelector('#s_'+key).closest('label'));
      }));
      const presets = {'step-up':[300,600],'step-down':[600,300],equal:[400,400]};
      panel.addEventListener('click',event=>{
        const setting=event.target.closest('[data-ac-value]')?.dataset.acValue;
        if(!setting)return;
        if(presets[setting]){
          [vals.turns1,vals.turns2]=presets[setting];
          [['turns1',vals.turns1],['turns2',vals.turns2]].forEach(([key,value])=>{ $('s_'+key).value=value; });
        }else vals.loaded=setting==='loaded';
        draw();
      });
    } else {
      panel.innerHTML=card('Cách nối tải',choices('Cách nối tải',[['star','Hình sao (Y)'],['delta','Tam giác (Δ)']]));
      panel.addEventListener('click',event=>{
        const setting=event.target.closest('[data-ac-value]')?.dataset.acValue;
        if(!setting)return;
        vals.delta=setting==='delta';
        draw();
      });
    }
    sliders.prepend(panel);
    for(const [label,key] of cur.controls)$('s_'+key).setAttribute('aria-label',label);
  }

  function redraw() {
    const isTransformer=cur.id===transformer;
    const value=isTransformer?transformerModel():generatorModel();
    const mode = isTransformer ? [
      value.k>1?'step-up':value.k<1?'step-down':'equal', vals.loaded?'loaded':'open'
    ] : [vals.delta?'delta':'star'];
    for(const button of sliders.querySelectorAll('[data-ac-value]')){
      button.setAttribute('aria-pressed',mode.includes(button.dataset.acValue));
    }
    for(const [,key,,,,unit] of cur.controls)$('v_'+key).textContent=number.format(vals[key])+unit;
    const loadGroup=sliders.querySelector('[data-ac-group="load"]');
    if(loadGroup)loadGroup.hidden=!vals.loaded;
    const rows=isTransformer?[
      ['Mạch thứ cấp',vals.loaded?'Có tải · '+resistance(vals.load):'Không tải'],
      ['Điện áp sơ cấp U₁',voltage(supply)],['Dòng sơ cấp I₁',current(value.i1)],
      ['Điện áp thứ cấp U₂',voltage(value.u2)],['Dòng thứ cấp I₂',current(value.i2)],
      ['Tỉ số vòng dây N₂/N₁',ratio(value.k)],['Tỉ số đo được U₂/U₁',ratio(value.u2/supply)],
      ['Điện trở dây sơ cấp',resistance(value.r1)],['Điện trở dây thứ cấp',resistance(value.r2)],
      ['Sụt áp phía thứ cấp',voltage(Math.max(0,value.ideal-value.u2))]
    ]:[
      ['Cách mắc tải',vals.delta?'Tam giác (Δ)':'Hình sao (Y)'],
      ['Tần số f',number.format(value.frequency)+' Hz'],
      ['Điện áp pha nguồn',voltage(value.phaseVoltage)],['Điện áp dây',voltage(value.lineVoltage)],
      ['Điện áp trên mỗi tải',voltage(value.branchVoltage)],
      ['Dòng qua mỗi tải',current(value.branchCurrent)],['Dòng trên mỗi dây pha',current(value.lineCurrent)],
      ['Dòng dây trung tính',vals.delta?'—':'0 A']
    ];
    readout.innerHTML='<dl class="ac-data">'+rows.map(([key,val])=>`<div><dt>${key}</dt> <dd>${val}</dd></div>`).join('')+'</dl>';
    svg.innerHTML=isTransformer?transformerDiagram(value):generatorDiagram(value);
  }

  const active = () => cur?.id===transformer || cur?.id===generator;

  function clean() {
    if(!lab.hasAttribute('data-ac-lab'))return;
    lab.removeAttribute('data-ac-lab');
    delete lab.dataset.labReportId;
    svg.setAttribute('viewBox','0 0 640 420');
    if(defaultLabel===null)svg.removeAttribute('aria-label');
    else svg.setAttribute('aria-label',defaultLabel);
  }

  window.draw = function () {
    if(!active()){
      clean();
      return previous.draw.apply(this,arguments);
    }
    if(lab.dataset.acLab!==cur.id){
      lab.dataset.acLab=cur.id;
      lab.dataset.labReportId=cur.id;
      svg.setAttribute('viewBox','0 0 1120 685');
      svg.setAttribute('aria-label',cur.name+' và đồ thị theo thời gian');
      svg.onclick=svg.onpointerdown=svg.onpointermove=svg.onpointerup=svg.onpointercancel=svg.onwheel=null;
      vals.loaded ??= true;
      vals.delta ??= false;
      mountControls(cur.id===transformer);
      $('hint').textContent=cur.id===transformer
        ?'Đổi đường kính dây khi có tải để quan sát sụt áp. Mỗi vòng dây dài trung bình 12 cm trong mô hình. Số vòng vẽ và tốc độ đổi chiều từ thông dùng để minh họa.'
        :'Thay đổi tốc độ quay hoặc cách nối tải rồi so sánh đồ thị. Rôto được làm chậm để dễ quan sát. Mô hình dùng nguồn nối sao và ba tải thuần trở giống nhau.';
    }
    redraw();
  };

  window.back = function () {
    clean();
    return previous.back.apply(this,arguments);
  };

  window.capture = function () {
    if(!active())return previous.capture.apply(this,arguments);
    const settings=cur.controls.filter(([,key])=>key!=='load'||vals.loaded).map(([label,key,,,,unit])=>
      label+': '+number.format(vals[key])+unit);
    const observations=[...readout.querySelectorAll('.ac-data div')].map(row=>row.textContent.trim());
    history.push([...settings,...observations].join(' · '));
    showHistory();
  };
})();
