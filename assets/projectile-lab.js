(() => {
  'use strict';

  const gravity = 9.81;
  const decimal = new Intl.NumberFormat('vi-VN', {minimumFractionDigits:2, maximumFractionDigits:2});
  const fixed = number => decimal.format(Math.abs(number) < .005 ? 0 : number);
  const parameters = [
    {id:'speed', label:'Tốc độ ban đầu v₀', unit:'m/s', min:5, max:30, step:1, value:18},
    {id:'angle', label:'Góc ném θ', unit:'°', min:0, max:80, step:1, value:45},
    {id:'height', label:'Độ cao ban đầu h₀', unit:'m', min:0, max:12, step:.5, value:2}
  ];

  function trajectory(speed, angle, height) {
    const radians = angle * Math.PI / 180;
    const vx = speed * Math.cos(radians);
    const vy = speed * Math.sin(radians);
    const topTime = vy / gravity;
    const duration = (vy + Math.sqrt(vy * vy + 2 * gravity * height)) / gravity;
    return {speed, angle, height, vx, vy, topTime, duration,
      peak:height + vy * topTime / 2, range:vx * duration};
  }

  const lab = document.createElement('dialog');
  lab.id = 'projectile-lab';
  lab.setAttribute('aria-labelledby','projectile-title');
  lab.innerHTML = `
    <header class="projectile-header">
      <button type="button" data-action="close" autofocus>← Vật lý</button>
      <h2 id="projectile-title">Quỹ đạo ném xiên</h2>
      <div class="projectile-actions">
        <button type="button" data-action="play" class="projectile-primary">Ném bóng</button>
        <button type="button" data-action="reset">Đặt lại</button>
      </div>
    </header>
    <div class="projectile-layout">
      <div class="projectile-view">
        <div class="projectile-legend">
          <span class="projectile-expected"><i></i>Quỹ đạo dự kiến</span>
          <span class="projectile-vx" data-vector-legend><i></i>vₓ · ngang</span>
          <span class="projectile-vy" data-vector-legend><i></i>vᵧ · đứng</span>
          <span class="projectile-velocity" data-vector-legend><i></i>v · tổng hợp</span>
        </div>
        <canvas class="projectile-stage" role="img" aria-label="Đồ thị quỹ đạo của bóng trên hệ trục x và y, cùng các véc-tơ vận tốc.">Đồ thị quỹ đạo ném xiên.</canvas>
        <dl class="projectile-meters">
          ${[['time','t','s'],['x','x','m'],['y','y','m'],['vx','vₓ','m/s'],['vy','vᵧ','m/s']].map(([id,label,unit]) =>
            `<div><dt>${label} <span class="projectile-meter-units">(${unit})</span></dt><dd data-read="${id}">—</dd></div>`).join('')}
        </dl>
      </div>
      <aside class="projectile-controls" aria-label="Điều khiển và kết quả">
        <section class="projectile-panel">
          <h3>Điều kiện ném</h3>
          ${parameters.map(({id,label,min,max,step,value}) => `
            <div class="projectile-range-title">
              <label for="projectile-${id}">${label}</label>
              <output for="projectile-${id}" data-setting="${id}"></output>
            </div>
            <div class="touch-stepper">
              <button type="button" data-step="-1" aria-label="Giảm ${label.toLowerCase()}">−</button>
              <input id="projectile-${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
              <button type="button" data-step="1" aria-label="Tăng ${label.toLowerCase()}">+</button>
            </div>`).join('')}
          <button type="button" data-action="vectors" aria-pressed="true">Véc-tơ vận tốc</button>
          <p class="projectile-status" role="status"></p>
        </section>
        <section class="projectile-panel">
          <h3>Kết quả lần ném</h3>
          <dl class="projectile-outcomes">
            <div><dt>Thời gian bay</dt><dd data-result="duration">—</dd></div>
            <div><dt>Độ cao cực đại</dt><dd data-result="peak">—</dd></div>
            <div><dt>Tầm xa</dt><dd data-result="range">—</dd></div>
          </dl>
          <div class="projectile-actions">
            <button type="button" data-action="record" disabled>Ghi kết quả</button>
            <button type="button" data-action="report">Báo cáo A4</button>
          </div>
          <div class="projectile-history" hidden>
            <table aria-label="Số liệu các lần ném">
              <thead><tr><th>Lần</th><th>v₀<br>(m/s)</th><th>θ<br>(°)</th><th>h₀<br>(m)</th><th>t<br>(s)</th><th>H<br>(m)</th><th>L<br>(m)</th></tr></thead>
              <tbody id="projectile-records"></tbody>
            </table>
            <p data-report-summary></p>
          </div>
        </section>
        <details class="projectile-panel projectile-theory">
          <summary>Lý thuyết ném xiên</summary>
          <p data-report-theory>Khi bỏ qua sức cản không khí, g = 9,81 m/s² hướng xuống. Ta có x = v₀ cosθ · t và y = h₀ + v₀ sinθ · t − gt²/2. Vận tốc ngang không đổi, còn vᵧ = v₀ sinθ − gt đổi dấu ở đỉnh. Tầm xa là x khi bóng chạm đất (y = 0).</p>
        </details>
      </aside>
    </div>`;
  document.body.append(lab);

  const find = selector => lab.querySelector(selector);
  const action = name => find(`[data-action="${name}"]`);
  const canvas = find('canvas');
  const ctx = canvas.getContext('2d', {alpha:false});
  const status = find('.projectile-status');
  const rows = find('#projectile-records');
  const readouts = ['time','x','y','vx','vy'].map(id => find(`[data-read="${id}"]`));
  const resultFields = ['duration','peak','range'].map(id => find(`[data-result="${id}"]`));
  const controls = parameters.map(param => {
    const input = find('#projectile-'+param.id);
    return {...param,input, minus:input.previousElementSibling, plus:input.nextElementSibling,
      valueLabel:find(`[data-setting="${param.id}"]`)};
  });

  let flight, phase = 'ready', elapsed = 0, startedAt, frame = 0;
  let saved = false, vectors = true, oldOverflow;
  let viewport = {width:0,height:0};

  function resize() {
    if (!lab.open || !ctx) return;
    const {width,height} = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1,2);
    viewport = {width,height};
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    paint();
  }

  const observer = new ResizeObserver(resize);

  function stroke(x1,y1,x2,y2,color,width=1) {
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function arrow(x,y,dx,dy,color,width=1.6) {
    const length = Math.hypot(dx,dy);
    if (length < 4) return;
    stroke(x,y,x+dx,y+dy,color,width);
    const head = Math.min(8,length*.42);
    const ux = dx/length, uy = dy/length;
    ctx.beginPath();
    ctx.moveTo(x+dx,y+dy);
    ctx.lineTo(x+dx-head*ux+head*.48*uy,y+dy-head*uy-head*.48*ux);
    ctx.lineTo(x+dx-head*ux-head*.48*uy,y+dy-head*uy+head*.48*ux);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function dot(x,y,r,color) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function landscape(width,height,ground) {
    const sky = ctx.createLinearGradient(0,0,0,ground+8);
    sky.addColorStop(0,'#091f2d');
    sky.addColorStop(.64,'#174753');
    sky.addColorStop(1,'#39756b');
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,width,height);
    const horizon = ground - 25;
    const silhouettes = [
      {color:'#3d6970',points:[0,0,.14,29,.22,15,.39,42,.58,2,.71,23,.85,47,1,19]},
      {color:'#245c5c',points:[0,11,.12,32,.25,8,.44,20,.63,5,.74,31,.9,10,1,22]},
      {color:'#174948',points:[0,6,.15,-1,.24,13,.43,2,.59,17,.76,-3,.93,11,1,6]}
    ];
    for (const {color,points} of silhouettes) {
      ctx.beginPath();
      ctx.moveTo(0,ground+11);
      for (let i=0;i<points.length;i+=2) ctx.lineTo(width*points[i],horizon-points[i+1]);
      ctx.lineTo(width,ground+11);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    const floor = ctx.createLinearGradient(0,ground,0,height);
    floor.addColorStop(0,'#296960');
    floor.addColorStop(1,'#102d37');
    ctx.fillStyle = floor;
    ctx.fillRect(0,ground+8,width,height-ground);
    stroke(0,ground+8,width,ground+8,'#6fa18b',1);
    stroke(0,ground+13,width,ground+13,'#458778',1);
  }

  function tickSpacing(scale) {
    const ideal = 65 / scale;
    const base = 10 ** Math.floor(Math.log10(ideal));
    return base * [1,2,5,10].find(value => value*base >= ideal);
  }

  function paint() {
    const {width,height} = viewport;
    if (!ctx || !flight || width<20 || height<20) return;
    const small = width<520;
    const ground = height-41;
    const left = small ? 32 : 47;
    const right = width-(small?27:52);
    const scale = Math.min((right-left)/Math.max(6,flight.range*1.08),(ground-46)/Math.max(5,flight.peak));
    const origin = left + (right-left-Math.max(6,flight.range*1.08)*scale)/2;
    const x = meters => origin+scale*meters;
    const y = meters => ground-scale*meters;
    landscape(width,height,ground);

    const step = tickSpacing(scale);
    const axisColor = '#b9d8dd';
    ctx.fillStyle = '#ddf2f2';
    ctx.font = `${small?11:13}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let distance=0; x(distance)<right-9; distance+=step) {
      const px = x(distance);
      stroke(px,32,px,ground,'#c7eced28');
      stroke(px,ground,px,ground+5,axisColor);
      ctx.fillText(Number(distance.toFixed(2)),px,ground+17);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let level=step; y(level)>33; level+=step) {
      const py = y(level);
      stroke(origin,py,right,py,'#c7eced28');
      stroke(origin-4,py,origin,py,axisColor);
      ctx.fillText(Number(level.toFixed(2)),origin-8,py);
    }
    arrow(origin,ground,right-origin,0,axisColor,1.25);
    arrow(origin,ground,0,26-ground,axisColor,1.25);
    ctx.textAlign = 'left';
    ctx.fillText('y (m)',origin-9,15);
    ctx.textAlign = 'right';
    ctx.fillText('x (m)',width-7,ground+23);

    const yAt = t => Math.max(0,flight.height+flight.vy*t-gravity*t*t/2);
    const ballX = x(flight.vx*elapsed), ballY = y(yAt(elapsed));
    const radius = small ? 8 : 12;
    const startingY = y(flight.height);
    if (flight.height > 0) {
      const standTop = Math.min(ground+7,startingY+radius);
      const stand = ctx.createLinearGradient(origin-19,0,origin+19,0);
      stand.addColorStop(0,'#42646b');
      stand.addColorStop(.5,'#88aaa7');
      stand.addColorStop(1,'#315a62');
      ctx.fillStyle = stand;
      ctx.fillRect(origin-15,standTop,30,ground+8-standTop);
      stroke(origin-23,standTop,origin+22,standTop,'#9cc6c2',4);
    }

    function trace(time, color, weight) {
      ctx.beginPath();
      ctx.moveTo(origin,startingY);
      ctx.quadraticCurveTo(x(flight.vx*time/2),startingY-scale*flight.vy*time/2,x(flight.vx*time),y(yAt(time)));
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    if (flight.duration > 0) {
      if (flight.angle > 0 && !small) {
        const radians = flight.angle * Math.PI / 180;
        stroke(origin,startingY,origin+52,startingY,'#98c3c7a0');
        ctx.beginPath();
        ctx.arc(origin,startingY,28,-radians,0);
        ctx.strokeStyle = '#b5d6d8';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = '#d2e6e7';
        ctx.textAlign = 'left';
        ctx.fillText(`θ = ${flight.angle}°`,origin+33,startingY-12);
      }
      ctx.setLineDash([5,7]);
      trace(flight.duration,'#d6edf0a8',1.65);
      ctx.setLineDash([]);
      const apexX = x(flight.vx*flight.topTime), apexY = y(flight.peak);
      if (flight.topTime > 0) {
        ctx.setLineDash([3,5]);
        stroke(apexX,apexY,apexX,ground,'#d0eceb65');
        ctx.setLineDash([]);
        dot(apexX,apexY,3,'#cee7e7');
        if (!small) {
          ctx.fillStyle = '#ddf2ef';
          ctx.textAlign = 'center';
          ctx.fillText('Đỉnh quỹ đạo',apexX,apexY-15);
        }
      }
      const endX = x(flight.range);
      dot(endX,ground,3.5,'#d6edf0');
    }
    if (elapsed > 0) {
      trace(elapsed,'#f7b36b42',8);
      trace(elapsed,'#ffc77e',2.9);
    }
    if (vectors && phase !== 'landed') {
      const verticalSpeed = gravity*elapsed-flight.vy;
      const verticalRoom = verticalSpeed < 0 ? ballY-9 : height-ballY-9;
      const arrowScale = Math.min(4.1,width/100,(width-ballX-9)/flight.vx,verticalRoom/Math.abs(verticalSpeed));
      const horizontal = flight.vx*arrowScale;
      const vertical = verticalSpeed*arrowScale;
      arrow(ballX,ballY,horizontal,0,'#75e9f2',2);
      arrow(ballX,ballY,0,vertical,'#ffa7bd',2);
      if (Math.abs(vertical)>4) arrow(ballX,ballY,horizontal,vertical,'#ffd783',2.4);
    }
    dot(ballX,ballY,radius*1.8,'#ffab5c19');
    const ball = ctx.createRadialGradient(ballX-radius*.3,ballY-radius*.4,radius*.12,ballX,ballY,radius);
    ball.addColorStop(0,'#fff5c7');
    ball.addColorStop(.38,'#ffb861');
    ball.addColorStop(.8,'#e77639');
    ball.addColorStop(1,'#9e3f25');
    dot(ballX,ballY,radius,ball);
    ctx.lineCap = 'butt';
  }

  function draw() {
    const values = [elapsed,flight.vx*elapsed,
      Math.max(0,flight.height+flight.vy*elapsed-gravity*elapsed*elapsed/2),flight.vx,flight.vy-gravity*elapsed];
    values.forEach((value,i) => {
      const display = fixed(value);
      if (readouts[i].textContent !== display) readouts[i].textContent = display;
    });
    paint();
  }

  function updateControls(message) {
    const locked = phase === 'running' || phase === 'paused';
    const label = {ready:'Ném bóng',running:'Tạm dừng',paused:'Tiếp tục',landed:'Ném lại'};
    action('play').textContent = label[phase];
    action('play').disabled = !flight.duration;
    action('record').disabled = phase !== 'landed' || saved;
    controls.forEach(({input,unit,valueLabel,minus,plus,min,max}) => {
      const title = `${input.value}${unit==='°'?'':' '}${unit}`.replace('.',',');
      valueLabel.value = title;
      input.setAttribute('aria-valuetext',title);
      input.disabled = locked;
      minus.disabled = locked || +input.value === min;
      plus.disabled = locked || +input.value === max;
    });
    if (message) status.textContent = message;
    const units = ['s','m','m'];
    [flight.duration,flight.peak,flight.range].forEach((value,i) => {
      resultFields[i].textContent = phase === 'landed' ? `${fixed(value)} ${units[i]}` : '—';
    });
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    elapsed = 0;
    saved = false;
    phase = 'ready';
    flight = trajectory(...controls.map(({input}) => +input.value));
    updateControls(flight.duration ? 'Điều chỉnh thông số rồi ném bóng.' : 'Tăng góc ném hoặc độ cao để bóng có thời gian bay.');
    draw();
  }

  function tick(now) {
    startedAt ??= now-elapsed*1000;
    elapsed = Math.min(flight.duration,(now-startedAt)/1000);
    if (elapsed >= flight.duration) {
      frame = 0;
      phase = 'landed';
      updateControls('Bóng đã chạm đất. Có thể ghi kết quả lần ném.');
    } else {
      frame = requestAnimationFrame(tick);
    }
    draw();
  }

  action('play').onclick = () => {
    if (phase === 'running') {
      cancelAnimationFrame(frame);
      frame = 0;
      phase = 'paused';
      updateControls('Đã tạm dừng. Tiếp tục để kết thúc lần ném hoặc đặt lại để đổi thông số.');
      return;
    }
    if (phase === 'landed') reset();
    if (!flight.duration) return;
    phase = 'running';
    startedAt = undefined;
    updateControls('Bóng đang bay.');
    frame = requestAnimationFrame(tick);
  };

  controls.forEach(({input,minus,plus}) => {
    input.addEventListener('input',reset);
    minus.onclick = () => { input.stepDown(); reset(); };
    plus.onclick = () => { input.stepUp(); reset(); };
  });
  action('reset').onclick = reset;
  action('vectors').onclick = () => {
    vectors = !vectors;
    action('vectors').setAttribute('aria-pressed',vectors);
    lab.querySelectorAll('[data-vector-legend]').forEach(item => item.hidden = !vectors);
    paint();
  };
  action('record').onclick = () => {
    if (phase !== 'landed' || saved) return;
    saved = true;
    const {speed,angle,height,duration,peak,range} = flight;
    const row = rows.insertRow();
    [rows.rows.length,speed,angle,String(height).replace('.',','),fixed(duration),fixed(peak),fixed(range)]
      .forEach(value => row.insertCell().textContent = value);
    find('[data-report-summary]').textContent = `Lần ném vừa ghi có thời gian bay ${fixed(duration)} s, độ cao cực đại ${fixed(peak)} m và tầm xa ${fixed(range)} m.`;
    find('.projectile-history').hidden = false;
    updateControls('Đã ghi kết quả vào bảng và báo cáo.');
  };
  action('report').onclick = () => window.labReport(lab.id);
  action('close').onclick = () => lab.close();
  lab.addEventListener('close',() => {
    cancelAnimationFrame(frame);
    frame = 0;
    observer.disconnect();
    document.body.style.overflow = oldOverflow;
  });
  window.openProjectileLab = () => {
    if (lab.open) return;
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    lab.showModal();
    reset();
    resize();
    observer.observe(canvas);
  };
})();
