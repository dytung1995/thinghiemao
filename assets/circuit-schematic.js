(() => {
  'use strict';

  const num=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});
  const fmt=(value,unit)=>typeof value==='number'&&Number.isFinite(value)?num.format(value)+' '+unit:'';
  const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const path=d=>`<path d="${d}"/>`;
  const line=(...points)=>path('M'+points.map(p=>p.join(' ')).join('L'));
  const dot=(x,y,r=4)=>`<circle class="sch-dot" cx="${x}" cy="${y}" r="${r}"/>`;
  const label=(x,y,value,anchor='middle')=>value?
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${safe(value)}</text>`:'';
  const meter=text=>`<circle r="18"/><text class="sch-meter" y=".7" dy=".33em" text-anchor="middle">${text}</text>`;
  const basis={
    resistor:[27,()=>'<rect x="-27" y="-8" width="54" height="16"/>'],
    thermistor:[27,()=>'<rect x="-27" y="-8" width="54" height="16"/>'+path('M-20 17H-10L16 -17')],
    coil:[32,()=>path('M-32 0q8 -23 16 0q8 -23 16 0q8 -23 16 0q8 -23 16 0')],
    capacitor:[8,()=>path('M-8 -14V14M8 -14V14')],
    dc:[8,()=>path('M-8 -17V17M8 -10V10')],
    dcPair:[21,()=>path('M-21 -17V17M-9 -10V10M-9 0H9M9 -17V17M21 -10V10')],
    ac:[18,()=>'<circle r="18"/>'+path('M-12 0q6 -12 12 0t12 0')],
    generator:[18,()=>meter('G')],
    lamp:[18,()=>'<circle r="18"/>'+path('M-12 -12L12 12M12 -12L-12 12')],
    A:[18,()=>meter('A')],
    micro:[18,()=>meter('µA')],
    V:[18,()=>meter('V')],
    ohm:[18,()=>meter('Ω')],
    galvanometer:[18,()=>meter('G')],
    watt:[18,()=>meter('W')],
    key:[24,({on})=>dot(-24,0,3.4)+dot(24,0,3.4)+path(on?'M-24 0H24':'M-24 0L17 -16')],
    diode:[13,()=>path('M-13 -12L13 0L-13 12ZM13 -13V13')],
    zener:[13,()=>path('M-13 -12L13 0L-13 12ZM8 16L13 12V-12L18 -16')],
    led:[13,()=>path('M-13 -12L13 0L-13 12ZM13 -13V13M-5 -16l10 -9m-5 0h5v5M6 -15l10 -9m-5 0h5v5')],
    sample:[25,()=>'<rect x="-25" y="-7" width="50" height="14"/>']
  };

  function part(kind,from,to,name='',options={}) {
    const [a,b]=from,[c,d]=to;
    const x=(a+c)/2,y=(b+d)/2,angle=Math.atan2(d-b,c-a)*180/Math.PI;
    const half=Math.hypot(c-a,d-b)/2;
    const [size,draw]=basis[kind];
    const [lx,ly,anchor]=options.label??(a===c?[x+28,y+5,'start']:[x,y-25,'middle']);
    let symbol=draw(options);
    if(['A','V','micro','ohm','galvanometer','generator','watt'].includes(kind)){
      symbol=symbol.replace('<text ','<text transform="rotate('+(-angle)+')" ');
    }
    const ux=(c-a)/(half*2),uy=(d-b)/(half*2);
    const poles=['dc','dcPair','generator'].includes(kind)?
      label(x-28*ux+17*uy,y-28*uy-17*ux+6,'+')+label(x+28*ux+17*uy,y+28*uy-17*ux+6,'−'):'';
    return `<g data-symbol="${kind}" transform="translate(${x} ${y}) rotate(${angle})">${path(`M${-half} 0H${-size}M${size} 0H${half}`)}${symbol}</g>${poles}${label(lx,ly,name,anchor)}`;
  }

  const h=(kind,x1,x2,y,name,options)=>part(kind,[x1,y],[x2,y],name,options);
  const v=(kind,y1,y2,x,name,options)=>part(kind,[x,y1],[x,y2],name,options);
  const nodes=(...points)=>points.map(([x,y])=>dot(x,y)).join('');
  const key=(x1,x2,y,on,name='K')=>h('key',x1,x2,y,name,{on});
  const described=(...items)=>items.filter(Boolean).join(' · ');

  function sheet(title,body,info='',width=650,height=337) {
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${safe(title)}"><title>${safe(title)}</title><g class="sch-ink">${body}</g></svg>`+
      (info?`<p class="sch-note">${safe(info)}</p>`:'');
  }

  function meters(low,high,y,voltY,name='') {
    return path(`M${low} ${y}V${voltY}M${high} ${y}V${voltY}`)+h('V',low,high,voltY,name)+nodes([low,y],[high,y]);
  }

  function resistorLab(id,s) {
    const a=106,b=550,y=150,base=285;
    const bottom=path(`M${a} ${base}H165M312 ${base}H367M${b} ${y}V${base}`);
    const trunk=path(`M${a} ${y}H174M476 ${y}H${b}`)+bottom+v('A',y,base,a)+
      h(id==='rlc'?'ac':'dc',165,312,base,id==='rlc'?'Nguồn AC':'Nguồn')+key(367,550,base,s.on);
    let load;
    if(id==='parallel'){
      load=path('M174 150V216M476 150V216')+h('resistor',174,476,150,'R₁')+
        h('resistor',174,476,216,'R₂')+meters(174,476,y,58)+nodes([174,216],[476,216]);
    }else{
      const parts=id==='rlc'?[
        ['resistor',174,274,'R'],['coil',274,376,'L'],['capacitor',376,476,'C']
      ]:id==='series'?[['resistor',174,325,'R₁'],['resistor',325,476,'R₂']]:[['resistor',174,476,'R']];
      const selected={r:0,l:1,c:2,r1:0,r2:1}[s.target];
      const measure=parts[selected];
      load=parts.map(([kind,x1,x2,name])=>h(kind,x1,x2,y,name)).join('')+
        (measure?meters(measure[1],measure[2],y,58):meters(174,476,y,58));
    }
    const title={ohm:'Sơ đồ mạch khảo sát định luật Ohm',series:'Sơ đồ mạch nối tiếp',
      parallel:'Sơ đồ mạch song song',rlc:'Sơ đồ đoạn mạch RLC nối tiếp'}[id];
    return sheet(title,trunk+load,described(s.on?'K đóng':'K mở',
      fmt(s.u,'V'),fmt(s.f,'Hz'),s.ma!==undefined?'I = '+fmt(s.ma,'mA'):'',
      s.volt!==undefined?'Vôn kế: '+fmt(s.volt,'V'):''));
  }

  function diodeLab(id,s) {
    const reverse=s.sign<0;
    const kind=id==='zener'?'zener':'diode';
    const diode=reverse?h(kind,455,315,140,'D'):h(kind,315,455,140,'D');
    // The wiper leads to K. Its arrow stops just short of the resistive track.
    const slider=path('M174 221H186V140M184 213l-10 8 10 8');
    const micro=id==='diode'&&reverse;
    const drawing=v('dc',84,279,54,'Nguồn')+path('M54 84H163V154M54 279H163V260')+
      v('resistor',154,260,163,'',{label:[143,197,'end']})+label(141,201,'100 Ω','end')+slider+
      key(186,256,140,s.on)+h(micro?'micro':'A',256,315,140)+diode+h('resistor',455,570,140,'10 Ω')+
      path('M570 140V279H163')+dot(163,279)+meters(315,455,140,48);
    return sheet(id==='zener'?'Sơ đồ khảo sát diode Zener':'Sơ đồ khảo sát diode',drawing,
      described(s.on?'K đóng':'K mở',reverse?'Phân cực ngược':'Phân cực thuận',
        'Uᴅ = '+fmt(s.v,'V'),'Iᴅ = '+fmt(s.i*(micro?1000:1),micro?'µA':'mA')));
  }

  function chargeLab(id,s) {
    const charge=[214,104],discharge=[214,246],pivot=[295,175];
    const on=s.stage==='charge'?charge:s.stage==='discharge'?discharge:[232,175];
    const mode=s.mode;
    const first=mode==='single'?'C':'C₁';
    let bank=v('capacitor',175,306,466,mode==='series'?'':first,{label:[487,246,'start']});
    if(mode==='series'){
      bank=v('capacitor',175,238,466,'C₁',{label:[487,212,'start']})+
        v('capacitor',238,306,466,'C₂',{label:[487,279,'start']});
    }
    if(mode==='parallel'){
      bank+=v('capacitor',175,306,548,'C₂',{label:[565,259,'start']})+nodes([548,175],[548,306]);
    }
    const content=v('dc',104,306,85,'6 V',{label:[55,210,'end']})+path('M85 104H214M214 246H159V306M85 306H623M295 175H321M435 175H623')+
      line(pivot,on)+nodes(charge,discharge,pivot,[159,306],[466,175],[466,306])+
      label(218,82,'Nạp')+label(219,274,'Xả')+label(285,146,'K')+
      h('resistor',321,435,175,'R')+bank+v('V',175,306,623);
    return sheet('Sơ đồ nạp và xả tụ điện',content,
      described({single:'Một tụ',series:'Hai tụ nối tiếp',parallel:'Hai tụ song song'}[mode],
        {charge:'Đang nạp',discharge:'Đang xả',hold:'Ngắt mạch'}[s.stage],s.resistance,'U bộ tụ = '+s.total),
      690,350);
  }

  function copperPlating(id,s) {
    const drawing=path('M105 259V78M273 78H330V130M462 130V78H555V259')+key(105,273,78,s.on)+
      h('dcPair',105,555,259,'Hai pin nối tiếp · 3 V',{label:[330,230]})+
      path('M287 130V202Q287 215 300 215H492Q505 215 505 202V130M320 130H340V179H320ZM452 130H472V179H452Z')+
      '<path d="M287 146H320M340 146H452M472 146H505" stroke-dasharray="5 5"/>'+
      label(330,61,'Đồng (+)')+label(462,61,'Inox (−)')+label(396,201,'CuSO₄');
    return sheet('Sơ đồ mạch mạ đồng lên inox',drawing,s.on?'K đóng · Có dòng điện qua dung dịch':'K mở · Mạch hở',650,293);
  }

  function bimetalThermostat(id,s) {
    const circuit=path('M120 82V230M530 82V230')+
      h('dc',320,120,82,'Pin')+h('lamp',320,530,82,'Đèn')+key(120,530,230,s.on,'K · Băng kép');
    return sheet('Sơ đồ mạch tự ngắt dùng băng kép',circuit,s.on?'K đóng · Đèn sáng':'K mở · Đèn tắt',650,283);
  }

  function rectifier(id,s) {
    if(s.mode===2){
      const a=[110,166],b=[410,166],p=[260,62],n=[260,270];
      const content=part('diode',a,p,'D₁',{label:[168,88]})+
        part('diode',b,p,'D₂',{label:[347,88]})+
        part('diode',n,a,'D₃',{label:[168,251]})+
        part('diode',n,b,'D₄',{label:[347,251]})+
        h('ac',110,260,166)+key(260,410,166,s.on,'')+label(335,203,'K')+nodes(a,b,p,n)+
        path('M260 62H658M260 270H658')+v('lamp',62,270,475,'Đ')+
        v('V',62,270,658)+nodes([475,62],[475,270])+label(282,50,'+')+label(280,294,'−')+
        (s.cap?v('capacitor',62,270,565,'C')+nodes([565,62],[565,270]):'');
      return sheet('Sơ đồ chỉnh lưu toàn chu kỳ bằng cầu diode',content,
        described('Cầu 4 diode',s.cap?'Tụ lọc '+fmt(s.capValue,'µF'):'Ngắt tụ lọc','U ra RMS = '+fmt(s.rms,'V')),704,327);
    }
    const x=86,y1=92,y2=266;
    const content=v('ac',y1,y2,x,'Nguồn AC')+key(x,250,y1,s.on)+
      (s.mode===1?h('diode',250,382,y1,'D'):path('M250 92H382'))+
      path('M382 92H598M86 266H598')+
      v('lamp',y1,y2,398,'Đ')+v('V',y1,y2,598)+nodes([398,y1],[398,y2])+
      (s.cap?v('capacitor',y1,y2,498,'C')+nodes([498,y1],[498,y2]):'');
    return sheet(s.mode===1?'Sơ đồ chỉnh lưu nửa chu kỳ':'Sơ đồ đèn mắc nguồn xoay chiều',content,
      described(s.on?'K đóng':'K mở',s.cap?'Tụ lọc '+fmt(s.capValue,'µF'):'Ngắt tụ lọc','U ra RMS = '+fmt(s.rms,'V')));
  }

  function logicLab(id,s) {
    const gate=s.gate;
    const box=gate==='AND'||gate==='NAND'?'M242 100H310a68 68 0 0 1 0 136H242Z':
      ['OR','NOR','XOR','XNOR'].includes(gate)?'M229 100Q330 94 379 168Q330 242 229 236Q268 168 229 100Z':
      'M242 115L363 168L242 221Z';
    const inverted=['NAND','NOR','XNOR','NOT'].includes(gate);
    const right=['NOT','BUF'].includes(gate)?363:gate==='AND'||gate==='NAND'?378:379;
    const xor=['XOR','XNOR'].includes(gate)?path('M214 100q39 68 0 136'):'';
    const enter=['OR','NOR','XOR','XNOR'].includes(gate)?s.unary?242:256:242;
    const output=inverted?`<circle cx="${right+8}" cy="168" r="8"/>`:'';
    const rows=s.unary?[['A',s.a,168]]:[['A',s.a,137],['B',s.b,198]];
    return sheet('Sơ đồ cổng logic '+gate,path(box)+xor+output+
      rows.map(([name,value,y])=>path(`M84 ${y}H${enter}`)+dot(84,y)+label(73,y+5,name+' = '+value,'end')).join('')+
      path(`M${right+(inverted?16:0)} 168H465`)+dot(465,168)+label(478,173,'Y = '+s.out,'start'),
      gate,552,305);
  }

  function batteryLab(id,s) {
    const vBranch=s.wiredV?meters(138,516,198,62):'';
    const drawing=path('M138 198V292M516 198V292')+vBranch+
      h('dc',138,298,198,'ℰ')+h('resistor',298,516,198,'r')+
      key(138,258,292,s.on)+h('A',258,372,292)+h('resistor',372,516,292,'R');
    return sheet('Sơ đồ khảo sát nguồn điện và điện trở trong',drawing,
      described(s.on?'K đóng':'K mở','R = '+fmt(s.resistance,'Ω'),
        s.wiredV?'U = '+fmt(s.volt,'V'):'Ngắt vôn kế','I = '+fmt(s.amps,'A')),650,340);
  }

  function conductLab(id,s) {
    const sample=['Kim loại','Nhựa','Gỗ khô','Thủy tinh','Không có mẫu'][s.sample];
    return sheet('Sơ đồ kiểm tra vật dẫn điện và cách điện',
      path('M100 134V283M550 134V283M374 134H550')+key(100,248,134,s.on)+
      h('lamp',248,374,134,'Đ')+meters(248,374,134,56)+
      h('dc',100,279,283,'Nguồn')+h(s.sample===4?'key':'sample',279,550,283,'Mẫu thử',{on:false}),
      described(sample,s.on?'K đóng':'K mở','U đèn = '+fmt(s.volt,'V')));
  }

  function basicLoop(title,top,bottom,info) {
    return sheet(title,path('M142 94V254M508 94V254')+top+bottom,info,650,316);
  }

  function transformer(id,s) {
    const left=286,right=356,x=100,z=545,t=89,b=253;
    const leftTurns=v('coil',b,t,left,'',{label:[244,179,'end']});
    const rightTurns=v('coil',t,b,right);
    return sheet('Sơ đồ máy biến áp',
      path('M100 89H286M100 253H286M356 253H545M356 89H416M520 89H545M307 117V225M322 117V225')+
      v('ac',t,b,x,'Nguồn AC')+leftTurns+rightTurns+
      key(416,520,t,s.loaded)+v('lamp',t,b,z,'Tải',{label:[518,177,'end']})+
      label(left,63,'N₁ = '+s.turns1)+label(right,287,'N₂ = '+s.turns2),
      described(s.loaded?'Thứ cấp có tải':'Thứ cấp không tải',fmt(s.u1,'V')&&'U₁ = '+fmt(s.u1,'V'),fmt(s.u2,'V')&&'U₂ = '+fmt(s.u2,'V')),650,330);
  }

  function threePhase(id,s) {
    const source=path('M62 67V267')+
      [67,167,267].map((y,i)=>h('ac',62,185,y,['A','B','C'][i])).join('')+nodes([62,167]);
    const load=s.delta?
      path('M185 67H460V91M185 167H300M185 267H562V246H530')+
      part('lamp',[300,167],[460,91])+part('lamp',[460,91],[530,246])+part('lamp',[530,246],[300,167])+
      nodes([460,91],[300,167],[530,246]):
      [67,167,267].map((y,i)=>h('lamp',185,480,y,'Đ'+(i+1))).join('')+
      path('M480 67V267M62 267V313H480V267')+nodes([480,167],[480,267])+label(276,304,'N');
    return sheet('Sơ đồ máy phát điện ba pha và tải',source+load,
      described(s.delta?'Tải mắc tam giác (Δ)':'Tải mắc hình sao (Y)',fmt(s.frequency,'Hz')),650,346);
  }

  function thermometer() {
    return sheet('Sơ đồ đo điện trở của NTC và PTC',
      path('M84 94V254M274 94V254M376 94V254M566 94V254')+
      h('ohm',84,274,94)+h('ohm',376,566,94)+h('thermistor',84,274,254,'NTC')+
      h('thermistor',376,566,254,'PTC'),'Hai ôm kế đo riêng hai điện trở nhiệt.',650,309);
  }

  function photoelectric(id,s) {
    const tube='<circle cx="325" cy="151" r="40"/>'+
      path('M142 151H286M286 151h25m0 -15v30M364 151h-28m-10 -14q20 14 0 28M364 151H508')+
      path('M382 82l-26 28m1 -11-1 11 11 -2M368 73l-27 29m1 -11-1 11 11 -2');
    const source=s.volt<0?h('dc',508,142,269,'Nguồn DC',{label:[325,236]}):h('dc',142,508,269,'Nguồn DC',{label:[325,236]});
    return sheet('Sơ đồ khảo sát dòng quang điện',
      tube+path('M142 151V269')+v('micro',151,269,508)+source+meters(252,398,151,48),
      described('U = '+fmt(s.volt,'V'),'I = '+fmt(s.amps,'µA')),650,320);
  }

  const partNames={dc:'U',ac:'U',resistor:'R',capacitor:'C',diode:'D',led:'LED',switch:'K',npn:'Q'};
  const builderPartName=item=>partNames[item.type]+item.id;
  function builderPart(item,from,to,startsAt,y,name=builderPartName(item)){
    const kind=item.type==='switch'?'key':item.type;
    return startsAt===item.nodes[0]?h(kind,from,to,y,name,{on:item.closed}):
      h(kind,to,from,y,name,{on:item.closed});
  }

  function simpleBuilder(s) {
    const sources=s.parts.filter(item=>item.type==='dc'||item.type==='ac');
    if(sources.length!==1||s.parts.some(item=>item.type==='npn'||item.nodes[0]===item.nodes[1]))return null;
    const source=sources[0], groups=new Map(), [positive,negative]=source.nodes;
    for(const item of s.parts){
      if(item===source)continue;
      const key=[...item.nodes].sort().join(' ');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(item);
    }
    let at=positive;
    const chain=[];
    while(at!==negative){
      const matches=[...groups].filter(([,items])=>items[0].nodes.includes(at));
      if(matches.length!==1)return null;
      const [link,items]=matches[0];
      if(items.length>4||chain.length>=5)return null;
      chain.push({at,items});
      at=items[0].nodes.find(node=>node!==at);
      groups.delete(link);
    }
    if(groups.size||!chain.length)return null;
    const endY=210+Math.max(...chain.map(step=>step.items.length))*54;
    const width=chain.length>3?750:650;
    const pad=80,end=width-pad,y=83,segment=(end-pad)/chain.length;
    let content=path(`M${pad} ${y}V${endY}M${end} ${y}V${endY}`)+
      builderPart(source,pad,end,positive,endY,fmt(source.value,source.type==='ac'?'V RMS':'V'));
    for(const [index,{at,items}] of chain.entries()){
      const a=pad+index*segment,b=a+segment;
      if(items.length===1){
        content+=builderPart(items[0],a,b,at,y);
        continue;
      }
      // Fan each parallel branch out from the two shared nodes.
      const last=y+(items.length-1)*54,edge=b-10,left=a+10;
      content+=path(`M${a} ${y}H${left}V${last}M${b} ${y}H${edge}V${last}`);
      for(const [j,item] of items.entries()){
        const row=y+j*54;
        content+=builderPart(item,left,edge,at,row)+nodes([left,row],[edge,row]);
      }
    }
    return sheet('Sơ đồ linh kiện trên breadboard',content,
      s.probe.length?'Que đo điện áp đang đặt trên breadboard.':'',width,endY+47);
  }

  function builder(id,s) {
    if(!s.parts.length)return sheet('Sơ đồ breadboard trống','','Thêm linh kiện trên breadboard để xem sơ đồ.',640,105);
    const simple=simpleBuilder(s);
    if(simple)return simple;
    const content=s.parts.map((item,index)=>{
      const x=index%2*300+150,y=Math.floor(index/2)*104+92;
      const name=builderPartName(item);
      if(item.type==='npn'){
        return `<g data-symbol="npn">${path(`M${x-63} ${y}h34m0 -22v44m0 -17 43 -28h44m-87 34 43 28h44m-53 -12 9 12-14 -1`)}</g>`+
          label(x-78,y+5,item.nodes[0],'end')+label(x+68,y-40,item.nodes[1],'start')+
          label(x+68,y+22,item.nodes[2],'start')+label(x-9,y-33,name);
      }
      return builderPart(item,x-65,x+65,item.nodes[0],y,name)+
        label(x-80,y+5,item.nodes[0],'end')+label(x+80,y+5,item.nodes[1],'start');
    }).join('');
    return sheet('Sơ đồ breadboard theo các nút nối',content,
      described('Các đầu có cùng tên nút được nối điện với nhau.',s.probe.length?'Que đo: '+s.probe.join(' và '):''),
      600,Math.ceil(s.parts.length/2)*104+25);
  }

  const recipes={
    ohm:resistorLab,series:resistorLab,parallel:resistorLab,rlc:resistorLab,
    diode:diodeLab,zener:diodeLab,capacitor:chargeLab,rectifierLab:rectifier,logic:logicLab,copperPlating,bimetalThermostat,
    battery:batteryLab,conductTest:conductLab,transformer,generatorThreePhase:threePhase,thermistor:thermometer,photoelectric,breadboard:builder,
    wireResistance:(id,s)=>basicLoop('Sơ đồ đo điện trở dây dẫn',h('resistor',142,508,94,'Dây điện trở'),
      h('ohm',142,508,254),described(fmt(s.length,'cm'),s.reading)),
    inductionLab:(id,s)=>basicLoop('Sơ đồ khảo sát cảm ứng điện từ',h('coil',142,508,94,'Cuộn dây'),
      h('galvanometer',142,508,254),described(fmt(s.turns,'vòng'),'I = '+fmt(s.current,'mA'))),
    generatorAC:()=>basicLoop('Sơ đồ máy phát xoay chiều',h('ac',142,508,94,'Máy phát AC'),h('V',142,508,254)),
    generatorDC:()=>basicLoop('Sơ đồ máy phát một chiều',h('generator',142,508,94,'Máy phát DC'),h('V',142,508,254)),
    magneticForce:(id,s)=>basicLoop('Sơ đồ xác định chiều lực từ',key(142,310,94,s.on)+h('sample',310,508,94,'Thanh đồng'),
      h('dc',s.direction<0?508:142,s.direction<0?142:508,254,'Nguồn DC'),described(s.on?'K đóng':'K mở',fmt(s.amps,'A'))),
    currentbalance:(id,s)=>basicLoop('Sơ đồ mạch của cân dòng điện',h('A',142,284,94)+h('sample',284,508,94,'Đoạn dây trong từ trường'),
      h('dc',s.amps<0?508:142,s.amps<0?142:508,254,'Nguồn DC'),fmt(Math.abs(s.amps),'A')),
    calorimetry:()=>basicLoop('Sơ đồ cấp điện cho nhiệt lượng kế',h('watt',142,295,94)+h('resistor',295,508,94,'Điện trở đốt nóng'),
      h('dc',142,508,254,'Nguồn DC'))
  };

  const style=`
    .circuit-schematic[hidden],.circuit-sheet-tabs[hidden],.circuit-sheet-hide{display:none!important}
    .circuit-schematic{box-sizing:border-box;background:#fcfbf6;border:1px solid #d9dce0;border-radius:14px;
      padding:8px 8px 12px;margin:0;color:#20282c;text-align:center;overflow:hidden}
    .circuit-schematic svg{display:block;width:min(100%,790px);height:auto;margin:auto;background:none}
    .circuit-schematic .sch-ink{fill:none;stroke:#263035;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}
    .circuit-schematic .sch-dot{fill:#263035;stroke:none}
    .circuit-schematic text{fill:#1d292f;stroke:none;font:600 17px system-ui,sans-serif}
    .circuit-schematic text.sch-meter{font-size:21px}
    .circuit-schematic .sch-note{margin:0 0 3px;padding:0 10px;font:600 13px/1.45 system-ui,sans-serif;color:#3f535f}
    #circuit-builder .builder-workbench{grid-template-rows:auto auto minmax(0,1fr)}
    #circuit-builder .builder-workbench:has(.circuit-schematic:not([hidden])){grid-template-rows:auto minmax(0,1fr)}
    .builder-workbench .circuit-schematic{overflow:auto;align-self:start;min-height:0;max-height:100%}
    .builder-workbench .circuit-sheet-tabs{padding:6px 8px 0}
    .circuit-sheet-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 7px}
    .circuit-sheet-tabs button{box-sizing:border-box;min-width:44px;min-height:44px;
      border-radius:10px;border:1px solid #c4d7f1;background:#f2f7fe;color:#2456a6;
      padding:6px 12px;font:600 13px system-ui,sans-serif;cursor:pointer}
    .circuit-sheet-tabs button[aria-pressed=true]{background:#dbeafe;border-color:#8eb3e2}
    .circuit-sheet-tabs button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
  `;

  function addStyle(doc) {
    if(doc.getElementById('lab-schematic-style'))return;
    const node=doc.createElement('style');
    node.id='lab-schematic-style';
    node.textContent=style;
    doc.head.append(node);
  }

  function create(doc) {
    addStyle(doc);
    const host=doc.createElement('figure');
    host.className='circuit-schematic';
    host.hidden=true;
    return host;
  }

  function render(host,id,state) {
    const recipe=recipes[id];
    if(!recipe)return;
    const signature=id+JSON.stringify(state);
    if(host.dataset.schematicKey===signature)return;
    host.dataset.schematicKey=signature;
    host.dataset.schematic=id;
    host.innerHTML=recipe(id,state);
  }

  function attach(original,id,read,options={}) {
    const doc=original.ownerDocument;
    const bar=doc.createElement('div');
    bar.className='circuit-sheet-tabs no-print';
    bar.dataset.circuitSheetFor=id;
    const host=create(doc);
    const show=visible=>{
      host.hidden=!visible;
      original.classList.toggle('circuit-sheet-hide',visible);
      for(const element of options.also?.()??[])element?.classList.toggle('circuit-sheet-hide',visible);
      for(const [index,button] of buttons.entries())button.setAttribute('aria-pressed',String(visible===(index===1)));
      if(visible)render(host,id,read());
    };
    const buttons=[options.label||'Thiết bị mô phỏng','Sơ đồ mạch'].map((name,i)=>{
      const button=doc.createElement('button');
      button.type='button';
      button.textContent=name;
      button.onclick=()=>show(i===1);
      bar.append(button);
      return button;
    });
    original.before(bar,host);
    show(false);
    return {
      bar,host,update(){
        if(host.hidden)return;
        for(const element of options.also?.()??[])element?.classList.add('circuit-sheet-hide');
        render(host,id,read());
      },
      destroy(){show(false);bar.remove();host.remove();}
    };
  }

  const visible=(doc,selector)=>{
    const node=doc.querySelector(selector);
    return node?.getClientRects().length?node:null;
  };
  function standalone(){
    const match=(id,original,read,options)=>original?{id,original,read,options}:null;
    const workspace=typeof portal!=='undefined'&&portal.stage==='workspace'&&portal.activeExp;
    const battery=workspace==='battery'&&document.getElementById('canvas-2d-wrap');
    if(battery){
      return match('battery',battery,()=>{
        const {I,U,E}=batteryCalc(),on=batState.closed&&batState.wired.series;
        return {wiredV:batState.wired.voltmeter,on,resistance:batState.resistance,amps:on?I:0,volt:batState.wired.voltmeter?(on?U:E):null};
      });
    }
    if(workspace==='calorimetry'){
      const svg=document.getElementById('cal-scene');
      return match('calorimetry',svg,()=>({}),{also:()=>[window.readLegacyCircuit3D?.()[2]?.r?.domElement.parentElement]});
    }
    if(visible(document,'#cb-app')){
      return match('currentbalance',document.getElementById('cb-webgl'),()=>({amps:cbValues().I}),
        {also:()=>[document.querySelector('#cb-webgl+svg')]});
    }
    if(visible(document,'#peDialog')){
      return match('photoelectric',document.querySelector('.pe-device>svg'),()=>({volt:Number(peEl('peU').textContent),amps:Number(peEl('peI').textContent)}));
    }
    if(visible(document,'#thermistor-lab[open]')){
      return match('thermistor',document.querySelector('.therm-scene'),()=>({}));
    }
    const frame=visible(document,'#khtn-screen')?.querySelector('iframe');
    const embedded=frame?.contentWindow?.readExtraCircuitSchematic?.();
    if(!embedded)return null;
    return match(embedded.id,frame.contentDocument.getElementById('drawing'),
      ()=>frame.contentWindow.readExtraCircuitSchematic()?.state??{},
      {also:()=>[frame.contentWindow.readGeneratorCircuit3D?.()?.host]});
  }

  let attached,active;
  function watch(){
    requestAnimationFrame(watch);
    const next=standalone();
    if(next?.id!==active?.id || next?.original!==active?.original){
      attached?.destroy();
      active=next;
      attached=next&&attach(next.original,next.id,next.read,next.options);
    }
    attached?.update();
  }

  window.circuitSchematic={create,render,attach};
  requestAnimationFrame(watch);
})();
