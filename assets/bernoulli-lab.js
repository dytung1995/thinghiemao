(() => {
  'use strict';

  const rho = 1000, g = 9.81, wide = .04;
  const sceneWidth = 1000, sceneHeight = 506, pipeStart = 157, pipeEnd = 889;
  const area = diameter => Math.PI * diameter ** 2 / 4;
  const stages = [
    {x:.11, label:'Ống rộng', short:'Ống rộng'},
    {x:.31, label:'Đoạn thu', short:'Đoạn thu'},
    {x:.50, label:'Họng ống', short:'Họng'},
    {x:.69, label:'Đoạn loe', short:'Đoạn loe'},
    {x:.89, label:'Ống rộng', short:'Ống rộng'}
  ];
  const controls = [
    {id:'height',label:'Độ cao mặt nước H₀',unit:'cm',min:20,max:60,step:5,value:40},
    {id:'valve',label:'Độ mở van',unit:'%',min:0,max:100,step:5,value:35},
    {id:'throat',label:'Đường kính họng D₃',unit:'cm',min:1.6,max:3.4,step:.2,value:2}
  ];
  const colors = {static:'#236bc5',dynamic:'#916104',total:'#108660'};
  const format = [0,1,2,3].map(digits => new Intl.NumberFormat('vi-VN',{minimumFractionDigits:digits,maximumFractionDigits:digits}));
  const num = (value,digits=2) => format[digits].format(value);
  const show = (value,unit,digits=2) => num(value,digits)+' '+unit;

  function solve({height,valve,throat}) {
    const head = height/100, diameter = throat/100;
    const opening = valve/100;
    // Represent the downstream valve by an effective discharge area.
    const dischargeArea = area(diameter) * (.95*26*opening/(5+21*opening));
    const flow = dischargeArea * Math.sqrt(2*g*head);
    const total = rho*g*head/1000;
    function diameterAt(x) {
      const blend = Math.max(0,Math.min(1,(Math.abs(x-.5)-.07)/.21));
      return diameter + (wide-diameter)*blend*blend*(3-2*blend);
    }
    function at(x) {
      const v = flow/area(diameterAt(x));
      const dynamicHead = v*v/(2*g);
      const dynamic = .5*rho*v*v/1000;
      return {v, dynamicHead, dynamic, pressure:total-dynamic, staticHead:head-dynamicHead};
    }
    const points = stages.map(({x}) => at(x));
    return {head, flow, total, ratio:area(wide)/area(diameter), diameterAt, at, points};
  }

  const lab = document.createElement('dialog');
  lab.id = 'bernoulli-lab';
  lab.setAttribute('aria-labelledby','bn-title');
  lab.innerHTML = `
    <header class="bn-header">
      <button type="button" data-action="close" autofocus>← Vật lý</button>
      <h2 id="bn-title">Định luật Bernoulli – Ống Venturi</h2>
      <button type="button" data-action="reset">Đặt lại</button>
    </header>
    <div class="bn-layout">
      <div class="bn-visual">
        <canvas class="bn-stage" role="img" aria-label="Bình cấp nước và ống Venturi nằm ngang với năm cặp ống đo áp. Ống xanh lam đo áp suất tĩnh, ống xanh lục đo áp suất toàn phần.">Ống Venturi với năm vị trí đo.</canvas>
        <div class="bn-stations" role="group" aria-label="Chọn vị trí đo">
          ${stages.map(({short},i) => `<button type="button" data-station="${i}">${i+1} · ${short}</button>`).join('')}
        </div>
        <section class="bn-chart" aria-label="Đồ thị áp suất">
          <div class="bn-chart-header">
            <h3>Áp suất dọc theo ống (kPa)</h3>
            <div class="bn-legend">
              <span class="bn-static"><i></i>Áp tĩnh p</span>
              <span class="bn-dynamic"><i></i>Động áp ½ρv²</span>
              <span class="bn-total"><i></i>Toàn phần p₀</span>
            </div>
          </div>
          <canvas class="bn-plot" role="img" aria-label="Đồ thị áp suất tĩnh, động áp và áp suất toàn phần theo vị trí từ 0 đến 100 phần trăm chiều dài ống.">Đồ thị ba thành phần áp suất dọc theo ống.</canvas>
        </section>
      </div>
      <aside class="bn-controls" aria-label="Điều khiển và kết quả">
        <section class="bn-panel">
          <h3>Đồng hồ đo</h3>
          <dl class="bn-readings">
            ${[
              ['flow','Lưu lượng Q','#83f5c0'],['v1','Vận tốc v₁','#a0d3ff'],
              ['v3','Vận tốc v₃ · họng','#ffc0df'],['pressure','Áp tĩnh 1 / 3 (kPa)','#a0d3ff'],
              ['dynamic','Động áp 1 / 3 (kPa)','#ffdc8f'],['total','Toàn phần 1 / 3 (kPa)','#83f5c0']
            ].map(([key,label,color]) => `<div class="bn-meter" style="--bn-value:${color}"><dt>${label}</dt><dd data-read="${key}">—</dd></div>`).join('')}
          </dl>
          <div class="bn-point">
            <p><strong data-read="station"></strong> <span data-read="point"></span></p>
            <p data-read="continuity"></p>
          </div>
        </section>
        <section class="bn-panel">
          <h3>Điều chỉnh ống Venturi</h3>
          ${controls.map(({id,label,min,max,step,value}) => `
            <div class="bn-range-title"><label for="bn-${id}">${label}</label><output for="bn-${id}"></output></div>
            <div class="touch-stepper">
              <button type="button" aria-label="Giảm ${label.toLowerCase()}">−</button>
              <input id="bn-${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
              <button type="button" aria-label="Tăng ${label.toLowerCase()}">+</button>
            </div>`).join('')}
          <div class="bn-actions">
            <button type="button" data-action="record" class="bn-primary">Ghi kết quả</button>
            <button type="button" data-action="report">Báo cáo A4</button>
          </div>
          <div class="bn-history" hidden>
            <table aria-label="Các lần đo đã ghi">
              <thead><tr><th>Lần</th><th>Điều kiện</th><th>Q (L/s)</th><th>v₁ / v₃ (m/s)</th><th>p₁ / p₃ (kPa)</th><th>p₀ (kPa)</th></tr></thead>
              <tbody id="bernoulli-records"></tbody>
            </table>
            <p data-report-summary></p>
          </div>
          <p class="bn-status" role="status" aria-live="polite"></p>
        </section>
        <details class="bn-panel bn-theory">
          <summary>Lý thuyết và cách đọc cột áp</summary>
          <p data-report-theory>Với nước chảy ổn định qua ống nằm ngang, A·v = Q. Khi bỏ qua tổn thất trong đoạn đo, p + ½ρv² không đổi. Áp suất được tính so với khí quyển. Ống xanh lam biểu thị p/(ρg), ống Pitot xanh lục biểu thị p/(ρg) + v²/(2g). Chênh lệch hai mực nước là v²/(2g).</p>
          <p class="bn-setting-note">Ống rộng D₁ = 4 cm. Van được mô phỏng bằng diện tích thoát hiệu dụng ở cuối ống để giữ các cột áp trong dải quan sát. H₀ đo từ trục ống đến mặt nước trong bình cấp.</p>
        </details>
      </aside>
    </div>`;
  document.body.append(lab);

  const find = selector => lab.querySelector(selector);
  const action = name => find(`[data-action="${name}"]`);
  const meters = new Map([...lab.querySelectorAll('[data-read]')].map(node => [node.dataset.read,node]));
  const stationButtons = [...lab.querySelectorAll('[data-station]')];
  const tank = find('.bn-stage'), plot = find('.bn-plot');
  const tankContext = tank.getContext('2d',{alpha:false}), plotContext = plot.getContext('2d',{alpha:false});
  const rows = find('#bernoulli-records');
  const values = {};
  let state, selected = 2, frame = 0, oldOverflow, travel = [];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function fit(canvas,ctx) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!ctx || !w || !h) return null;
    const ratio = Math.min(devicePixelRatio || 1,2);
    const bw = Math.round(w*ratio), bh = Math.round(h*ratio);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.lineCap = ctx.lineJoin = 'round';
    return {w,h};
  }

  function sceneScale(w,h) {
    return Math.min(w/sceneWidth,h/sceneHeight);
  }

  function line(ctx,points,color,weight=1,dash=[]) {
    ctx.beginPath();
    points.forEach(([x,y],index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function rect(ctx,x,y,w,h,fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x,y,w,h);
  }

  function softRect(ctx,x,y,w,h,r,fill,border) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function gradient(ctx,x1,y1,x2,y2,stops) {
    const paint = ctx.createLinearGradient(x1,y1,x2,y2);
    stops.forEach((color,index) => paint.addColorStop(index/(stops.length-1),color));
    return paint;
  }

  function dot(ctx,x,y,r,fill) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function tag(ctx,x,y,text,color,size=17) {
    ctx.font = `700 ${size}px Arial`;
    ctx.textBaseline = 'middle';
    const width = ctx.measureText(text).width+18;
    softRect(ctx,Math.min(x,990-width),y-13,width,26,7,'#ffffffed','#b6cddb');
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(text,Math.min(x,990-width)+9,y);
  }

  function recalcTravel() {
    travel = [0];
    for (let i=1;i<=96;i++) travel.push(travel.at(-1)+area(state.diameterAt((i-.5)/96)));
    const max = travel.at(-1);
    travel = travel.map(amount => amount/max);
  }

  function positionFor(t) {
    let low = 0, high = travel.length-1;
    while (high-low>1) {
      const mid = (low+high)>>1;
      if (travel[mid] < t) low = mid;
      else high = mid;
    }
    return (low+(t-travel[low])/(travel[high]-travel[low]))/(travel.length-1);
  }

  function paintTank(now=0) {
    const bounds = fit(tank,tankContext);
    if (!bounds) return;
    const {w,h} = bounds;
    const ctx = tankContext, scale = sceneScale(w,h), narrow = w < 570;
    const offsetX = (w-sceneWidth*scale)/2, offsetY = (h-sceneHeight*scale)/2;
    rect(ctx,0,0,w,h,gradient(ctx,0,offsetY,0,h-offsetY,['#fbfdff','#e8f3fb','#dcecf8']));
    ctx.translate(offsetX,offsetY);
    ctx.scale(scale,scale);
    const margin = offsetX/scale;
    for(let x=20-margin;x<sceneWidth+margin;x+=34) line(ctx,[[x,35],[x,478]],'#f6fbff93');
    for(let y=35;y<476;y+=34) line(ctx,[[-margin,y],[sceneWidth+margin,y]],'#c1d9ec65');

    const start = pipeStart, end = pipeEnd, axis = 365, pixelsPerMeter = 427;
    const xAt = part => start+(end-start)*part;
    const yAt = head => axis-head*pixelsPerMeter;
    const surface = yAt(state.head);
    const radius = x => state.diameterAt(x)*1150;
    const moving = !reducedMotion.matches && state.flow > 0;
    const blue = gradient(ctx,0,axis-52,0,axis+52,['#75bcea','#b7e5ff','#82baf0','#5b93d8']);

    softRect(ctx,37,92,121,346,8,'#b9d9ec58','#94b5cb');
    rect(ctx,44,surface,107,431-surface,gradient(ctx,0,surface,0,431,['#a1dffa','#5796d3','#5879ac']));
    line(ctx,[[44,surface],[151,surface]],'#63c8e8',3);
    line(ctx,[[49,surface+5],[49,427]],'#d4effa8a',3);
    line(ctx,[[39,107],[126,107],[126,surface-2]],'#486580',9);
    line(ctx,[[39,105],[124,105],[124,surface-3]],'#b2d5ef',3);
    line(ctx,[[112,surface],[112,420]],'#718ea6',9);
    line(ctx,[[111,surface],[111,417]],'#cee3ed',2);
    rect(ctx,44,439,108,10,'#37586d');
    rect(ctx,51,447,10,32,'#57758d');
    rect(ctx,134,447,10,32,'#57758d');
    tag(ctx,31,55,`H₀ = ${num(values.height,0)} cm`,'#0d6852',17);
    if (!narrow) tag(ctx,36,surface-19,'Ống tràn','#355a7b',15);

    const profile = Array.from({length:97},(_,i) => [xAt(i/96),radius(i/96)]);
    function outline() {
      ctx.beginPath();
      profile.forEach(([x,r],i) => i ? ctx.lineTo(x,axis-r) : ctx.moveTo(x,axis-r));
      for(let i=profile.length-1;i>=0;i--) {
        const [x,r]=profile[i];
        ctx.lineTo(x,axis+r);
      }
      ctx.closePath();
    }
    outline();
    ctx.fillStyle = blue;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for(let i=0;i<135;i++) {
      const origin = ((i*47)%149)/149;
      const f = (origin+(moving ? now*.00052*state.points[0].v : 0))%1;
      const pos = positionFor(f);
      const offset = Math.sin(i*87.23)*radius(pos)*.88;
      const width = 2.6+(i%5)*.85+1.6*state.at(pos).v;
      line(ctx,[[xAt(pos),axis+offset],[xAt(pos)+width,axis+offset]],i%7===2?'#eaf3a5aa':'#eafcffb4',i%3===0 ? 1.4 : 2.3);
    }
    ctx.restore();
    outline();
    ctx.strokeStyle = '#376e9b';
    ctx.lineWidth = 4;
    ctx.stroke();
    line(ctx,profile.map(([x,r])=>[x,axis-r+4]),'#ddf4ffb8',2.5);
    softRect(ctx,start-7,axis-52,13,104,4,gradient(ctx,start-8,0,start+6,0,['#2c4d68','#b6d5e8','#405d75']));
    softRect(ctx,end-6,axis-52,13,104,4,gradient(ctx,end-6,0,end+6,0,['#2c4d68','#d1e4ee','#3e5c75']));

    line(ctx,[[154,surface],[901,surface]],'#15956d',1.6,[10,7]);
    const pressureLine = [];
    stages.forEach(({x},index) => {
      const point = state.points[index], px = xAt(x), active = index === selected;
      const staticY = yAt(point.staticHead);
      pressureLine.push([px-5,staticY]);
      const upper = 61;
      const glass = '#eafdff9c';
      softRect(ctx,px-12,upper,14,axis-upper,3,glass,active?'#145ebc':'#6fa1ca');
      rect(ctx,px-10,staticY,10,axis-staticY,gradient(ctx,px-12,0,px+1,0,['#bfe7fb','#3e89d6']));
      line(ctx,[[px-12,staticY],[px+1,staticY]],'#1065bb',2.4);
      dot(ctx,px-5,axis,3.75,'#155fa9');
      softRect(ctx,px+12,upper+9,13,axis+1-upper-9,3,glass,active?'#956209':'#b7a36e');
      rect(ctx,px+14,surface,9,axis-surface,gradient(ctx,px+12,0,px+26,0,['#8de5b1','#22ab8b']));
      line(ctx,[[px+12,surface],[px+24,surface]],'#14865c',2.2);
      line(ctx,[[px+19,axis-1],[px+19,axis+8],[px+5,axis+8]],'#9a711a',4.5);
      line(ctx,[[px+19,axis-1],[px+19,axis+8],[px+5,axis+8]],'#bff3ce',2.5);
      dot(ctx,px-4,38,active?17:15,active?'#15499b':'#d7eafb');
      ctx.fillStyle = active?'#ffffff':'#144c84';
      ctx.font = `700 ${narrow?24:19}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(index+1,px-4,38.5);
    });
    line(ctx,pressureLine,'#236bc5',2.3,[5,6]);
    const station = stages[selected];
    const point = state.points[selected];
    if (!narrow && point.dynamicHead >= .025) {
      const x = xAt(station.x)+34, bottom = yAt(point.staticHead);
      line(ctx,[[x,surface+1],[x,bottom-1]],'#9c7224',1.9);
      line(ctx,[[x-5,surface],[x+5,surface]],'#9c7224',1.9);
      line(ctx,[[x-5,bottom],[x+5,bottom]],'#9c7224',1.9);
      tag(ctx,x+7,(bottom+surface)/2,`v²/2g = ${show(point.dynamicHead*100,'cm',1)}`,'#7e520d',15);
    }

    softRect(ctx,end+6,axis-18,60,36,5,gradient(ctx,0,axis-18,0,axis+18,['#9cb7cd','#375372','#1f3c55']),'#224967');
    line(ctx,[[end+38,axis+1],[end+75,axis+1],[end+75,axis+38]],'#344f6a',13);
    line(ctx,[[end+37,axis-2],[end+74,axis-2],[end+74,axis+34]],'#9fbccd',3);
    line(ctx,[[end+25,axis-39],[end+25,axis-18]],'#32516f',7);
    dot(ctx,end+25,axis-50,15,'#a52834');
    ctx.save();
    ctx.translate(end+25,axis-50);
    ctx.rotate(values.valve/100*Math.PI/2);
    line(ctx,[[-22,0],[22,0]],'#7f152a',7);
    line(ctx,[[-20,-2],[20,-2]],'#f17b74',2.2);
    ctx.restore();
    tag(ctx,896,axis-82,`Van ${values.valve}%`,'#a31e30',narrow?18:15);
    softRect(ctx,913,435,73,44,6,'#b5deef43','#98b9d0');
    rect(ctx,917,465,65,10,'#8ac8e6');
    if (state.flow > 0) {
      line(ctx,[[end+75,axis+38],[end+75,465]],'#409fd6',2+values.valve/25);
      line(ctx,[[end+74,axis+40],[end+74,462]],'#d6f4ff',1.3);
    }
    if (!narrow) tag(ctx,902,492,'Bình hứng','#365d79',14);
  }

  function paintPlot() {
    const bounds = fit(plot,plotContext);
    if (!bounds) return;
    const {w,h} = bounds, ctx = plotContext;
    let left=35, right=w-14;
    if (w >= 570) {
      const scale = sceneScale(tank.clientWidth,tank.clientHeight);
      const offset = (tank.clientWidth-sceneWidth*scale)/2 + tank.offsetLeft-plot.offsetLeft;
      left = Math.max(left,offset+pipeStart*scale);
      right = Math.min(right,offset+pipeEnd*scale);
    }
    const top=9, bottom=h-30;
    const tick = state.total > 4.5 ? 2 : 1;
    const max = Math.ceil((state.total+.18)/tick)*tick;
    const x = part => left+(right-left)*part;
    const y = value => bottom-(bottom-top)*value/max;
    rect(ctx,0,0,w,h,'#ffffff');
    rect(ctx,left,top,right-left,bottom-top,'#f1f7fc');
    ctx.font = '11px Arial';
    ctx.fillStyle = '#4d6578';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for(let value=0;value<=max;value+=tick) {
      line(ctx,[[left,y(value)],[right,y(value)]],'#cdddeb');
      ctx.fillText(value,left-6,y(value));
    }
    ctx.textAlign = 'center';
    for(let i=0;i<=5;i++) {
      line(ctx,[[x(i/5),top],[x(i/5),bottom]],'#d4e2ed');
      ctx.fillText(i*20,x(i/5),bottom+9);
    }
    line(ctx,[[left,top],[left,bottom],[right,bottom]],'#6c859a',1.25);
    for (const [i,{x:part}] of stages.entries()) {
      line(ctx,[[x(part),top],[x(part),bottom]],i===selected?'#5d89ad':'#a7bacb',i===selected?1.5:1,[4,4]);
    }
    const readings = Array.from({length:97},(_,i) => state.at(i/96));
    line(ctx,readings.map(({pressure},i) => [x(i/96),y(pressure)]),colors.static,2.5);
    line(ctx,readings.map(({dynamic},i) => [x(i/96),y(dynamic)]),colors.dynamic,2.3,[5,4]);
    line(ctx,[[left,y(state.total)],[right,y(state.total)]],colors.total,2.1,[2,4]);
    dot(ctx,x(stages[selected].x),y(state.points[selected].pressure),3.8,colors.static);
    ctx.textAlign = 'right';
    ctx.fillText('Vị trí (%)',right,bottom+21);
  }

  function animate(now) {
    paintTank(now);
    frame = requestAnimationFrame(animate);
  }

  function syncAnimation() {
    const animateFlow = lab.open && state.flow > 0 && !reducedMotion.matches;
    if (animateFlow && !frame) frame = requestAnimationFrame(animate);
    if (!animateFlow) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function redraw() {
    if (!lab.open) return;
    paintTank(performance.now());
    paintPlot();
  }

  const pressurePair = key => num(state.points[0][key])+' / '+num(state.points[2][key]);
  function updateReadings() {
    const [upstream,,throat] = state.points;
    const point = state.points[selected];
    const stat = stages[selected];
    const displayed = {
      flow:show(state.flow*1000,'L/s',3),
      v1:show(upstream.v,'m/s'),
      v3:show(throat.v,'m/s'),
      pressure:pressurePair('pressure'),
      dynamic:pressurePair('dynamic'),
      total:num(state.total)+' / '+num(state.total),
      station:`Điểm ${selected+1} · ${stat.label}`,
      point:`v = ${show(point.v,'m/s')}, p = ${show(point.pressure,'kPa')}, chênh cột áp ${show(point.dynamicHead*100,'cm',1)}.`,
      continuity:`A₁v₁ = A₃v₃ · A₁/A₃ = ${num(state.ratio)}`
    };
    for(const [key,text] of Object.entries(displayed)) meters.get(key).textContent = text;
    stationButtons.forEach((button,i) => button.setAttribute('aria-pressed',selected===i));
  }

  const inputs = controls.map(setting => {
    const {id,min,max,unit} = setting;
    const input = find('#bn-'+id), output = find(`output[for="bn-${id}"]`);
    const minus = input.previousElementSibling, plus = input.nextElementSibling;
    function sync() {
      values[id] = +input.value;
      output.value = show(values[id],unit,id==='throat'?1:0);
      input.setAttribute('aria-valuetext',output.value);
      minus.disabled = values[id] === min;
      plus.disabled = values[id] === max;
    }
    function change() { sync(); update(); }
    input.oninput = change;
    minus.onclick = () => { input.stepDown(); change(); };
    plus.onclick = () => { input.stepUp(); change(); };
    return {input,setting,sync};
  });

  function update() {
    state = solve(values);
    recalcTravel();
    updateReadings();
    redraw();
    syncAnimation();
  }

  function reset() {
    selected = 2;
    inputs.forEach(({input,setting,sync}) => { input.value = setting.value; sync(); });
    find('.bn-status').textContent = '';
    update();
  }

  stationButtons.forEach((button,i) => button.onclick = () => {
    selected = i;
    updateReadings();
    redraw();
  });
  action('reset').onclick = reset;
  action('close').onclick = () => lab.close();
  action('report').onclick = () => window.labReport(lab.id);
  action('record').onclick = () => {
    const row = rows.insertRow();
    const experiment = `H₀ ${show(values.height,'cm',0)} · Van ${show(values.valve,'%',0)} · D₃ ${show(values.throat,'cm',1)}`;
    [rows.rows.length,experiment,num(state.flow*1000,3),pressurePair('v'),pressurePair('pressure'),num(state.total)]
      .forEach(value => row.insertCell().textContent = value);
    const [upstream,,throat] = state.points;
    const conclusion = state.flow > 0 ?
      `Vận tốc tại họng ${show(throat.v,'m/s')} lớn hơn ở đoạn rộng ${show(upstream.v,'m/s')}. Áp tĩnh tại họng giảm từ ${show(upstream.pressure,'kPa')} xuống ${show(throat.pressure,'kPa')}.` :
      'Khi van đóng, nước đứng yên và áp tĩnh bằng nhau tại cả năm điểm.';
    find('[data-report-summary]').textContent = conclusion + ` Áp suất toàn phần ở mỗi điểm là ${show(state.total,'kPa')}.`;
    find('.bn-history').hidden = false;
    find('.bn-status').textContent = 'Đã ghi kết quả vào bảng và báo cáo.';
  };

  const observer = new ResizeObserver(redraw);
  reducedMotion.addEventListener('change', () => {
    if (!lab.open) return;
    redraw();
    syncAnimation();
  });
  lab.addEventListener('close',() => {
    cancelAnimationFrame(frame);
    frame = 0;
    observer.disconnect();
    document.body.style.overflow = oldOverflow;
  });
  window.openBernoulliLab = () => {
    if (lab.open) return;
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    lab.showModal();
    reset();
    observer.observe(tank);
    observer.observe(plot);
  };
})();
