(() => {
  'use strict';

  const seasonId='seasons', skyId='starSky';
  const lab=$('lab'), svg=$('drawing'), sliders=$('sliders'), readout=$('readout');
  const previous={draw,back,capture};
  const originalLabel=svg.getAttribute('aria-label');
  const degree=Math.PI/180, turn=2*Math.PI, obliquity=23.44;
  const number=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
  const formatDate=new Intl.DateTimeFormat('vi-VN',{day:'numeric',month:'numeric',timeZone:'UTC'});
  const date=day=>formatDate.format(new Date(Date.UTC(2025,0,day)));
  const time=minute=>`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
  const mod=(n,d)=>((n%d)+d)%d;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const directions=['Bắc','Đông','Nam','Tây'];
  const compass=['Bắc','Đông Bắc','Đông','Đông Nam','Nam','Tây Nam','Tây','Tây Bắc'];
  const locations=[['Hà Nội',21],['TP.HCM',10.8],['Xích đạo',0],['Sydney',-33.9]];
  const markers=[['Xuân phân',79,'Xuân','Thu'],['Hạ chí',172,'Hạ','Đông'],['Thu phân',266,'Thu','Xuân'],['Đông chí',355,'Đông','Hạ']];
  let frame=0, last=0, progress=0, running=false;
  const isSeason=()=>cur?.id===seasonId;
  const active=()=>isSeason()||cur?.id===skyId;

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-astronomy-lab] .surface {padding:6px;min-width:0}
    #lab[data-astronomy-lab] #drawing {display:block;width:100%;height:auto;max-height:76dvh;background:#111e31}
    .astro-choices {display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}
    .astro-choices button {min-width:44px;min-height:44px;padding:6px 8px;background:#edf5ff;color:#244667;border:1px solid #c1d3e7}
    .astro-choices button[aria-pressed=true] {background:#14656a;color:#fff;border-color:#14656a}
    .astro-opt {display:flex!important;align-items:center;gap:7px;min-height:44px;cursor:pointer;margin:1px 0!important}
    .astro-opt input {width:22px;height:22px}
    .astro-data {margin:0;font-size:14px}.astro-data div{display:flex;justify-content:space-between;gap:7px;padding:5px 0;border-bottom:1px solid #dae6f2}
    .astro-data dd {margin:0;text-align:right;font-weight:700}
    @media(min-width:850px){#lab[data-astronomy-lab] .panel{grid-template-columns:minmax(0,1fr) minmax(255px,315px);gap:10px}}
  `;
  document.head.append(style);

  const text=(x,y,value,size=17,color='#d5e4f2',align='middle')=>
    `<text x="${x}" y="${y}" fill="${color}" font-family="Arial,sans-serif" text-anchor="${align}" font-size="${size}" font-weight="600">${value}</text>`;
  const path=(d,stroke,width=1,extra='')=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  const segment=(a,b,stroke,width=1,extra='')=>path(`M${a.join(' ')}L${b.join(' ')}`,stroke,width,extra);
  const point=(x,y,r,color,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${extra}/>`;
  const card=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#14263a" stroke="#39516b" rx="13"/>`;
  const background=`<linearGradient id="ast-background" x2="0" y2="1"><stop stop-color="#081020"/><stop offset="1" stop-color="#1c2c47"/></linearGradient>`;

  function solarLongitude(day) {
    const ordered=[79,172,266,355,444];
    const date=day<79?day+365:day;
    const season=ordered.findIndex((end,i)=>i>0&&date<end)-1;
    return (season+(date-ordered[season])/(ordered[season+1]-ordered[season]))*Math.PI/2;
  }

  function seasonModel() {
    const longitude=solarLongitude(vals.day);
    const sine=Math.sin(longitude);
    const declination=Math.abs(sine)<1e-12?0:Math.asin(Math.sin(obliquity*degree)*sine);
    const slope=-Math.tan(vals.latitude*degree)*Math.tan(declination);
    const daylight=24*Math.acos(clamp(slope,-1,1))/Math.PI;
    const noon=90-Math.abs(vals.latitude-declination/degree);
    const index=Math.floor(longitude/(Math.PI/2)+1e-8)%4;
    return {longitude,declination,daylight,noon,index};
  }

  const orbit=lambda=>[391-280*Math.sin(lambda),346-188*Math.cos(lambda)];

  function planet(x,y,r,sunDirection,selected) {
    const outline=selected?'#c9ebff':'#7895bb';
    return `<g transform="translate(${x} ${y}) scale(${r/30})" opacity="${selected?1:.74}">
      ${point(0,0,30,'url(#ast-ocean)',`stroke="${outline}" stroke-width="1.2"`)}
      <path d="M-23-8-17-20-5-23 4-16-1-9-9-7-11 3-20-1zM0 2 6 0 18 6 16 15 7 23 3 12zM11-16 23-14 27-5 20-4 14-9z" fill="#76b49d"/>
      <path d="M0-30A30 30 0 0 0 0 30Z" fill="#071629" opacity=".76" transform="rotate(${sunDirection})"/>
      <path d="M-16 36L16-36" fill="none" stroke="#d5ecff" stroke-width="1.4"/>
      ${text(20,-36,'B',9,'#c4e4f9')}
      </g>`;
  }

  function seasonArt(value) {
    const [x,y]=orbit(value.longitude);
    const towardsSun=(px,py)=>Math.atan2(346-py,391-px)/degree;
    const stations=markers.map(([name,day],i)=>{
      const [px,py]=orbit(i*Math.PI/2);
      const yLabel=py+(i===0?-55:i===2?74:60);
      return planet(px,py,27,towardsSun(px,py),false)+text(px,yLabel,name+' · '+date(day),15,'#9db7d0');
    }).join('');
    const daylightWidth=278*value.daylight/24;
    const horizon=[818,373];
    const noonAngle=value.noon*degree;
    const sun=[horizon[0]+84*Math.cos(noonAngle),horizon[1]-84*Math.sin(noonAngle)];
    return `<defs>${background}
      <radialGradient id="ast-sun"><stop stop-color="#fff8c4"/><stop offset=".65" stop-color="#ffc56b"/><stop offset="1" stop-color="#ee8a3b"/></radialGradient>
      <radialGradient id="ast-halo"><stop stop-color="#ffcb70" stop-opacity=".52"/><stop offset="1" stop-color="#ffc567" stop-opacity="0"/></radialGradient>
      <radialGradient id="ast-ocean" cx=".30" cy=".25"><stop stop-color="#80d3f9"/><stop offset=".59" stop-color="#367eb8"/><stop offset="1" stop-color="#133e6c"/></radialGradient>
      </defs><rect width="1120" height="690" fill="url(#ast-background)"/>
      ${text(390,60,'Trái Đất chuyển động quanh Mặt Trời',24)}
      <ellipse cx="391" cy="346" rx="280" ry="188" fill="none" stroke="#576f88" stroke-width="1.8" stroke-dasharray="6 6"/>
      ${stations}
      ${point(391,346,103,'url(#ast-halo)')}${point(391,346,51,'url(#ast-sun)')}
      ${text(391,431,'Mặt Trời',17,'#ffcf83')}
      ${segment([391,346],[x,y],'#ffcc79',2,'opacity=".65" stroke-dasharray="6 6"')}
      ${point(x,y,39,'none','stroke="#f5c56f" stroke-width="2.4"')}
      ${planet(x,y,33,towardsSun(x,y),true)}
      ${text(389,640,'Trục nghiêng 23,44° và giữ gần như cùng hướng',17,'#b6cce0')}
      ${card(734,123,344,431)}
      ${text(906,165,date(vals.day)+' · Vĩ độ '+number.format(vals.latitude)+'°',21,'#f6d398')}
      ${text(906,214,'Bán cầu Bắc: '+markers[value.index][2],19)}
      ${text(906,249,'Bán cầu Nam: '+markers[value.index][3],19)}
      ${segment([785,373],[1024,373],'#7890a7',2)}
      ${segment(horizon,sun,'#f8c46e',3,value.noon<0?'stroke-dasharray="4 4"':'')}
      ${point(sun[0],sun[1],8,'#ffc974')}
      ${text(906,407,'Độ cao giữa trưa: '+number.format(value.noon)+'°',16,'#f6d398')}
      <rect x="767" y="452" width="278" height="18" rx="8" fill="#314c76"/>
      <rect x="767" y="452" width="${daylightWidth}" height="18" rx="8" fill="#ffca70"/>
      ${text(906,506,'Ngày '+number.format(value.daylight)+' giờ · Đêm '+number.format(24-value.daylight)+' giờ',16)}
    `;
  }

  // Approximate equatorial coordinates: right ascension (hours), declination (degrees), magnitude.
  const constellations=[
    ['Gấu Lớn',[['Dubhe',11.062,61.75,1.8],['Merak',11.03,56.38,2.4],['Phecda',11.897,53.69,2.4],['Megrez',12.257,57.03,3.3],['Alioth',12.9,55.96,1.8],['Mizar',13.399,54.93,2.2],['Alkaid',13.792,49.31,1.9]],[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]]],
    ['Gấu Nhỏ',[['Sao Bắc Cực',2.53,89.26,2],['Yildun',17.537,86.59,4.3],['ε UMi',16.766,82.04,4.2],['ζ UMi',15.735,77.79,4.3],['Kochab',14.845,74.16,2.1],['Pherkad',15.345,71.83,3.0],['η UMi',16.292,75.76,4.9]],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]],
    ['Tiên Hậu',[['Caph',.153,59.15,2.3],['Schedar',.675,56.54,2.2],['Navi',.945,60.72,2.1],['Ruchbah',1.43,60.24,2.7],['Segin',1.907,63.67,3.4]],[[0,1],[1,2],[2,3],[3,4]]],
    ['Thợ Săn',[['Betelgeuse',5.919,7.41,.5],['Bellatrix',5.419,6.35,1.6],['Alnitak',5.679,-1.94,1.8],['Alnilam',5.603,-1.2,1.7],['Mintaka',5.533,-.30,2.2],['Saiph',5.796,-9.67,2.1],['Rigel',5.242,-8.2,.13]],[[0,2],[2,3],[3,4],[4,1],[0,1],[2,5],[4,6],[5,6]]],
    ['Nam Thập Tự',[['Acrux',12.443,-63.10,.8],['Mimosa',12.795,-59.69,1.25],['Gacrux',12.519,-57.11,1.63],['Imai',12.252,-58.75,2.8]],[[0,2],[1,3]]],
    ['Bọ Cạp',[['Dschubba',16.006,-22.62,2.3],['Antares',16.49,-26.43,1.0],['Alniyat',16.353,-25.59,2.9],['Larawag',16.837,-34.29,2.3],['Sargas',17.622,-42.99,1.9],['Lesath',17.513,-37.30,2.7],['Shaula',17.56,-37.10,1.6]],[[0,2],[2,1],[1,3],[3,4],[4,5],[5,6]]],
    ['Thiên Nga',[['Deneb',20.691,45.28,1.25],['Sadr',20.371,40.26,2.2],['Albireo',19.512,27.96,3.1],['Gienah',20.77,33.97,2.5],['Fawaris',19.75,45.13,2.9]],[[0,1],[1,2],[1,3],[1,4]]]
  ];
  const bright=[['Sirius',6.752,-16.72,-1.46],['Canopus',6.399,-52.70,-.74],['Vega',18.615,38.78,.03],
    ['Altair',19.846,8.87,.77],['Arcturus',14.261,19.18,-.05],['Capella',5.278,46.0,.08],
    ['Chân Nam Môn',14.66,-60.84,-.27],['Hadar',14.064,-60.37,.61],['Spica',13.42,-11.16,.98],
    ['Fomalhaut',22.961,-29.62,1.16],['Aldebaran',4.598,16.51,.85],['Procyon',7.655,5.22,.34]];
  const named=constellations.flatMap(([,stars])=>stars).concat(bright);
  const faint=Array.from({length:690},(_,i)=>{
    const phi=i*2.3999632297;
    return ['',mod(phi/turn,1)*24,Math.asin((2*i+1)/690-1)/degree,4.1+1.9*mod(i*.618034,1)];
  });
  const highlights=new Set(['Sao Bắc Cực','Sirius','Canopus','Vega','Antares','Arcturus','Betelgeuse','Capella']);
  const skyY=(offset,altitude)=>522-5.2*altitude-73*(offset/100)**2;
  const siderealHours=minute=>mod(6.64+(vals.day-1)*.0657098+minute/60*1.0027379,24);

  function horizontal(star,minute) {
    const [,ra,declination]=star;
    const lat=vals.latitude*degree, dec=declination*degree;
    const hour=(siderealHours(minute)-ra)*15*degree;
    const east=-Math.cos(dec)*Math.sin(hour);
    const north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(hour);
    const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour);
    return [mod(Math.atan2(east,north)/degree,360),Math.asin(clamp(up,-1,1))/degree];
  }

  function screenPosition(star,minute) {
    const [azimuth,altitude]=horizontal(star,minute);
    const offset=mod(azimuth-vals.bearing*90+180,360)-180;
    return {x:560+offset*5.6,y:skyY(offset,altitude),azimuth,altitude,offset,
      visible:Math.abs(offset)<=100 && altitude>=0};
  }

  function skyTrace(star) {
    let drawing='', connected=false;
    for(let i=0;i<=24;i++){
      const p=screenPosition(star,vals.minute-180+180*i/24);
      if(!p.visible){connected=false;continue;}
      drawing+=(connected?'L':'M')+`${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      connected=true;
    }
    return path(drawing,'#9eb9db',1.25,'opacity=".48"');
  }

  function skyArt(polaris) {
    const horizon=Array.from({length:29},(_,i)=>{
      const offset=-100+200*i/28;
      return `${(560+offset*5.6).toFixed(1)} ${skyY(offset,0).toFixed(1)}`;
    }).join('L');
    const skyShape=`M0 0H1120V449L${horizon.split('L').reverse().join('L')}Z`;
    const plot=named.map(star=>[star,screenPosition(star,vals.minute)]);
    const lines=constellations.map(([name,stars,edges])=>{
      const positions=stars.map(star=>screenPosition(star,vals.minute));
      const visible=positions.filter(p=>p.visible);
      return (vals.lines?edges.map(([a,b])=>positions[a].visible&&positions[b].visible
        ?segment([positions[a].x,positions[a].y],[positions[b].x,positions[b].y],'#82a9d7',1.5,'opacity=".62"'):'').join(''):'')+
        (vals.names&&visible.length>=3?text(visible.reduce((s,p)=>s+p.x,0)/visible.length,
          Math.max(29,Math.min(...visible.map(p=>p.y))-14),name,17,'#9ec9f3'):'');
    }).join('');
    const grid=vals.grid?Array.from({length:7},(_,i)=>{
      const offset=(i-3)*30;
      return segment([560+offset*5.6,55],[560+offset*5.6,skyY(offset,0)],'#345673',1,'stroke-dasharray="4 5"');
    }).join('')+[15,30,45,60,75].map(alt=>{
      return path(`M0 ${skyY(-100,alt)}Q560 ${skyY(100,alt)+146} 1120 ${skyY(100,alt)}`,'#345673',1,'stroke-dasharray="4 5"')+
        text(38,skyY(-92,alt)-7,alt+'°',12,'#7394b7');
    }).join(''):'';
    const allStars=faint.map(star=>[star,screenPosition(star,vals.minute)]).concat(plot);
    const starArt=allStars.map(([star,p])=>{
      if(!p.visible)return '';
      const magnitude=star[3];
      const radius=clamp(3.3-.52*magnitude,.65,4.1);
      const tint=['Antares','Betelgeuse','Aldebaran'].includes(star[0])?'#ffd0a0':'#ecf5ff';
      const halo=magnitude<2.2?point(p.x,p.y,radius*4,'url(#ast-star-halo)'):'';
      const label=vals.names&&highlights.has(star[0])?text(p.x+10,p.y+5,star[0],13,'#e0eafa','start'):'';
      return halo+point(p.x,p.y,radius,tint,`opacity="${clamp(1.1-.12*magnitude,.31,1)}"`)+label;
    }).join('');
    return `<defs>${background}<radialGradient id="ast-star-halo"><stop stop-color="#b9d4ff" stop-opacity=".42"/><stop offset="1" stop-color="#b9d4ff" stop-opacity="0"/></radialGradient>
      <clipPath id="ast-sky-clip"><path d="${skyShape}"/></clipPath></defs>
      <rect width="1120" height="690" fill="url(#ast-background)"/>
      <g clip-path="url(#ast-sky-clip)">${grid}${vals.trails?named.map(skyTrace).join(''):''}${lines}${starArt}</g>
      <path d="M0 449L${horizon}V690H0Z" fill="#080e17"/>
      ${path('M'+horizon,'#4b6581',1.8)}
      ${[-1,0,1].map(delta=>text(560+delta*252,558,compass[mod(vals.bearing*2+delta,8)],delta?18:25,delta?'#879eb8':'#ffd284')).join('')}
      ${card(33,580,321,78)}
      ${text(54,608,date(vals.day)+' · '+time(vals.minute)+' · Vĩ độ '+number.format(vals.latitude)+'°',16,'#d1e5f4','start')}
      ${text(54,636,'Sao Bắc Cực: '+number.format(polaris.altitude)+'°',16,'#8dcaf0','start')}`;
  }

  function render() {
    const rows=[];
    if(isSeason()){
      const value=seasonModel();
      rows.push(['Ngày mô phỏng',date(vals.day)],['Vĩ độ',number.format(vals.latitude)+'°'],
        ['Bán cầu Bắc',markers[value.index][2]],['Bán cầu Nam',markers[value.index][3]],
        ['Xích vĩ Mặt Trời',number.format(value.declination/degree)+'°'],
        ['Độ cao lúc giữa trưa',number.format(value.noon)+'°'],
        ['Độ dài ngày',number.format(value.daylight)+' giờ'],['Độ dài đêm',number.format(24-value.daylight)+' giờ']);
      svg.innerHTML=seasonArt(value);
    }else{
      const polaris=screenPosition(constellations[1][1][0],vals.minute);
      rows.push(['Hướng nhìn',directions[vals.bearing]],['Vĩ độ',number.format(vals.latitude)+'°'],
        ['Ngày · giờ địa phương',date(vals.day)+' · '+time(vals.minute)],
        ['Giờ sao địa phương',time(Math.floor(siderealHours(vals.minute)*60))],
        ['Độ cao thiên cực Bắc',number.format(vals.latitude)+'°'],
        ['Độ cao sao Bắc Cực',number.format(polaris.altitude)+'°'],
        ['Vệt sao',vals.trails?'Phơi sáng 3 giờ':'Tắt']);
      svg.innerHTML=skyArt(polaris);
    }
    $('v_day').textContent=date(vals.day);
    $('v_latitude').textContent=number.format(vals.latitude)+'°';
    if(!isSeason())$('v_minute').textContent=time(vals.minute);
    readout.innerHTML='<dl class="astro-data">'+rows.map(([key,value])=>`<div><dt>${key}</dt> <dd>${value}</dd></div>`).join('')+'</dl>';
    for(const button of sliders.querySelectorAll('[data-astro-key]')){
      button.setAttribute('aria-pressed',vals[button.dataset.astroKey]===Number(button.dataset.value));
    }
  }

  function animation(now) {
    if(!last)last=now;
    progress+=Math.min(60,now-last)*(isSeason()?.027:.095);
    last=now;
    const n=Math.floor(progress);
    if(n){
      progress-=n;
      if(isSeason()){vals.day=mod(vals.day-1+n,365)+1;$('s_day').value=vals.day;}
      else{
        const minute=vals.minute+n;
        if(minute>=1440){vals.day=mod(vals.day,365)+1;$('s_day').value=vals.day;}
        vals.minute=mod(minute,1440);
        $('s_minute').value=vals.minute;
      }
      render();
    }
    frame=requestAnimationFrame(animation);
  }

  function stop() {
    cancelAnimationFrame(frame);
    running=false;
    last=0;
    progress=0;
    const button=sliders.querySelector('[data-astro-run]');
    if(button)button.setAttribute('aria-pressed','false');
  }

  function controls() {
    const section=document.createElement('div');
    const choices=(group,key,items)=>`<div class="astro-choices" role="group" aria-label="${group}">
      ${items.map(([label,value])=>`<button type="button" data-astro-key="${key}" data-value="${value}">${label}</button>`).join('')}</div>`;
    section.innerHTML=(isSeason()?
      choices('Các mốc mùa','day',markers.map(([label,day])=>[label,day])):
      choices('Hướng nhìn','bearing',directions.map((label,i)=>[label,i]))+
      choices('Vị trí quan sát','latitude',locations))+
      '<div class="astro-choices"><button type="button" data-astro-run aria-pressed="false">'+
      (isSeason()?'Chạy qua các mùa':'Cho bầu trời quay')+'</button></div>'+
      (isSeason()?'':[['lines','Nét chòm sao'],['names','Tên sao và chòm sao'],['trails','Vệt sao (3 giờ)'],['grid','Lưới độ cao – phương vị']]
        .map(([key,label])=>`<label class="astro-opt"><input type="checkbox" data-astro-option="${key}" ${vals[key]?'checked':''}>${label}</label>`).join(''));
    sliders.prepend(section);
    for(const [label,key] of cur.controls)$('s_'+key).setAttribute('aria-label',label);
    section.addEventListener('click',event=>{
      const key=event.target.dataset.astroKey;
      if(key){
        vals[key]=Number(event.target.dataset.value);
        const range=$('s_'+key);
        if(range)range.value=vals[key];
        render();
      }
      if(event.target.hasAttribute('data-astro-run')){
        if(running)stop();
        else{
          running=true;
          event.target.setAttribute('aria-pressed','true');
          frame=requestAnimationFrame(animation);
        }
      }
    });
    section.addEventListener('change',event=>{
      const key=event.target.dataset.astroOption;
      if(key){vals[key]=event.target.checked;render();}
    });
  }

  function clean() {
    if(!lab.hasAttribute('data-astronomy-lab'))return;
    stop();
    lab.removeAttribute('data-astronomy-lab');
    delete lab.dataset.labReportId;
    svg.setAttribute('viewBox','0 0 640 420');
    if(originalLabel===null)svg.removeAttribute('aria-label');
    else svg.setAttribute('aria-label',originalLabel);
  }

  window.draw=function(){
    if(!active()){clean();return previous.draw.apply(this,arguments);}
    if(lab.dataset.astronomyLab!==cur.id){
      lab.dataset.astronomyLab=cur.id;
      lab.dataset.labReportId=cur.id;
      svg.setAttribute('viewBox','0 0 1120 690');
      svg.setAttribute('aria-label',cur.name);
      svg.onclick=svg.onpointerdown=svg.onpointermove=svg.onpointerup=svg.onpointercancel=svg.onwheel=null;
      Object.assign(vals,{bearing:0,lines:true,names:true,trails:false,grid:false});
      controls();
      $('hint').textContent=isSeason()
        ?'So sánh độ dài ngày ở hai vĩ độ đối xứng. Mô hình dùng quỹ đạo tròn và độ dài ngày hình học.'
        :'Nhìn Bắc và bật vệt sao để tìm thiên cực Bắc. Giờ và tọa độ sao sáng là giá trị gần đúng. Nền sao mờ dùng để minh họa.';
    }
    render();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(!active())return previous.capture.apply(this,arguments);
    history.push([...readout.querySelectorAll('dl div')].map(row=>row.textContent.trim()).join(' · '));
    showHistory();
  };
})();
