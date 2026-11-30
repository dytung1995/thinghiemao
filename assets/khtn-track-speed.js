(() => {
  'use strict';

  const id = 'trackSpeed';
  const lab = $('lab'), scene = $('drawing'), sliders = $('sliders'), readout = $('readout');
  const record = lab.querySelector('button[onclick="capture()"]');
  const previous = {draw,back,capture};
  const previousLabel = scene.getAttribute('aria-label');
  const decimal = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
  const digits = new Intl.NumberFormat('vi-VN',{minimumFractionDigits:3,maximumFractionDigits:3});
  const trackLength = 140, releaseMark = 16, endMark = 136;
  const gateNames = ['A','B'], accents = ['#1679a3','#9c501a'];
  let run, frame = 0, previousTime = null, mounted = false;
  let viewport, model;
  const resize = new ResizeObserver(()=>{
    if(mounted && run) renderModel();
  });

  const style = document.createElement('style');
  style.textContent = `
    #lab[data-track-speed] .surface{padding:6px;min-width:0}
    #lab[data-track-speed] #drawing{display:block;width:100%;height:auto;max-height:77dvh;background:#ebf3fa}
    .track-stage{position:relative;isolation:isolate;overflow:hidden;border-radius:12px;background:
      linear-gradient(90deg,#8eacc619 1px,transparent 1px),
      linear-gradient(#8eacc619 1px,transparent 1px),
      radial-gradient(ellipse at 40% 8%,#fafcfe 12%,#e7eff8 67%,#d9e7f1);
      background-size:24px 24px,24px 24px,100% 100%}
    .track-stage-3d #drawing{visibility:hidden}
    .track-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
    .track-stage-angle,.track-stage-status{position:absolute;pointer-events:none;color:#244660;
      border:1px solid #c4d7e7;border-radius:8px;background:#f7fbfdea;padding:5px 10px;
      box-shadow:0 2px 8px #304c6610;font:700 clamp(11px,1.3vw,15px) system-ui,sans-serif}
    .track-stage-angle{top:8px;left:8px}
    .track-stage-status{width:max-content;max-width:calc(100% - 20px);bottom:8px;left:50%;
      transform:translateX(-50%);text-align:center}
    .track-stage-status::after{content:" · " attr(data-distance);color:#336c84;white-space:nowrap}
    .track-actions{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 9px}
    .track-actions button,#lab[data-track-speed] .controls button{min-width:44px;min-height:44px}
    .track-actions button{padding:6px 9px;border:1px solid #bed2e6;background:#eef6ff;color:#244660}
    .track-actions button[data-track-release],.track-actions button[aria-pressed=true]{background:#17627e;border-color:#17627e;color:white}
    #lab[data-track-speed] button:disabled{opacity:.5;cursor:not-allowed}
    .track-result{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .track-result div{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #dce7f2}
    .track-result dd{margin:0;font-weight:700;text-align:right}
    @media(min-width:850px){#lab[data-track-speed] .panel{grid-template-columns:minmax(0,1fr) minmax(248px,310px);gap:10px}}
  `;
  document.head.append(style);

  const text = (x,y,value,size=17,color='#234860',align='middle') =>
    `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" font-weight="700" fill="${color}" text-anchor="${align}">${value}</text>`;
  const rect = (x,y,w,h,fill,attrs='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attrs}/>`;
  const circle = ([x,y],r,fill,attrs='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`;
  const line = ([x,y],[X,Y],color,width=1,attrs='') =>
    `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${attrs}/>`;
  const poly = (points,fill,attrs='') =>
    `<polygon points="${points.map(p=>p.map(n=>n.toFixed(2)).join(',')).join(' ')}" fill="${fill}" ${attrs}/>`;

  function floor(x,y,z=0) {
    // Keep the length of the track in the image plane and show just enough depth to separate the sensors.
    return [944+x+.20*y,511+.23*y-z];
  }

  function track(cm,side=0,height=0) {
    const angle=vals.angle*Math.PI/180;
    const distance=5.5*(cm-trackLength);
    const x=distance*Math.cos(angle)+height*Math.sin(angle);
    const z=35-distance*Math.sin(angle)+height*Math.cos(angle);
    return floor(x,side,z);
  }

  function block(left,right,far,near,bottom,top,topColor,frontColor,endColor) {
    const corners=(height)=>[track(left,far,height),track(right,far,height),track(right,near,height),track(left,near,height)];
    const [a,b,c,d]=corners(top);
    const [,f,g,h]=corners(bottom);
    return poly([b,f,g,c],endColor)+poly([d,c,g,h],frontColor)+
      poly([a,b,c,d],topColor,'stroke="#b5c8d5" stroke-width=".75"');
  }

  const gatePosition = index => vals['gate'+gateNames[index]];
  const span = () => (vals.gateB-vals.gateA)/100;
  const acceleration = () => 9.81*Math.sin(vals.angle*Math.PI/180);
  const flightTime = (position,a) => Math.sqrt(2*(position-releaseMark)/100/a);

  function reset() {
    stop();
    run={phase:'ready',time:0,mark:releaseMark,a:acceleration(),crossings:[null,null],measurement:null,recorded:false};
    mountScene();
    model?.configure({angle:vals.angle,positions:[vals.gateA,vals.gateB],gap:vals.gateB-vals.gateA});
    render();
  }

  function bench() {
    const corners=[floor(-813,-132),floor(68,-132),floor(68,152),floor(-813,152)];
    const lower=corners.map(([x,y])=>[x,y+19]);
    const shadow=corners.map(([x,y])=>[x+8,y+19]);
    return poly(shadow,'#425d77','opacity=".17" filter="url(#speed-soft)"')+
      poly([corners[1],lower[1],lower[2],corners[2]],'#7e9db7')+
      poly([corners[2],lower[2],lower[3],corners[3]],'#93afc5')+
      poly(corners,'url(#speed-bench)','stroke="#afc8dc" stroke-width="1.4"');
  }

  function support(cm,side) {
    const [x,y]=track(cm,side,-13);
    const horizontal=5.5*(cm-trackLength)*Math.cos(vals.angle*Math.PI/180);
    const [bx,by]=floor(horizontal,side,0);
    const height=by-y;
    const outerTop=by-height*.49;
    return `<ellipse cx="${bx}" cy="${by+2}" rx="23" ry="8" fill="#54738b" opacity=".27"/>`+
      line([x,y],[bx,by],'#2e4861',15)+line([x-2,y+4],[bx-2,by],'#a6c0d1',5)+
      rect(bx-10,outerTop,20,by-outerTop,'url(#speed-post)','rx="4"')+
      circle([bx,outerTop+height*.24],5,'#426479','stroke="#b4c9d5" stroke-width="1"')+
      circle([x,y+3],6,'#6b92b0','stroke="#d0e4ef" stroke-width="1.5"');
  }

  function rail() {
    let ticks='';
    for(let cm=0;cm<=trackLength;cm+=5){
      const tickStart=track(cm,67,-1), tickEnd=track(cm,67,cm%10?-5:-9);
      ticks+=line(tickStart,tickEnd,'#e7f4ff',cm%10 ? .8 : 1.4);
      if(cm%20===0)ticks+=text(tickEnd[0],tickEnd[1]+13,String(cm),10,'#31536e');
    }
    const ax=track(vals.gateA,126), bx=track(vals.gateB,126);
    const labelX=(ax[0]+bx[0])/2, labelY=(ax[1]+bx[1])/2+23;
    return block(0,trackLength,-63,63,-13,0,'url(#speed-rail)','#4b6e8d','#587e9c')+
      block(0,trackLength,-49,-40,0,5,'#cbdde8','#7c9db1','#a1bdce')+
      block(0,trackLength,40,49,0,5,'#cbdde8','#7c9db1','#a1bdce')+
      block(0,2,-52,52,0,13,'#7698b4','#4b6a83','#4a6b89')+
      block(139,140,-52,52,0,12,'#475e78','#253f59','#33516c')+
      ticks+
      line(track(vals.gateA,116),track(vals.gateA,135),'#126880',1.6)+
      line(track(vals.gateB,116),track(vals.gateB,135),'#126880',1.6)+
      line(ax,bx,'#126880',2.5)+
      rect(labelX-64,labelY,128,25,'#e8f5fc','rx="7" stroke="#a9c8dc"')+
      text(labelX,labelY+17,'AB = '+(vals.gateB-vals.gateA)+' cm',15,'#145872');
  }

  function wire(index) {
    const [x,y]=track(gatePosition(index),-70,14);
    const jack=index===0?820:963;
    const midway=(jack+x)/2;
    const path=`M${x} ${y} C${x+5} ${y-40} ${midway-40} ${y-29} ${midway-4} ${y-37} S${jack-37} 209 ${jack} 179`;
    return `<path d="${path}" fill="none" stroke="#41546c" stroke-width="5" stroke-linecap="round"/>
      <path d="${path}" fill="none" stroke="${index===0?'#388cae':'#cb855a'}" stroke-width="2.8" stroke-linecap="round"/>`;
  }

  function gateUpright(index,near) {
    const position=gatePosition(index), y=near?63:-73;
    const label=gateNames[index];
    const [labelX,labelY]=track(position,-38,85);
    return block(position-2.9,position+2.9,y-8,y+8,-5,9,'#a7bfce','#526e88','#6b8ea6')+
      block(position-1.9,position+1.9,y-6,y+6,7,56,'#8caaba','#324a62','#48637a')+
      block(position-2.5,position+2.5,y-8,y+8,45,66,index===0?'#5fb1cf':'#e7ad84',accents[index],index===0?'#2a6d8d':'#aa693a')+
      circle(track(position,y+8,48),3.5,'#c6f2ff',`id="speed-sensor-${label}-${near?'near':'far'}"`)+
      (near?rect(labelX-37,labelY-14,74,23,'#f6fbff','rx="6" stroke="#b9d2e2"')+
        text(labelX,labelY+2,'Cổng '+label,15,accents[index]):'');
  }

  function timer() {
    return poly([[763,61],[785,43],[1057,43],[1078,63]],'#7594ac')+
      poly([[1057,43],[1078,63],[1078,166],[1057,182]],'#253b51')+
      rect(763,61,294,121,'url(#speed-timer)','rx="11" stroke="#203b55"')+
      text(910,82,'ĐỒNG HỒ ĐO THỜI GIAN',15,'#dbe9f4')+
      rect(784,94,252,49,'#0a202c','rx="5" stroke="#547385"')+
      `<text id="speed-display" x="910" y="130" text-anchor="middle" fill="#a2facf" font-family="monospace" font-weight="700" font-size="34">0,000 s</text>`+
      circle([820,173],8,'#358cb0','stroke="#b5e6fa" stroke-width="1.5"')+
      circle([963,173],8,'#c06c39','stroke="#ffd2ae" stroke-width="1.5"')+
      text(842,168,'A',13,'#d0eafa')+text(940,168,'B',13,'#fadcba')+
      text(899,167,'A → B',14,'#daeaf5');
  }

  function cart(mark) {
    const wheelCenters=[mark-12,mark-.2];
    const wheels=side=>wheelCenters.map(cm=>{
      const [x,y]=track(cm,side,10);
      const tilt=Math.atan2(track(cm+1)[1]-track(cm)[1],track(cm+1)[0]-track(cm)[0])*180/Math.PI;
      return `<g transform="translate(${x} ${y}) rotate(${tilt})">
        <ellipse rx="10.7" ry="10" fill="#263849" stroke="#152837" stroke-width="1.6"/>
        <ellipse rx="5.5" ry="5" fill="#a0b7c9" stroke="#d9e8f0" stroke-width=".7"/>
        <circle r="2.1" fill="#506a7f"/>
      </g>`;
    }).join('');
    const [sx,sy]=track(mark-7,0,1);
    return `<ellipse cx="${sx}" cy="${sy}" rx="49" ry="17" fill="#132c49" opacity=".25" filter="url(#speed-soft)"/>`+
      wheels(-36)+block(mark-15,mark+2,-38,38,9,28,'url(#speed-cart-paint)','#9d4a26','#bd5b2b')+
      wheels(37)+block(mark-4.4,mark,-14,14,26,65,'#475868','#172731','#243b4c')+
      line(track(mark,-11,57),track(mark,11,57),'#88a1b4',1.5);
  }

  function mountScene() {
    scene.innerHTML=`<defs>
      <linearGradient id="speed-bg" x2="0" y2="1"><stop stop-color="#f8fcff"/><stop offset="1" stop-color="#e0edf7"/></linearGradient>
      <linearGradient id="speed-bench" x2="0" y2="1"><stop stop-color="#e6f3fb"/><stop offset="1" stop-color="#bed7e8"/></linearGradient>
      <linearGradient id="speed-rail" x2="0" y2="1"><stop stop-color="#e5f2f8"/><stop offset=".55" stop-color="#a7c2d4"/><stop offset="1" stop-color="#90adbf"/></linearGradient>
      <linearGradient id="speed-post" x2="1" y2="0"><stop stop-color="#416688"/><stop offset=".38" stop-color="#92b1c5"/><stop offset="1" stop-color="#557b9a"/></linearGradient>
      <linearGradient id="speed-timer" x2="0" y2="1"><stop stop-color="#486c92"/><stop offset="1" stop-color="#253d58"/></linearGradient>
      <linearGradient id="speed-cart-paint" x2="0" y2="1"><stop stop-color="#ffc27d"/><stop offset="1" stop-color="#de7e45"/></linearGradient>
      <pattern id="speed-grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M0 27V0H27" stroke="#b7cee1" opacity=".28" fill="none"/></pattern>
      <filter id="speed-soft"><feGaussianBlur stdDeviation="5"/></filter>
      </defs>
      ${rect(0,0,1120,652,'url(#speed-bg)')}${rect(0,0,1120,652,'url(#speed-grid)')}
      ${rect(27,26,190,38,'#f7fbfe','rx="9" stroke="#b4cede"')}
      ${text(122,51,'MÁNG NGHIÊNG · '+vals.angle+'°',15,'#285672')}
      ${bench()}${[0,1].map(wire).join('')}${support(9,-47)}${support(9,51)}${support(138,-45)}${support(138,48)}
      ${rail()}${[0,1].map(index=>gateUpright(index,false)).join('')}
      <g id="speed-beams"></g><g id="speed-cart"></g>
      ${[0,1].map(index=>gateUpright(index,true)).join('')}${timer()}
      ${rect(341,588,437,37,'#f4fbff','rx="10" stroke="#b8d3e5"')}
      <text id="speed-status" x="560" y="612" text-anchor="middle" fill="#1d5570" font-family="Arial,sans-serif" font-size="17" font-weight="700"></text>`;
  }

  function phaseLabel() {
    if(run.phase==='flat')return 'Máng nằm ngang · xe đứng yên';
    if(run.measurement!==null)return 'Cổng B đã dừng đồng hồ';
    if(run.phase==='paused')return 'Đã tạm dừng';
    if(run.crossings[0]!==null)return 'Đã qua A · đang đo tới B';
    if(run.phase==='running')return 'Xe đang tiến tới cổng A';
    return 'Chờ thả xe · A bắt đầu đo, B dừng đo';
  }

  function displayTime() {
    if(run.measurement!==null)return run.measurement;
    return run.crossings[0]===null?0:Math.max(0,run.time-run.crossings[0]);
  }

  function renderModel() {
    model?.draw({mark:run.mark,clock:digits.format(displayTime())+' s',
      phase:phaseLabel(),triggered:run.crossings.map(time=>time!==null)});
  }

  function render() {
    const active=run.phase==='running';
    $('speed-cart').innerHTML=cart(run.mark);
    $('speed-beams').innerHTML=gateNames.map((label,index)=>{
      const gate=gatePosition(index);
      const interrupted=gate<=run.mark&&run.mark<gate+4.4;
      const color=interrupted?'#db8659':'#d05247';
      const beam=interrupted?
        line(track(gate,-63,48),track(gate,-15,48),color,1.5)+line(track(gate,15,48),track(gate,63,48),color,1.5):
        line(track(gate,-63,48),track(gate,63,48),color,1.35,'opacity=".76"');
      const triggered=run.crossings[index]!==null;
      for(const side of ['near','far'])$('speed-sensor-'+label+'-'+side).setAttribute('fill',triggered?'#7ef0bc':'#c6f2ff');
      return beam;
    }).join('');
    $('speed-display').textContent=digits.format(displayTime())+' s';
    $('speed-status').textContent=phaseLabel();
    renderModel();
    const complete=run.measurement!==null;
    const rows=[
      ['Khoảng cách AB',decimal.format(span())+' m'],
      ['Cổng A',run.crossings[0]!==null?'Đã bắt đầu đo':'Chưa qua'],
      ['Cổng B',complete?'Đã dừng đo':'Chưa qua'],
      ['Thời gian Δt',complete?digits.format(run.measurement)+' s':'—'],
      ['Tốc độ trung bình',complete?digits.format(span()/run.measurement)+' m/s':'—']
    ];
    readout.innerHTML='<dl class="track-result">'+rows.map(([name,value])=>`<div><dt>${name}</dt> <dd>${value}</dd></div>`).join('')+'</dl>';
    const release=sliders.querySelector('[data-track-release]');
    release.disabled=active||run.phase==='paused';
    release.textContent=run.phase==='finished'?'Thả lại':'Thả xe';
    const pause=sliders.querySelector('[data-track-pause]');
    pause.disabled=!active&&run.phase!=='paused';
    pause.textContent=run.phase==='paused'?'Tiếp tục':'Tạm dừng';
    record.disabled=!complete||run.recorded;
  }

  function stop() {
    cancelAnimationFrame(frame);
    previousTime=null;
  }

  function tick(now) {
    const endTime=flightTime(endMark,run.a);
    if(previousTime!==null)run.time=Math.min(endTime,run.time+Math.min(.075,(now-previousTime)/1000)*vals.playback);
    previousTime=now;
    run.mark=releaseMark+50*run.a*run.time**2;
    // Register exact crossings even on a frame that steps across a beam.
    for(let i=0;i<2;i++){
      const instant=flightTime(gatePosition(i),run.a);
      if(run.crossings[i]===null&&run.time>=instant)run.crossings[i]=instant;
    }
    if(run.crossings[1]!==null&&run.measurement===null){
      run.measurement=Math.round(1000*(run.crossings[1]-run.crossings[0]))/1000;
    }
    if(run.time>=endTime){run.phase='finished';stop();}
    render();
    if(run.phase==='running')frame=requestAnimationFrame(tick);
  }

  function mountControls() {
    const controls=document.createElement('div');
    controls.innerHTML=`<div class="track-actions">
      <button type="button" data-track-release>Thả xe</button>
      <button type="button" data-track-pause disabled>Tạm dừng</button>
      <button type="button" data-track-reset>Đặt lại xe</button>
      </div><div class="track-actions" role="group" aria-label="Tốc độ phát">
      <button type="button" data-playback="1" aria-pressed="true">Thời gian thực</button>
      <button type="button" data-playback="slow" aria-pressed="false">Chậm 3 lần</button></div>`;
    sliders.prepend(controls);
    controls.onclick=event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if(button.hasAttribute('data-track-release')){
        reset();
        if(run.a===0){run.phase='flat';render();return;}
        run.phase='running';
        frame=requestAnimationFrame(tick);
      }else if(button.hasAttribute('data-track-pause')){
        if(run.phase==='running'){stop();run.phase='paused';}
        else if(run.phase==='paused'){run.phase='running';frame=requestAnimationFrame(tick);}
      }else if(button.hasAttribute('data-track-reset')){
        reset();
        return;
      }else if(button.dataset.playback){
        vals.playback=button.dataset.playback==='slow'?1/3:1;
        for(const option of controls.querySelectorAll('[data-playback]'))option.setAttribute('aria-pressed',option===button);
      }
      render();
    };
    for(const [label,key] of cur.controls)$('s_'+key).setAttribute('aria-label',label);
  }

  function clean() {
    if(!mounted)return;
    stop();
    mounted=false;
    resize.disconnect();
    model?.dispose();
    model=null;
    viewport.replaceWith(scene);
    record.disabled=false;
    lab.removeAttribute('data-track-speed');
    delete lab.dataset.labReportId;
    scene.setAttribute('viewBox','0 0 640 420');
    if(previousLabel===null)scene.removeAttribute('aria-label');else scene.setAttribute('aria-label',previousLabel);
  }

  window.draw=function(){
    if(cur?.id!==id){clean();return previous.draw.apply(this,arguments);}
    if(!mounted){
      mounted=true;
      lab.dataset.trackSpeed='';
      lab.dataset.labReportId=id;
      scene.setAttribute('viewBox','0 0 1120 652');
      scene.setAttribute('aria-label','Xe lăn trên máng nghiêng, hai cổng quang điện và đồng hồ đo thời gian');
      scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
      viewport=document.createElement('div');
      viewport.className='track-stage';
      scene.before(viewport);
      viewport.append(scene);
      try {
        model=window.makeTrackSpeedScene?.(viewport);
        if(model){
          viewport.classList.add('track-stage-3d');
          resize.observe(viewport);
        }
      } catch (error) {
        console.warn('Không thể hiển thị máng trượt 3D',error);
      }
      vals.playback=1;
      mountControls();
      $('hint').textContent='Dùng mép trước tấm chắn làm mốc. Đọc khoảng cách dọc máng và thời gian sau cổng B, rồi tính tốc độ trung bình. Quay chậm chỉ đổi tốc độ hiển thị.';
    }
    for(const [,key,,,,unit] of cur.controls)$('v_'+key).textContent=decimal.format(vals[key])+unit;
    reset();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(run.measurement===null||run.recorded)return;
    history.push('Góc nghiêng '+vals.angle+'° · Cổng A '+vals.gateA+' cm · Cổng B '+vals.gateB+
      ' cm · AB '+decimal.format(span())+' m · Δt '+digits.format(run.measurement)+
      ' s · Tốc độ trung bình '+digits.format(span()/run.measurement)+' m/s');
    run.recorded=true;
    showHistory();
    render();
  };
})();
