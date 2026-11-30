(() => {
  'use strict';

  const supply=6;
  const modes={single:'Một tụ',parallel:'Hai tụ song song',series:'Hai tụ nối tiếp'};
  const parameters=[
    {id:'c1',label:'Điện dung C₁',min:100,max:1000,step:10,value:470,unit:'µF'},
    {id:'c2',label:'Điện dung C₂',min:100,max:1000,step:10,value:330,unit:'µF'},
    {id:'r',label:'Điện trở R',min:1,max:20,step:.5,value:5,unit:'kΩ'}
  ];
  const formatters=Array.from({length:5},(_,d)=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:d}));
  const fmt=(n,d=2)=>formatters[d].format(n);
  const quantity=(n,unit,d=2)=>fmt(n,d)+' '+unit;
  const colors={total:'#1c65b4',u1:'#087b62',u2:'#986307'};
  const physics=SUBJECT_CATALOG.physics;
  const topic=physics.topics.find(group=>group.experiments.some(exp=>exp.id==='battery'));
  topic.experiments.push({
    id:'capacitor-rc',ready:true,code:'VL11-RC',titleVi:'Nạp và xả tụ điện',titleEn:'Charging and discharging capacitors in an RC circuit',
    descVi:'Nạp và xả một tụ hoặc hai tụ mắc song song, nối tiếp. Thay đổi điện dung và điện trở, đo điện áp theo thời gian.',
    descEn:'Adjust R, C₁ and C₂ and compare the voltage traces of single, parallel and series capacitors.',
    keywords:'phóng điện hằng số thời gian mạch rc tụ điện điện dung',
    thumbImage:'assets/capacitor-rc.webp?v=0.22.0',
    report:{
      goal:'So sánh điện áp khi nạp và xả ở ba cách mắc tụ. Kiểm tra ảnh hưởng của điện trở và điện dung tương đương đến hằng số thời gian.',
      apparatus:'Nguồn điện một chiều 6 V, công tắc chuyển mạch, điện trở R, hai tụ điện có điện dung điều chỉnh được và vôn kế mô phỏng.',
      procedure:'Chọn cách mắc và đặt R, C₁, C₂. Nạp, quan sát đồ thị rồi chuyển sang xả. Ghi điện áp ở các thời điểm xác định. So sánh U ở cùng số lần τ hoặc giữa các cấu hình.'
    }
  });

  function model(mode,c1,c2,r) {
    const capacity=mode==='parallel'?c1+c2:mode==='series'?c1*c2/(c1+c2):c1;
    return {mode,c1,c2,r,capacity,tau:r*capacity/1000,
      share1:mode==='series'?c2/(c1+c2):1,
      share2:mode==='series'?c1/(c1+c2):1};
  }

  function at(segment,time) {
    return segment.target+(segment.initial-segment.target)*Math.exp(-(time-segment.start)/segment.model.tau);
  }

  const lab=document.createElement('dialog');
  lab.id='capacitor-lab';
  lab.setAttribute('aria-labelledby','cap-title');
  lab.innerHTML=`
    <header class="cap-header">
      <button type="button" data-action="close" autofocus>← Vật lý</button>
      <h2 id="cap-title">Nạp và xả tụ điện</h2>
      <div class="cap-actions">
        <button type="button" data-action="charge" class="cap-primary">Nạp tụ</button>
        <button type="button" data-action="discharge">Xả tụ</button>
        <button type="button" data-action="pause">Ngắt mạch</button>
        <button type="button" data-action="reset">Đặt lại</button>
      </div>
    </header>
    <div class="cap-layout">
      <div class="cap-visual">
        <canvas class="cap-circuit" role="img" aria-label="Nguồn một chiều, công tắc nạp hoặc xả, điện trở và bộ tụ.">Mạch điện RC.</canvas>
        <dl class="cap-readings">
          <div><dt>Thời gian mô phỏng</dt><dd data-read="time">—</dd></div>
          <div><dt>Điện áp bộ tụ U</dt><dd data-read="total">—</dd></div>
          <div><dt>Điện áp U₁</dt><dd data-read="u1">—</dd></div>
          <div data-second><dt>Điện áp U₂</dt><dd data-read="u2">—</dd></div>
          <div><dt>Dòng điện có dấu I</dt><dd data-read="current">—</dd></div>
        </dl>
        <section class="cap-chart" aria-label="Đồ thị điện áp theo thời gian">
          <div class="cap-chart-header">
            <h3>Điện áp theo thời gian</h3>
            <div class="cap-legend">
              <span class="cap-key" style="--cap-key:${colors.total}" data-curve="total"></span>
              <span class="cap-key" style="--cap-key:${colors.u1}" data-curve="u1">U₁</span>
              <span class="cap-key" style="--cap-key:${colors.u2}" data-curve="u2">U₂</span>
            </div>
          </div>
          <canvas class="cap-graph" role="img" aria-label="Đường điện áp đã đo theo thời gian, từ khi bắt đầu nạp hoặc xả tụ.">Đồ thị điện áp tụ điện.</canvas>
        </section>
      </div>
      <aside class="cap-controls" aria-label="Điều khiển và dữ liệu">
        <section class="cap-panel">
          <h3>Cách mắc và linh kiện</h3>
          <div class="cap-actions" role="group" aria-label="Chọn cách mắc tụ">
            ${Object.entries(modes).map(([id,label])=>`<button type="button" data-mode="${id}">${label}</button>`).join('')}
          </div>
          <dl class="cap-metrics">
            <div><dt>Điện dung tương đương</dt><dd data-read="capacity">—</dd></div>
            <div><dt>Hằng số thời gian τ</dt><dd data-read="tau">—</dd></div>
          </dl>
          ${parameters.map(({id,label,min,max,step,value})=>`<div${id==='c2'?' data-second':''}>
            <div class="cap-setting"><label for="cap-${id}">${label}</label><output for="cap-${id}"></output></div>
            <div class="touch-stepper">
              <button type="button" aria-label="Giảm ${label.toLowerCase()}">−</button>
              <input type="range" id="cap-${id}" min="${min}" max="${max}" step="${step}" value="${value}">
              <button type="button" aria-label="Tăng ${label.toLowerCase()}">+</button>
            </div></div>`).join('')}
          <strong>Tốc độ phát</strong>
          <div class="cap-actions" role="group" aria-label="Tốc độ phát">
            <button type="button" data-speed="1">1×</button>
            <button type="button" data-speed="5">5×</button>
            <button type="button" data-speed="20">20×</button>
          </div>
          <p class="cap-note" role="status"></p>
        </section>
        <section class="cap-panel">
          <h3>Số liệu mô phỏng</h3>
          <div class="cap-actions">
            <button type="button" data-action="record" disabled>Ghi điểm đo</button>
            <button type="button" data-action="report">Báo cáo A4</button>
          </div>
          <div class="cap-log" hidden>
            <table aria-label="Điểm đo đã ghi"><thead><tr><th>Lần</th><th>Mạch</th><th>t (s)</th><th>U (V)</th><th>U₁ / U₂ (V)</th></tr></thead>
            <tbody id="capacitor-records"></tbody></table>
            <p data-report-summary></p>
          </div>
        </section>
        <details class="cap-panel cap-theory">
          <summary>Lý thuyết mạch RC</summary>
          <p data-report-theory>Với một tụ, Cₜđ = C₁. Mắc song song cho Cₜđ = C₁ + C₂. Mắc nối tiếp cho Cₜđ = C₁C₂/(C₁ + C₂). Hằng số thời gian τ = R·Cₜđ. Khi nạp, U tiến về 6 V. Khi xả, U giảm theo U = U₀·exp(−t/τ). Hai tụ song song có cùng điện áp. Hai tụ nối tiếp ban đầu chưa tích điện có cùng độ lớn điện tích và U₁ + U₂ = U.</p>
          <p>Công tắc dùng cùng điện trở R để giới hạn dòng nạp và làm tải khi xả. Sau 5τ mô phỏng ngắt mạch và giữ điện áp lúc đó. Đổi cách mắc hoặc điện dung sẽ bắt đầu lại từ 0 V.</p>
        </details>
      </aside>
    </div>`;
  document.body.append(lab);

  const find=selector=>lab.querySelector(selector);
  const action=name=>find(`[data-action="${name}"]`);
  const kv=new Map([...lab.querySelectorAll('[data-read]')].map(node=>[node.dataset.read,node]));
  const graph=find('.cap-graph'), circuit=find('.cap-circuit');
  const painter=window.makeCapacitorView(circuit);
  const ctx=graph.getContext('2d',{alpha:false});
  const modeButtons=[...lab.querySelectorAll('[data-mode]')], speedButtons=[...lab.querySelectorAll('[data-speed]')];
  const secondItems=[...lab.querySelectorAll('[data-second]')];
  const u1Legend=find('[data-curve=u1]'),u2Legend=find('[data-curve=u2]');
  const rows=find('#capacitor-records');
  const status=find('[role=status]');
  let mode='single', speed=5, config, voltage=0, time=0, active=null, segments=[];
  let frame=0, previousFrame, recordable=false, oldOverflow;

  const inputs=parameters.map(def=>{
    const input=find('#cap-'+def.id);
    return {def,input,out:find(`output[for="cap-${def.id}"]`),
      minus:input.previousElementSibling,plus:input.nextElementSibling};
  });

  function rebuild() {
    const [c1,c2,r]=inputs.map(({input})=>+input.value);
    config=model(mode,c1,c2,r);
    for(const {def,input,out,minus,plus} of inputs) {
      out.value=quantity(+input.value,def.unit,1);
      input.setAttribute('aria-valuetext',out.value);
      minus.disabled=+input.value===def.min;
      plus.disabled=+input.value===def.max;
    }
    secondItems.forEach(node=>node.hidden=mode==='single');
    modeButtons.forEach(button=>button.setAttribute('aria-pressed',button.dataset.mode===mode));
    speedButtons.forEach(button=>button.setAttribute('aria-pressed',+button.dataset.speed===speed));
    kv.get('capacity').textContent=quantity(config.capacity,'µF');
    kv.get('tau').textContent=quantity(config.tau,'s',3);
    u1Legend.hidden=mode!=='series';
    u2Legend.hidden=mode!=='series'||config.c1===config.c2;
    u1Legend.textContent=config.c1===config.c2?'U₁ = U₂':'U₁';
    find('[data-curve=total]').textContent=mode==='parallel'?'U = U₁ = U₂':mode==='single'?'U₁':'U bộ tụ';
  }

  function meter(key,value) {
    const node=kv.get(key);
    if(node.textContent!==value)node.textContent=value;
  }

  function line(points,color,weight=1,dash=[]) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.strokeStyle=color;
    ctx.lineWidth=weight;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function plot() {
    if(!ctx)return;
    const w=graph.clientWidth,h=graph.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    const bw=Math.round(w*ratio),bh=Math.round(h*ratio);
    if(graph.width!==bw||graph.height!==bh){graph.width=bw;graph.height=bh;}
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.lineCap=ctx.lineJoin='round';
    const left=37,right=w-18,top=18,bottom=h-27;
    const limit=Math.max(config.tau*5,time,active?active.start+5*active.model.tau:0);
    const unit=10**Math.floor(Math.log10(limit/5));
    const step=unit*[1,2,5,10].find(n=>n*unit>=limit/5);
    const end=Math.ceil(limit/step)*step;
    const x=t=>left+(right-left)*t/end;
    const y=u=>bottom-(bottom-top)*u/supply;
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#eef5fb';ctx.fillRect(left,top,right-left,bottom-top);
    ctx.font='11px Arial';ctx.textBaseline='middle';ctx.textAlign='right';
    for(let u=0;u<=supply;u+=1){
      line([[left,y(u)],[right,y(u)]],'#d3e3ee');
      ctx.fillStyle='#425f76';ctx.fillText(u,left-5,y(u));
    }
    ctx.textAlign='center';
    for(let i=0;i<=Math.round(end/step);i++){
      const t=i*step;
      line([[x(t),top],[x(t),bottom]],'#d3e3ee');
      ctx.fillStyle='#425f76';ctx.fillText(fmt(t,3),x(t),bottom+8);
    }
    line([[left,top],[left,bottom],[right,bottom]],'#6b8599',1.3);
    const curves=[{factor:1,color:colors.total,dash:[]}];
    if(mode==='series'){
      curves.push({factor:config.share1,color:colors.u1,dash:[6,4]});
      if(config.c1!==config.c2)curves.push({factor:config.share2,color:colors.u2,dash:[2,4]});
    }
    for(const {factor,color,dash} of curves){
      for(const segment of segments){
        const width=(segment.end-segment.start)*(right-left)/end;
        const count=Math.max(2,Math.ceil(width/2));
        const points=Array.from({length:count+1},(_,i)=>{
          const t=segment.start+(segment.end-segment.start)*i/count;
          return [x(t),y(at(segment,t)*factor)];
        });
        line(points,color,2.4,dash);
      }
      ctx.beginPath();
      ctx.arc(x(time),y(voltage*factor),3.3,0,Math.PI*2);
      ctx.fillStyle=color;ctx.fill();
    }
    ctx.fillStyle='#425f76';ctx.textAlign='left';ctx.fillText('U (V)',left,8);
    ctx.textAlign='right';ctx.fillText('t (s)',right,bottom+20);
  }

  function draw() {
    if(!lab.open||!config)return;
    const stage=active?.kind||'hold';
    const current=active?(active.target-voltage)/active.model.r:0;
    meter('time',quantity(time,'s',3));
    meter('total',quantity(voltage,'V',3));
    meter('u1',quantity(voltage*config.share1,'V',3));
    meter('u2',quantity(voltage*config.share2,'V',3));
    meter('current',quantity(Math.abs(current)<.0005?0:current,'mA',3));
    action('charge').disabled=stage==='charge';
    action('discharge').disabled=stage==='discharge';
    action('pause').disabled=!active;
    action('record').disabled=!recordable;
    if (!circuit.classList.contains('circuit-diagram-hidden')) painter(window.readCapacitorCircuit());
    plot();
  }

  window.readCapacitorCircuit=()=>({
    mode,stage:active?.kind||'hold',total:quantity(voltage,'V'),
    capacity1:quantity(config.c1,'µF',0),capacity2:quantity(config.c2,'µF',0),
    resistance:quantity(config.r,'kΩ',1),
    voltage1:quantity(voltage*config.share1,'V'),voltage2:quantity(voltage*config.share2,'V')
  });

  function halt() {
    active=null;
    cancelAnimationFrame(frame);
    frame=0;
  }

  function clear(message) {
    halt();
    voltage=time=0;
    segments=[];
    recordable=false;
    rebuild();
    status.textContent=message;
    draw();
  }

  function tick(now) {
    if(!active)return;
    previousFrame??=now;
    const end=active.start+5*active.model.tau;
    time=Math.min(end,time+Math.min(.1,(now-previousFrame)/1000)*speed);
    previousFrame=now;
    voltage=at(active,time);
    active.end=time;
    if(time>active.start)recordable=true;
    if(time>=end) {
      halt();
      status.textContent='Đã chạy 5τ. Mạch ngắt và giữ điện áp hiện tại.';
    } else frame=requestAnimationFrame(tick);
    draw();
  }

  function begin(kind) {
    halt();
    active={kind,initial:voltage,target:kind==='charge'?supply:0,start:time,end:time,model:config};
    segments.push(active);
    recordable=false;
    previousFrame=undefined;
    frame=requestAnimationFrame(tick);
    status.textContent=kind==='charge'?'Đang nạp từ nguồn 6 V qua R.':'Nguồn đã tách khỏi bộ tụ. Tụ đang xả qua R.';
    draw();
  }

  inputs.forEach(({def,input,minus,plus})=>{
    const apply=()=>{
      if(def.id==='r'){
        halt();
        recordable=false;
        rebuild();
        status.textContent='Đã đổi R và ngắt mạch. Điện áp hiện tại được giữ.';
        draw();
      }else clear('Đã đổi điện dung. Bắt đầu lại từ 0 V.');
    };
    input.oninput=apply;
    minus.onclick=()=>{input.stepDown();apply();};
    plus.onclick=()=>{input.stepUp();apply();};
  });
  modeButtons.forEach(button=>button.onclick=()=>{
    if(mode===button.dataset.mode)return;
    mode=button.dataset.mode;
    clear('Đã đổi cách mắc. Bắt đầu lại từ 0 V.');
  });
  speedButtons.forEach(button=>button.onclick=()=>{
    speed=+button.dataset.speed;
    rebuild();
  });

  action('charge').onclick=()=>begin('charge');
  action('discharge').onclick=()=>begin('discharge');
  action('pause').onclick=()=>{
    halt();
    status.textContent='Đã ngắt mạch. Điện áp bộ tụ được giữ.';
    draw();
  };
  action('reset').onclick=()=>clear('Đã đưa bộ tụ về 0 V và xóa đồ thị hiện tại.');
  action('close').onclick=()=>lab.close();
  action('report').onclick=()=>window.labReport(lab.id);
  action('record').onclick=()=>{
    if(!recordable)return;
    const sample=segments.at(-1);
    const t=quantity(time,'s',3), u=quantity(voltage,'V',3);
    const conditions=`${modes[mode]} · ${sample.kind==='charge'?'Nạp':'Xả'} · C₁ ${quantity(config.c1,'µF',0)}${mode==='single'?'':' · C₂ '+quantity(config.c2,'µF',0)} · R ${quantity(config.r,'kΩ',1)}`;
    const parts=[fmt(voltage*config.share1,3),mode==='single'?'—':fmt(voltage*config.share2,3)].join(' / ');
    const row=rows.insertRow();
    [rows.rows.length,conditions,fmt(time,3),fmt(voltage,3),parts].forEach(text=>row.insertCell().textContent=text);
    find('.cap-log').hidden=false;
    find('[data-report-summary]').textContent=`Lần ghi gần nhất ở t = ${t} có U = ${u} và τ = ${quantity(config.tau,'s',3)}.`;
    status.textContent='Đã ghi điện áp hiện tại vào báo cáo.';
  };

  const observer=new ResizeObserver(draw);
  lab.addEventListener('close',()=>{
    halt();
    observer.disconnect();
    document.body.style.overflow=oldOverflow;
  });
  window.openCapacitorLab=()=>{
    if(lab.open)return;
    oldOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    lab.showModal();
    clear('Chọn linh kiện, sau đó nhấn Nạp tụ hoặc Xả tụ.');
    observer.observe(circuit);
    observer.observe(graph);
  };
})();
