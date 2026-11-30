(() => {
  'use strict';

  const cradle = 'newtonCradle', coupled = 'pendulumResonance';
  const lab = $('lab'), svg = $('drawing'), sliders = $('sliders'), readout = $('readout');
  const previous = {draw,back,capture};
  const originalLabel = svg.getAttribute('aria-label');
  const number = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});
  const g = 9.81, lengthA = .7, mass = .12, diameter = .064, step = 1/720;
  const maxTime = 16;
  let state, frame = 0, playing = false, last = 0, remainder = 0;

  const style = document.createElement('style');
  style.textContent = `
    #lab[data-pendulum-lab] .surface{padding:6px;min-width:0}
    #lab[data-pendulum-lab] #drawing{display:block;width:100%;height:auto;max-height:76dvh;background:#10243a}
    .pendulum-actions{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:7px}
    .pendulum-actions button{min-width:44px;min-height:44px;padding:6px 9px;background:#ecf5ff;color:#193f67;border:1px solid #bbcee5}
    .pendulum-actions button[data-start],.pendulum-actions button[aria-pressed=true]{color:#fff;background:#1e6090;border-color:#1e6090}
    .pendulum-data{margin:0;font-size:14px}.pendulum-data div{display:flex;justify-content:space-between;gap:6px;padding:5px 0;border-bottom:1px solid #d9e5f1}
    .pendulum-data dd{margin:0;font-weight:700;text-align:right}
    @media(min-width:850px){#lab[data-pendulum-lab] .panel{grid-template-columns:minmax(0,1fr) minmax(245px,310px);gap:10px}}
  `;
  document.head.append(style);

  const isCradle = () => cur?.id === cradle;
  const active = () => isCradle() || cur?.id === coupled;
  const text = (x,y,label,size=18,fill='#d6e8f7') =>
    `<text x="${x}" y="${y}" fill="${fill}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${size}" font-weight="600">${label}</text>`;
  const line = (x1,y1,x2,y2,color,width=2) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

  function initialize() {
    const count = isCradle()?5:2;
    const displacement = -lengthA*Math.sin((isCradle()?vals.angle:14)*Math.PI/180);
    const lifted = isCradle()?vals.lifted:1;
    state={x:Array.from({length:count},(_,i)=>i<lifted?displacement:0),v:Array(count).fill(0),
      time:0,trace:[],peak:0};
    state.initial = energy();
  }

  function length(index) {
    return !isCradle() && index===1?vals.length:lengthA;
  }

  function energy() {
    const local = state.x.map((x,i)=>mass*(state.v[i]**2+g*x*x/length(i))/2);
    return local.reduce((a,b)=>a+b,0) +
      (isCradle()||!vals.linked?0:mass*.75*(state.x[0]-state.x[1])**2/2);
  }

  function integrate() {
    const k = !isCradle() && vals.linked ? .75 : 0;
    // Half updates on either side of the position step limit numerical energy drift.
    const halfKick = () => {
      const coupling = k*(state.x[1]-state.x[0]);
      state.x.forEach((x,i)=>{
        const acceleration = -g*x/length(i) + (i===0?coupling:i===1?-coupling:0);
        state.v[i]+=acceleration*step/2;
      });
    };
    halfKick();
    state.x.forEach((x,i)=>{state.x[i]=x+state.v[i]*step;});
    halfKick();
    if(isCradle()) {
      // Resolve neighboring equal-mass contacts in both directions along the row.
      for(let pass=0;pass<8;pass++) {
        for(let j=0;j<4;j++) {
          const i=pass%2?3-j:j;
          const overlap=state.x[i]-state.x[i+1];
          if(overlap<0)continue;
          const approach=state.v[i]-state.v[i+1];
          if(approach>1e-8) {
            const impulse=(1+vals.restitution)*approach/2;
            state.v[i]-=impulse;
            state.v[i+1]+=impulse;
          }
          state.x[i]-=overlap/2;
          state.x[i+1]+=overlap/2;
        }
      }
    } else {
      const received=mass*(state.v[1]**2+g*state.x[1]**2/length(1))/2;
      state.peak=Math.max(state.peak,received/state.initial);
    }
    state.time+=step;
  }

  function pendulumArt() {
    const scale = isCradle()?620:300;
    const originY = 116;
    const centers=state.x.map((x,i)=> {
      const anchor = isCradle()?433+i*diameter*scale:383+i*350;
      const cx=anchor+x*scale, cy=originY+Math.sqrt(Math.max(0,length(i)**2-x*x))*scale;
      return {anchor,cx,cy};
    });
    const spring = !isCradle() && vals.linked?(() => {
      const [a,b]=centers;
      return `<polyline points="${Array.from({length:41},(_,i)=>{
        const t=i/40;
        return `${a.cx+(b.cx-a.cx)*t},${a.cy+(b.cy-a.cy)*t+(i%2?5:-5)}`;
      }).join(' ')}" fill="none" stroke="#e9b86f" stroke-width="3"/>`;
    })():'';
    const equipment=centers.map(({anchor,cx,cy},i)=>
      line(anchor-9,originY,cx,cy,'#8fb0c9',2)+line(anchor+9,originY,cx,cy,'#bad4e8',2)+
      `<circle cx="${cx}" cy="${cy}" r="${isCradle()?diameter*scale/2:22}" fill="url(#pend-ball-${i%2})" stroke="#4e6980" stroke-width="1.2"/>`+
      (isCradle()?'':text(cx,cy+6,i?'B':'A',18,'#102334'))
    ).join('');
    return `<defs>
      <linearGradient id="pend-bg" x2="0" y2="1"><stop stop-color="#0b1c30"/><stop offset="1" stop-color="#213b52"/></linearGradient>
      <linearGradient id="pend-rack" x2="0" y2="1"><stop stop-color="#e6f2fa"/><stop offset=".32" stop-color="#879eb1"/><stop offset="1" stop-color="#3d566d"/></linearGradient>
      <radialGradient id="pend-ball-0" cx=".29" cy=".24" r=".79"><stop stop-color="#fff"/><stop offset=".35" stop-color="#a8c4d9"/><stop offset=".76" stop-color="#4d718d"/><stop offset="1" stop-color="#9cb4c7"/></radialGradient>
      <radialGradient id="pend-ball-1" cx=".30" cy=".25" r=".80"><stop stop-color="#fff"/><stop offset=".39" stop-color="#9cc5dc"/><stop offset=".79" stop-color="#456885"/><stop offset="1" stop-color="#aac0cf"/></radialGradient>
      </defs><rect width="1120" height="690" rx="14" fill="url(#pend-bg)"/>
      <ellipse cx="560" cy="624" rx="444" ry="30" fill="#081421" opacity=".52"/>
      <rect x="139" y="605" width="842" height="27" rx="12" fill="#617c90" stroke="#92adbe"/>
      <rect x="170" y="83" width="20" height="530" rx="9" fill="url(#pend-rack)"/>
      <rect x="930" y="83" width="20" height="530" rx="9" fill="url(#pend-rack)"/>
      <rect x="145" y="78" width="830" height="36" rx="11" fill="url(#pend-rack)"/>
      ${text(560,51,isCradle()?'Va chạm và truyền động lượng':'Truyền năng lượng giữa hai con lắc',24)}
      ${spring}${equipment}${isCradle()?
        text(560,667,number.format(state.time)+' s',18,'#b6dffc'):plot()}`;
  }

  function plot() {
    const width=667,left=226,mid=561;
    const lastTime=Math.max(6,state.time), firstTime=lastTime-6;
    const traces=state.trace.filter(sample=>sample[0]>=firstTime);
    const lines = ['#7ad5ff','#f7bc72'].map((color,i)=>
      `<polyline points="${traces.map(row=>`${left+width*(row[0]-firstTime)/6},${mid-row[i+1]*197}`).join(' ')}"
          fill="none" stroke="${color}" stroke-width="2.5"/>`).join('');
    return `<rect x="205" y="501" width="708" height="102" rx="12" fill="#0b1b2b" stroke="#577389"/>
      ${line(left,mid,left+width,mid,'#4e6e87')}${lines}
      ${text(304,526,'Li độ (m)',15)}${text(736,526,'A',16,'#7ad5ff')}${text(784,526,'B',16,'#f7bc72')}
      ${text(left+22,591,number.format(firstTime)+' s',13)}${text(left+width-20,591,number.format(lastTime)+' s',13)}`;
  }

  function render() {
    const rows=[['Thời gian',number.format(state.time)+' s']];
    if(isCradle()){
      rows.push(['Số bi được thả',vals.lifted],['Vận tốc bi đầu',number.format(state.v[0])+' m/s'],
        ['Vận tốc bi cuối',number.format(state.v[4])+' m/s'],
        ['Cơ năng còn lại',number.format(100*energy()/state.initial)+' %']);
    }else{
      const periods=[lengthA,vals.length].map(l=>2*Math.PI*Math.sqrt(l/g));
      rows.push(['Chu kỳ riêng A',number.format(periods[0])+' s'],['Chu kỳ riêng B',number.format(periods[1])+' s'],
        ['Liên kết',vals.linked?'Có':'Không'],
        ['Năng lượng lớn nhất B nhận',number.format(100*state.peak)+' %']);
    }
    readout.innerHTML='<dl class="pendulum-data">'+rows.map(([key,value])=>`<div><dt>${key}</dt> <dd>${value}</dd></div>`).join('')+'</dl>';
    svg.innerHTML=pendulumArt();
  }

  function tick(now) {
    if(!last)last=now;
    remainder+=Math.min(.05,(now-last)/1000);
    last=now;
    while(remainder>=step){integrate();remainder-=step;}
    if(!isCradle()){
      state.trace.push([state.time,...state.x]);
      if(state.trace.length>550)state.trace.shift();
    }
    render();
    if(state.time<maxTime)frame=requestAnimationFrame(tick);
    else stop();
  }

  function stop() {
    cancelAnimationFrame(frame);
    playing=false;
    last=0;
    const button=sliders.querySelector('[data-pause]');
    if(button)button.textContent='Tiếp tục';
  }

  function reset() {
    stop();
    remainder=0;
    initialize();
    render();
  }

  function start() {
    if(playing)return;
    if(state.time>=maxTime)reset();
    playing=true;
    sliders.querySelector('[data-pause]').textContent='Tạm dừng';
    frame=requestAnimationFrame(tick);
  }

  function controls() {
    const bar=document.createElement('div');
    bar.className='pendulum-actions';
    bar.innerHTML=`<button type="button" data-start>${isCradle()?'Thả bi':'Thả con lắc A'}</button>
      <button type="button" data-pause>Tạm dừng</button><button type="button" data-reset>Đặt lại</button>
      ${isCradle()?'<button type="button" data-lift="1">Một bi</button><button type="button" data-lift="2">Hai bi</button>':
      '<button type="button" data-link aria-pressed="true">Có liên kết</button><button type="button" data-match>Cùng chiều dài</button>'}`;
    sliders.prepend(bar);
    bar.querySelector('[data-start]').onclick=()=>{reset();start();};
    bar.querySelector('[data-reset]').onclick=reset;
    bar.querySelector('[data-pause]').onclick=()=>{if(playing)stop();else start();};
    bar.querySelectorAll('[data-lift]').forEach(button=>button.onclick=()=>{
      vals.lifted=Number(button.dataset.lift);draw();
    });
    const link=bar.querySelector('[data-link]');
    if(link)link.onclick=()=>{vals.linked=!vals.linked;draw();};
    const match=bar.querySelector('[data-match]');
    if(match)match.onclick=()=>{vals.length=lengthA;$('s_length').value=lengthA;draw();};
    for(const [label,key] of cur.controls)$('s_'+key).setAttribute('aria-label',label);
  }

  function clean() {
    if(!lab.hasAttribute('data-pendulum-lab'))return;
    stop();
    lab.removeAttribute('data-pendulum-lab');
    delete lab.dataset.labReportId;
    svg.setAttribute('viewBox','0 0 640 420');
    if(originalLabel===null)svg.removeAttribute('aria-label');
    else svg.setAttribute('aria-label',originalLabel);
  }

  window.draw=function(){
    if(!active()){clean();return previous.draw.apply(this,arguments);}
    if(lab.dataset.pendulumLab!==cur.id){
      lab.dataset.pendulumLab=cur.id;
      lab.dataset.labReportId=cur.id;
      svg.setAttribute('viewBox','0 0 1120 690');
      svg.setAttribute('aria-label',cur.name);
      svg.onclick=svg.onpointerdown=svg.onpointermove=svg.onpointerup=svg.onpointercancel=svg.onwheel=null;
      vals.lifted=1;
      vals.linked=true;
      controls();
      $('hint').textContent=isCradle()
        ?'Nâng một hoặc hai bi rồi thả. So sánh bi bật ở đầu đối diện và thử hạ hệ số đàn hồi.'
        :'So sánh lúc hai dây cùng chiều dài và lúc thay đổi chiều dài B. A ban đầu được kéo lệch, B đứng yên.';
    }
    for(const [,key,,,,unit] of cur.controls)$('v_'+key).textContent=number.format(vals[key])+unit;
    for(const button of sliders.querySelectorAll('[data-lift]'))button.setAttribute('aria-pressed',Number(button.dataset.lift)===vals.lifted);
    const link=sliders.querySelector('[data-link]');
    if(link){link.setAttribute('aria-pressed',vals.linked);link.textContent=vals.linked?'Có liên kết':'Bỏ liên kết';}
    reset();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(!active())return previous.capture.apply(this,arguments);
    if(!state.time)return;
    const settings=cur.controls.map(([label,key,,,,unit])=>label+': '+number.format(vals[key])+unit);
    history.push([...settings,...[...readout.querySelectorAll('dl div')].map(row=>row.textContent.trim())].join(' · '));
    showHistory();
  };
})();
