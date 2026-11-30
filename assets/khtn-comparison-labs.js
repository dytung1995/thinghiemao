(() => {
  'use strict';

  const chemistry = 'chem-rate', biology = 'bio-photosynthesis';
  const lab = $('lab'), drawing = $('drawing'), sliders = $('sliders'), readout = $('readout');
  const previous = {draw,back,capture};
  const previousLabel = drawing.getAttribute('aria-label');
  const decimal = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});
  const fmt = value => decimal.format(value);
  const colors = ['#1b75b7','#b86524'];
  const samples = ['A','B'];
  const bubbleVolume = 0.04;
  const extinction = 20;
  const detection = Math.LN2 / extinction;
  const playback = 4;
  const chemical = () => cur?.id === chemistry;
  const active = () => chemical() || cur?.id === biology;
  let elapsed = 0, running = false, frame = 0, last = 0, lastPaint = 0;

  const style = document.createElement('style');
  style.textContent = `
    #lab[data-comparison-lab] .surface{padding:6px;min-width:0}
    #lab[data-comparison-lab] #drawing{display:block;width:100%;height:auto;max-height:77dvh;background:#edf5f9}
    .comparison-options{display:flex;flex-wrap:wrap;gap:6px;margin:5px 0 8px}
    .comparison-options button{min-height:44px;min-width:44px;padding:5px 9px;border:1px solid #bfd4e6;background:#edf5ff;color:#21486d}
    .comparison-options button[data-comparison-run],.comparison-options button[aria-pressed=true]{background:#176678;color:white;border-color:#176678}
    .comparison-options button[disabled]{opacity:.55;cursor:not-allowed}
    .comparison-group{border:1px solid #d8e6f1;background:#f7fbff;border-radius:10px;padding:5px 8px;margin:7px 0 9px}
    .comparison-group legend{padding:0 4px;color:#214b69;font-size:14px;font-weight:700}
    .comparison-group label{margin:5px 0}
    .comparison-data{margin:0;font-size:14px}.comparison-data div{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #dce8f2}
    .comparison-data dd{margin:0;font-weight:700;text-align:right}
    @media(min-width:850px){#lab[data-comparison-lab] .panel{grid-template-columns:minmax(0,1fr) minmax(265px,318px);gap:10px}}
  `;
  document.head.append(style);

  const text = (x,y,label,size=17,color='#274961',align='middle') =>
    `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" font-weight="600" text-anchor="${align}" fill="${color}">${label}</text>`;
  const rect = (x,y,w,h,fill,attrs='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attrs}/>`;
  const dot = (x,y,r,fill,attrs='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`;
  const line = (x,y,X,Y,color,width=1,attrs='') =>
    `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${attrs}/>`;
  const polyline = (points,color,width=2.5) =>
    `<polyline fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" points="${points.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ')}"/>`;

  function cell(name,index) {
    if (chemical()) {
      const concentration = vals['concentration'+name], temperature = vals['temperature'+name];
      // A pseudo-first-order model with acid held in excess and an illustrative activation energy.
      const k = .034*Math.exp(40000/8.314*(1/298.15-1/(temperature+273.15)));
      const threshold = -Math.log1p(-detection/concentration)/k;
      const opacity = t => -100*Math.expm1(extinction*concentration*Math.expm1(-k*t));
      return {name,index,concentration,temperature,threshold,opacity};
    }
    const lux = vals['light'+name];
    const volumePerMinute = Math.max(0,1.8*lux/(4200+lux)-.22);
    const perSecond = volumePerMinute/(60*bubbleVolume);
    const bubbles = t => Math.floor(perSecond*t+1e-9);
    return {name,index,lux,perSecond,bubbles};
  }

  function timeLimit(pair) {
    return chemical() ? 10*Math.ceil((Math.max(...pair.map(p=>p.threshold))+9)/10) : vals.measurementTime;
  }

  function background() {
    return `<defs>
      <linearGradient id="cmp-bg" x2="0" y2="1"><stop stop-color="#f7fbff"/><stop offset="1" stop-color="#dfeaf3"/></linearGradient>
      <linearGradient id="cmp-frame" x2="0" y2="1"><stop stop-color="#718ba7"/><stop offset="1" stop-color="#263e55"/></linearGradient>
      <linearGradient id="cmp-glass" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#b5dbec" stop-opacity=".62"/><stop offset=".23" stop-color="#fff" stop-opacity=".54"/><stop offset=".68" stop-color="#bcdde9" stop-opacity=".12"/><stop offset="1" stop-color="#8ab8ce" stop-opacity=".6"/></linearGradient>
      <linearGradient id="cmp-water" x2="0" y2="1"><stop stop-color="#c8eef9"/><stop offset="1" stop-color="#80c6df"/></linearGradient>
      <linearGradient id="cmp-shadow" x2="0" y2="1"><stop stop-color="#7c98ad" stop-opacity=".38"/><stop offset="1" stop-color="#aac3d6" stop-opacity=".08"/></linearGradient>
      <linearGradient id="cmp-lamp" x2="0" y2="1"><stop stop-color="#f9d16a" stop-opacity=".84"/><stop offset="1" stop-color="#fff6ce" stop-opacity=".02"/></linearGradient>
      <pattern id="cmp-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M0 30V0H30" stroke="#b6c9da" opacity=".27" fill="none"/></pattern>
      </defs>${rect(0,0,1120,690,'url(#cmp-bg)')}${rect(0,0,1120,690,'url(#cmp-grid)')}`;
  }

  function header(title) {
    return text(560,31,title,23,'#193b56')+
      rect(466,42,188,29,'#e5f0f9','rx="10" stroke="#b4cadd"')+
      text(560,62,'Đồng hồ · '+fmt(elapsed)+' s',16,'#244f6a');
  }

  function instrument(x,y,w,title,reading,color) {
    return rect(x,y,w,59,'url(#cmp-frame)','rx="10" stroke="#1f3d55"')+
      rect(x+7,y+24,w-14,28,'#112731','rx="5"')+
      text(x+w/2,y+17,title,13,'#e0edf7')+
      text(x+w/2,y+45,reading,18,color);
  }

  function samplePanel(x,primary,setting,accent) {
    return rect(x,82,502,316,'#f4faff','rx="15" stroke="#c3d7e6"')+
      rect(x+14,93,76,29,accent,'rx="8"')+
      text(x+52,113,primary,16,'#fff')+
      text(x+104,113,setting,16,'#224965','start');
  }

  function chemistryArt(p,x) {
    const opacity = p.opacity(elapsed);
    const color = colors[p.index];
    const center = x+205, left = center-59;
    const crossed = elapsed >= p.threshold;
    const marks = Array.from({length:35},(_,i)=>{
      const u = ((i*23)%101)/101;
      const v = ((i*67)%103)/103;
      return dot(left+8+102*u,223+87*v,1.6+(i%3)*.38,'#c6933b',`opacity="${opacity/135}"`);
    }).join('');
    return samplePanel(x,'Mẫu '+p.name,fmt(p.concentration)+' mol/L · '+fmt(p.temperature)+' °C',color)+
      rect(x+37,332,428,29,'url(#cmp-shadow)','rx="12"')+
      rect(x+52,308,304,36,'url(#cmp-frame)','rx="12"')+
      rect(left-46,228,33,46,'url(#cmp-frame)','rx="8"')+
      rect(left+134,228,32,46,'url(#cmp-frame)','rx="8"')+
      line(left-13,252,left+134,252,'#edab34',5,`opacity="${1-opacity/111}"`)+
      rect(left,154,118,163,'url(#cmp-glass)','rx="16" stroke="#719eb7" stroke-width="1.8"')+
      rect(left+5,211,108,101,'#f5d183',`rx="9" opacity="${.11+opacity/138}"`)+marks+
      `<ellipse cx="${center}" cy="156" rx="58" ry="10" fill="#eaf9ff" fill-opacity=".65" stroke="#729ab3"/>`+
      `<ellipse cx="${center}" cy="213" rx="52" ry="7" fill="#e7c681" opacity="${.3+opacity/175}"/>`+
      line(left+16,173,left+16,292,'#fff',2,'opacity=".74"')+
      dot(left+145,251,4,crossed?'#fcc263':'#b5f29f')+
      instrument(x+329,150,155,'CẢM BIẾN ĐỘ ĐỤC',fmt(opacity)+' %','#badffc')+
      instrument(x+329,238,155,'THỜI GIAN ĐẠT 50%',crossed?fmt(p.threshold)+' s':'—','#ffe3a2')+
      text(x+205,376,'Na₂S₂O₃ + H₂SO₄ loãng',17,'#31546e');
  }

  function branch(x,y,variant=0) {
    let out = `<path d="M${x} ${y}q-20-50 0-100" fill="none" stroke="#3a7351" stroke-width="3"/>`;
    for(let i=0;i<7;i++){
      const level=y-12-i*12, sx=x-8*Math.sin(i*.5);
      const leaf = i%2?'#4f9764':'#3b8864';
      out+=`<path d="M${sx} ${level}q-16-17-30-14 8 15 30 14m0 0q16-17 30-14-8 15-30 14" fill="${leaf}" opacity="${variant ? .7 : .94}"/>`;
    }
    return out;
  }

  function biologyArt(p,x) {
    const color = colors[p.index];
    const center = x+232;
    const count = p.bubbles(elapsed);
    const light = Math.min(1,p.lux/14000);
    const bubbles = [];
    for(let i=Math.max(1,count-10);i<=count;i++){
      const age = elapsed-i/p.perSecond;
      if(age<0 || age>3.6)continue;
      const y=286-age*38, oscillation=Math.sin(i*2.3+age*4)*5;
      bubbles.push(dot(center+oscillation,y,3.3+(i%3)*.55,'#effeff','stroke="#4494b7" stroke-width="1"'));
    }
    const top=158;
    const gasHeight=Math.min(47,count*bubbleVolume*8);
    const ticks=Array.from({length:9},(_,i)=>line(center+22,top+6+i*9,center+(i%3?13:8),top+6+i*9,'#4d768d')).join('');
    return samplePanel(x,'Mẫu '+p.name,'Đèn LED · '+fmt(p.lux)+' lx',color)+
      rect(x+43,333,410,22,'url(#cmp-shadow)','rx="10"')+
      rect(x+66,146,9,186,'#5d7c91','rx="4"')+
      rect(x+58,325,76,14,'url(#cmp-frame)','rx="4"')+
      rect(x+67,140,115,9,'#5c778c','rx="4"')+
      rect(x+124,135,89,23,'url(#cmp-frame)','rx="7"')+
      rect(x+133,153,71,6,light?'#ffda70':'#93a7b6','rx="3"')+
      `<path d="M${x+133} 159H${x+203}L${x+320} 329H${x+130}Z" fill="url(#cmp-lamp)" opacity="${light*.74}"/>`+
      rect(center-93,215,185,112,'url(#cmp-water)','rx="8" opacity=".64"')+
      rect(center-95,197,189,134,'url(#cmp-glass)','rx="10" stroke="#7da8bd" stroke-width="2"')+
      `<ellipse cx="${center}" cy="199" rx="94" ry="8" fill="#d9f3fb" fill-opacity=".68" stroke="#7da8bd"/>`+
      branch(center-30,318,1)+branch(center+29,319,1)+branch(center-3,320)+
      `<path d="M${center-67} 301L${center-13} 229V209H${center+13}V229L${center+67} 301Z" fill="#d8f3fd" opacity=".25" stroke="#438caa" stroke-width="2"/>`+
      rect(center-22,top,44,76,'#d9f6fb','rx="9" fill-opacity=".75" stroke="#699cb5" stroke-width="1.7"')+
      rect(center-19,top+3,38,gasHeight,'#f7fbfd','rx="5"')+ticks+bubbles.join('')+
      instrument(x+344,155,141,'BỌT O₂',fmt(count),'#b3f4d6')+
      instrument(x+344,241,141,'KHÍ THU ĐƯỢC',fmt(count*bubbleVolume)+' mL','#c7eaff')+
      text(center,376,'Rong đuôi chó · Đèn LED',17,'#31546e');
  }

  function plot(pair,limit) {
    const left=100,right=1056,top=470,bottom=631;
    const isChem=chemical();
    const scale=isChem?100:Math.max(8,4*Math.ceil(Math.max(...pair.map(p=>p.bubbles(limit)))/4));
    const X=t=>left+(right-left)*t/limit;
    const Y=v=>bottom-(bottom-top)*v/scale;
    const yTicks=[0,.25,.5,.75,1].map(f=>line(left,Y(scale*f),right,Y(scale*f),'#cbdbe6')+
      text(left-10,Y(scale*f)+5,fmt(scale*f),13,'#4b6780','end')).join('');
    const xTicks=Array.from({length:6},(_,i)=>{
      const t=limit*i/5;
      return line(X(t),top,X(t),bottom,'#cbdbe6')+text(X(t),bottom+20,fmt(t),13,'#4b6780');
    }).join('');
    const traces=pair.map((p,index)=>{
      const curve=[[left,bottom]];
      if(isChem){
        for(let i=1;i<=60;i++){
          const t=elapsed*i/60;
          curve.push([X(t),Y(p.opacity(t))]);
        }
      }else{
        for(let i=1;i<=p.bubbles(elapsed);i++){
          const x=X(i/p.perSecond);
          curve.push([x,Y(i-1)],[x,Y(i)]);
        }
        curve.push([X(elapsed),Y(p.bubbles(elapsed))]);
      }
      return polyline(curve,colors[index])+(isChem&&elapsed>=p.threshold?
        dot(X(p.threshold),Y(50),5,colors[index],'stroke="white" stroke-width="1.5"'):'');
    }).join('');
    return rect(56,416,1030,251,'#fcfeff','rx="12" stroke="#bdcfde"')+
      text(75,446,isChem?'Độ đục theo thời gian (%)':'Số bọt O₂ tích lũy theo thời gian',19,'#244762','start')+
      line(908,439,928,439,colors[0],3)+text(938,444,'A',16,colors[0],'start')+
      line(981,439,1001,439,colors[1],3)+text(1011,444,'B',16,colors[1],'start')+
      xTicks+yTicks+(isChem?line(left,Y(50),right,Y(50),'#697c8a',1.5,'stroke-dasharray="6 5"'):'')+
      traces+text(right,663,'Thời gian (s)',13,'#4b6780','end');
  }

  function render() {
    const pair = samples.map(cell);
    const limit = timeLimit(pair);
    drawing.innerHTML = background()+header(chemical()?'Đo độ đục khi tạo lưu huỳnh':'Đo số bọt O₂ dưới đèn LED')+
      pair.map((p,i)=>(chemical()?chemistryArt:biologyArt)(p,i===0?44:574)).join('')+plot(pair,limit);
    const rows=[['Thời gian mô phỏng',fmt(elapsed)+' / '+fmt(limit)+' s']];
    for(const p of pair){
      if(chemical()){
        rows.push(['Độ đục mẫu '+p.name,fmt(p.opacity(elapsed))+' %'],
          ['Mẫu '+p.name+' đạt 50%',elapsed>=p.threshold?fmt(p.threshold)+' s':'—']);
      }else{
        const bubbles=p.bubbles(elapsed);
        rows.push(['Số bọt O₂ mẫu '+p.name,fmt(bubbles)],
          ['Thể tích khí mẫu '+p.name,fmt(bubbles*bubbleVolume)+' mL'],
          ['Tốc độ đếm mẫu '+p.name,elapsed>0?fmt(bubbles*60/elapsed)+' bọt/phút':'—']);
      }
    }
    readout.innerHTML='<dl class="comparison-data">'+rows.map(([name,value])=>
      `<div><dt>${name}</dt> <dd>${value}</dd></div>`).join('')+'</dl>';
    sliders.querySelector('[data-comparison-run]').textContent=running?'Tạm dừng':elapsed>=limit?'Chạy lại':elapsed?'Tiếp tục':'Bắt đầu đo';
  }

  function stop() {
    cancelAnimationFrame(frame);
    running=false;last=0;lastPaint=0;
  }

  function reset() {
    stop();
    elapsed=0;
    for(const [,key,,,,unit] of cur.controls)$('v_'+key).textContent=fmt(vals[key])+unit;
    for(const button of sliders.querySelectorAll('[data-measurement-time]')){
      button.setAttribute('aria-pressed',Number(button.dataset.measurementTime)===vals.measurementTime);
    }
    render();
  }

  function tick(now) {
    const limit = timeLimit(samples.map(cell));
    if(last)elapsed=Math.min(limit,elapsed+playback*Math.min(.075,(now-last)/1000));
    last=now;
    if(elapsed>=limit){stop();render();return;}
    if(now-lastPaint>=55){render(); lastPaint=now;}
    frame=requestAnimationFrame(tick);
  }

  function mount() {
    const box=document.createElement('div');
    box.innerHTML=`<div class="comparison-options"><button type="button" data-comparison-run>Bắt đầu đo</button>
      <button type="button" data-comparison-reset>Đặt lại</button></div>`+
      (chemical()?`<div class="comparison-options" role="group" aria-label="Thiết lập so sánh nhanh">
        <button type="button" data-preset="concentration">So sánh nồng độ</button>
        <button type="button" data-preset="temperature">So sánh nhiệt độ</button>
      </div>`:`<div class="comparison-options" role="group" aria-label="Khoảng đếm O₂">
        ${[30,60,120].map(time=>`<button type="button" data-measurement-time="${time}">${time} s</button>`).join('')}
      </div>`);
    sliders.prepend(box);
    for(const name of samples){
      const group=document.createElement('fieldset');
      group.className='comparison-group';
      const legend=document.createElement('legend');
      legend.textContent='Mẫu '+name;
      group.append(legend);
      for(const [label,key] of cur.controls.filter(([,key])=>key.endsWith(name))){
        const input=$('s_'+key);
        input.setAttribute('aria-label',label);
        group.append(input.closest('label'));
      }
      sliders.append(group);
    }
    box.onclick=event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if(button.hasAttribute('data-comparison-run')){
        if(running){stop();render();return;}
        if(elapsed>=timeLimit(samples.map(cell)))elapsed=0;
        running=true;render();frame=requestAnimationFrame(tick);
        return;
      }
      if(button.dataset.preset){
        const compareTemperature=button.dataset.preset==='temperature';
        Object.assign(vals,{concentrationA:.08,concentrationB:compareTemperature ? .08 : .12,temperatureA:25,temperatureB:compareTemperature?40:25});
        for(const [,key] of cur.controls)$('s_'+key).value=vals[key];
      }
      if(button.dataset.measurementTime)vals.measurementTime=Number(button.dataset.measurementTime);
      reset();
    };
  }

  function clean() {
    if(!lab.hasAttribute('data-comparison-lab'))return;
    stop();
    lab.removeAttribute('data-comparison-lab');
    delete lab.dataset.labReportId;
    drawing.setAttribute('viewBox','0 0 640 420');
    if(previousLabel===null)drawing.removeAttribute('aria-label');else drawing.setAttribute('aria-label',previousLabel);
  }

  window.draw=function(){
    if(!active()){clean();return previous.draw.apply(this,arguments);}
    if(lab.dataset.comparisonLab!==cur.id){
      lab.dataset.comparisonLab=cur.id;
      lab.dataset.labReportId=cur.id;
      drawing.setAttribute('viewBox','0 0 1120 690');
      drawing.setAttribute('aria-label',cur.name+' với hai mẫu A và B');
      drawing.onclick=drawing.onpointerdown=drawing.onpointermove=drawing.onpointerup=drawing.onpointercancel=drawing.onwheel=null;
      vals.measurementTime=60;
      mount();
      $('hint').textContent=chemical()
        ?'Chỉ đổi một biến mỗi lượt. Đường nét đứt biểu thị ngưỡng đục 50%. Đồng hồ mô phỏng chạy nhanh gấp 4 lần.'
        :'Đếm bọt trong cùng khoảng thời gian và so sánh hai độ rọi. Đồng hồ mô phỏng chạy nhanh gấp 4 lần.';
    }
    reset();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(!active())return previous.capture.apply(this,arguments);
    if(!elapsed)return;
    const settings=cur.controls.map(([label,key,,,,unit])=>label+' '+fmt(vals[key])+unit);
    const observations=[...readout.querySelectorAll('dl div')].map(row=>row.textContent.trim());
    history.push([...settings,...observations].join(' · '));
    showHistory();
  };
})();
