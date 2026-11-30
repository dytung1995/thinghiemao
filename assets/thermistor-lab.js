(() => {
  'use strict';

  const minTemp = 0, maxTemp = 120, standard = 25, knee = 75;
  const ntcColor = '#156cbb', ptcColor = '#9b6208';
  const decimal = new Intl.NumberFormat('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const axisNumber = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
  const reportPair = value => decimal.format(value)+' kΩ';

  function ntc(celsius) {
    const kelvin = celsius+273.15;
    return 10*Math.exp(3950*(1/kelvin-1/298.15));
  }

  function ptc(celsius) {
    const base = 1+.003*(celsius-standard);
    return base*Math.exp(Math.max(0,celsius-knee)/20);
  }

  const technology = SUBJECT_CATALOG.technology;
  const topic = technology.topics.find(group => group.experiments.some(exp => exp.id === 'resistor-colors'));
  topic.experiments.push({
    id:'thermistor',ready:true,code:'CN-NTC-PTC',
    titleVi:'Điện trở nhiệt NTC và PTC',titleEn:'NTC and PTC Thermistors',
    descVi:'Thay đổi nhiệt độ và so sánh số chỉ ôm kế, đồ thị điện trở của NTC và PTC gốm.',
    descEn:'Compare the resistance of a bead NTC and ceramic switching PTC as temperature changes.',
    keywords:'nhiệt điện trở nhiệt trở cảm biến nhiệt thermistor',
    thumbImage:'assets/thermistor.webp',
    report:{
      goal:'So sánh chiều và mức độ thay đổi điện trở theo nhiệt độ của NTC và PTC gốm trong dải mô phỏng.',
      apparatus:'Hai điện trở nhiệt NTC và PTC gốm, buồng nhiệt, nhiệt kế và hai ôm kế mô phỏng.',
      procedure:'Đặt cùng nhiệt độ cho hai linh kiện, đọc và ghi hai điện trở. Đổi nhiệt độ, lặp lại phép đo ở dưới và trên 75 °C. Đối chiếu số đo với đồ thị R theo T.'
    }
  });

  const lab = document.createElement('dialog');
  lab.id = 'thermistor-lab';
  lab.setAttribute('aria-labelledby','therm-title');
  lab.innerHTML = `
    <header class="therm-header">
      <button type="button" data-action="close" autofocus>← Công nghệ</button>
      <h2 id="therm-title">Điện trở nhiệt NTC và PTC</h2>
      <button type="button" data-action="reset">Đặt lại</button>
    </header>
    <div class="therm-layout">
      <div class="therm-view">
        <canvas class="therm-scene" role="img" aria-label="Điện trở NTC dạng hạt và PTC dạng đĩa nằm trong cùng một buồng nhiệt.">Buồng nhiệt và hai điện trở.</canvas>
        <dl class="therm-readings">
          <div><dt>Nhiệt độ</dt><dd data-read="temperature">—</dd></div>
          <div class="therm-ntc"><dt>Ôm kế NTC</dt><dd data-read="ntc">—</dd></div>
          <div class="therm-ptc"><dt>Ôm kế PTC</dt><dd data-read="ptc">—</dd></div>
        </dl>
        <section class="therm-chart">
          <div class="therm-chart-header">
            <h3>Điện trở theo nhiệt độ</h3>
            <div class="therm-legend"><span class="therm-ntc"><i></i>NTC</span><span class="therm-ptc"><i></i>PTC gốm</span></div>
          </div>
          <canvas class="therm-plot" role="img" aria-label="Đồ thị điện trở theo nhiệt độ của NTC và PTC gốm.">Đồ thị R(T).</canvas>
        </section>
      </div>
      <aside class="therm-controls" aria-label="Điều khiển và kết quả">
        <section class="therm-panel">
          <h3>Điều kiện đo</h3>
          <div class="therm-setting">
            <label for="therm-temperature">Nhiệt độ buồng</label>
            <output for="therm-temperature"></output>
          </div>
          <div class="touch-stepper">
            <button type="button" data-action="lower" aria-label="Giảm nhiệt độ 1 °C">−</button>
            <input id="therm-temperature" type="range" min="${minTemp}" max="${maxTemp}" step="1" value="${standard}">
            <button type="button" data-action="higher" aria-label="Tăng nhiệt độ 1 °C">+</button>
          </div>
          <strong>Thang điện trở</strong>
          <div class="therm-actions therm-options" role="group" aria-label="Thang điện trở">
            <button type="button" data-scale="linear">Tuyến tính</button>
            <button type="button" data-scale="log">Logarit</button>
          </div>
          <p class="therm-status" data-observation></p>
        </section>
        <section class="therm-panel">
          <h3>Số liệu mô phỏng</h3>
          <div class="therm-actions">
            <button type="button" data-action="record" class="therm-primary">Ghi kết quả</button>
            <button type="button" data-action="report">Báo cáo A4</button>
          </div>
          <div class="therm-log" hidden>
            <table aria-label="Điện trở của các lần đo đã ghi">
              <thead><tr><th>Lần</th><th>T (°C)</th><th>NTC (kΩ)</th><th>PTC (kΩ)</th></tr></thead>
              <tbody id="thermistor-records"></tbody>
            </table>
            <p data-report-summary></p>
          </div>
          <p class="therm-status" role="status"></p>
        </section>
        <details class="therm-panel therm-theory">
          <summary>Đặc tính của NTC và PTC</summary>
          <p data-report-theory>NTC có hệ số nhiệt âm nên điện trở giảm khi nóng lên. Mẫu NTC dùng R₂₅ = 10 kΩ, B = 3.950 K và công thức R(T) = R₂₅·exp[B(1/T − 1/298,15)], với T tính bằng kelvin. Mẫu PTC gốm dùng R₂₅ = 1 kΩ. Điện trở của mẫu tăng nhẹ ở nhiệt độ thấp và tăng nhanh từ mốc minh họa 75 °C.</p>
          <p>Các linh kiện được xem là đã cân bằng với nhiệt độ buồng. Mô hình bỏ qua sự tự nung nóng do dòng đo.</p>
        </details>
      </aside>
    </div>`;
  document.body.append(lab);

  const find = selector => lab.querySelector(selector);
  const action = name => find(`[data-action="${name}"]`);
  const scene = find('.therm-scene'), plot = find('.therm-plot');
  const sceneCtx = scene.getContext('2d',{alpha:false}), plotCtx = plot.getContext('2d',{alpha:false});
  const range = find('#therm-temperature');
  const rows = find('#thermistor-records');
  const scaleButtons = [...lab.querySelectorAll('[data-scale]')];
  const temperatureValue = find('[data-read=temperature]');
  const ntcValue = find('[data-read=ntc]'), ptcValue = find('[data-read=ptc]');
  const selectorOutput = find('output[for=therm-temperature]');
  let temperature = standard, scale = 'log', oldOverflow;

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

  function line(ctx,points,color,width=1,dash=[]) {
    ctx.beginPath();
    points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function rectangle(ctx,x,y,w,h,r,fill,edge) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  function ellipse(ctx,x,y,rx,ry,fill) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function gradient(ctx,x,y,x2,y2,colors) {
    const fill = ctx.createLinearGradient(x,y,x2,y2);
    colors.forEach((color,i) => fill.addColorStop(i/(colors.length-1),color));
    return fill;
  }

  function caption(ctx,x,y,text,color,size=24) {
    ctx.font = `700 ${size}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text,x,y);
  }

  function drawScene() {
    const bounds = fit(scene,sceneCtx);
    if (!bounds) return;
    const {w,h} = bounds, ctx = sceneCtx;
    const zoom = Math.min(w/900,h/340);
    const warmth = temperature/maxTemp;
    const hue = 203-187*warmth;
    const tint = `hsl(${hue} 85% 59%)`;
    ctx.fillStyle = gradient(ctx,0,0,0,h,['#112338','#1d3c50']);
    ctx.fillRect(0,0,w,h);
    ctx.translate((w-900*zoom)/2,(h-340*zoom)/2);
    ctx.scale(zoom,zoom);

    ellipse(ctx,461,295,334,27,'#08192a63');
    rectangle(ctx,158,287,586,19,8,gradient(ctx,0,287,0,306,['#68849b','#182f40']),'#789aa4');
    rectangle(ctx,175,88,550,197,16,gradient(ctx,175,90,725,283,['#315061','#46677c','#294858']),'#87b4ca');
    const glow = ctx.createRadialGradient(450,217,4,450,217,281);
    glow.addColorStop(0,`hsla(${hue},80%,62%,${.20+warmth*.29})`);
    glow.addColorStop(1,`hsla(${hue},82%,56%,.07)`);
    rectangle(ctx,189,103,522,164,12,glow,'#a8c7db');
    line(ctx,[[198,116],[198,249],[207,257],[697,257]],'#d9f5ff6b',2);
    line(ctx,[[692,118],[703,117],[703,250]],'#ccf1ff4d',2);
    for(let x=217;x<683;x+=24) line(ctx,[[x,264],[x+5,264]],'#324c5c',2);

    rectangle(ctx,95,115,14,135,7,'#0c263a','#90bad0');
    const level = 126*warmth;
    if (level > 0) rectangle(ctx,99,246-level,6,level+1,3,tint);
    ellipse(ctx,102,248,15,15,'#b3d0d9');
    ellipse(ctx,102,248,11,11,tint);
    ctx.font = '14px Arial';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for(let t=0;t<=120;t+=30) {
      const y=246-t*1.05;
      line(ctx,[[80,y],[90,y]],'#8fb1be',1.7);
      ctx.fillStyle='#cfe3f1';
      ctx.fillText(t,75,y);
    }
    caption(ctx,102,91,'°C','#d6e7f3',18);
    caption(ctx,450,52,'Buồng nhiệt','#d9f1ff',24);

    function leads(x,bodyWidth) {
      for (const sign of [-1,1]) {
        const pin = x+sign*48;
        const paths = [[pin,101],[pin,128],[x+sign*bodyWidth,153],[x+sign*bodyWidth,182]];
        line(ctx,paths,'#1b3241',9);
        line(ctx,paths,'#c7d7dd',5);
        line(ctx,[[pin-9,101],[pin+9,101]],'#e5c187',9);
        ellipse(ctx,pin,100,4,4,'#fff0c1');
      }
    }

    leads(325,9);
    ellipse(ctx,326,191,19,22,'#08222f93');
    ellipse(ctx,325,184,15,19,gradient(ctx,311,167,339,203,['#94d0e3','#254458','#0b1e30']));
    ellipse(ctx,319,177,4,6,'#e6f7ff96');
    caption(ctx,325,229,'NTC','#afe8fd');

    leads(574,18);
    ellipse(ctx,579,184,34,36,'#122c4580');
    ellipse(ctx,574,181,32,34,gradient(ctx,549,154,604,211,['#d1f0fa','#5fa9d4','#28588d']));
    ellipse(ctx,574,180,26,28,gradient(ctx,553,154,601,208,['#b0e5fb','#4186b7','#214c82']));
    line(ctx,[[554,171],[560,162],[574,158]],'#e2f7ff9c',2.1);
    caption(ctx,575,182,'PTC','#e7f6fc',15);
    caption(ctx,574,229,'PTC gốm','#ffe0a8');
  }

  function drawPlot() {
    const bounds = fit(plot,plotCtx);
    if (!bounds) return;
    const {w,h} = bounds, ctx = plotCtx;
    const left = 43, right = w-12, top = 20, bottom = h-30;
    const log = scale === 'log';
    const y = resistance => bottom-(bottom-top)*(log ? Math.log(resistance/.3)/Math.log(50/.3) : resistance/40);
    const x = value => left+(right-left)*value/maxTemp;

    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = '#f0f6fb';
    ctx.fillRect(left,top,right-left,bottom-top);
    ctx.font = '11px Arial';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for(const tick of (log?[.3,1,3,10,30,50]:[0,10,20,30,40])) {
      line(ctx,[[left,y(tick)],[right,y(tick)]],'#d0e1ed');
      ctx.fillStyle = '#476379';
      ctx.fillText(axisNumber.format(tick),left-6,y(tick));
    }
    ctx.textAlign = 'center';
    for(let tick=0;tick<=maxTemp;tick+=20) {
      line(ctx,[[x(tick),top],[x(tick),bottom]],'#d0e1ed');
      ctx.fillStyle = '#476379';
      ctx.fillText(tick,x(tick),bottom+9);
    }
    line(ctx,[[left,top],[left,bottom],[right,bottom]],'#6a8397',1.3);
    const kneeX = x(knee);
    line(ctx,[[kneeX,top],[kneeX,bottom]],'#a78b55',1.15,[3,4]);
    if (w>480) {
      ctx.fillStyle = '#7c602e';
      ctx.fillText('75 °C',kneeX,top-8);
    }
    for (const [calculate,color,dash] of [[ntc,ntcColor,[]],[ptc,ptcColor,[7,5]]]) {
      const points = Array.from({length:maxTemp+1},(_,i) => [x(i),y(calculate(i))]);
      line(ctx,points,color,2.7,dash);
    }
    const px = x(temperature);
    line(ctx,[[px,top],[px,bottom]],'#506f87',1.4,[4,4]);
    ellipse(ctx,px,y(ntc(temperature)),5.4,5.4,'#fff');
    ellipse(ctx,px,y(ntc(temperature)),3.7,3.7,ntcColor);
    ellipse(ctx,px,y(ptc(temperature)),5.4,5.4,'#fff');
    ellipse(ctx,px,y(ptc(temperature)),3.7,3.7,ptcColor);
    ctx.fillStyle = '#3f5d73';
    ctx.textAlign = 'left';
    ctx.fillText(log?'R (kΩ) · logarit':'R (kΩ)',left,top-8);
    ctx.textAlign = 'right';
    ctx.fillText('T (°C)',right,bottom+22);
  }

  function redraw() {
    if (!lab.open) return;
    drawScene();
    drawPlot();
  }

  function update() {
    temperature = +range.value;
    const text = temperature+' °C';
    temperatureValue.textContent = text;
    selectorOutput.value = text;
    range.setAttribute('aria-valuetext',text);
    ntcValue.textContent = reportPair(ntc(temperature));
    ptcValue.textContent = reportPair(ptc(temperature));
    action('lower').disabled = temperature === minTemp;
    action('higher').disabled = temperature === maxTemp;
    scaleButtons.forEach(button => button.setAttribute('aria-pressed',button.dataset.scale===scale));
    find('[data-observation]').textContent = temperature >= knee ?
      'Mẫu PTC gốm đã vào vùng điện trở tăng nhanh.' :
      'Tăng nhiệt độ để quan sát điện trở NTC giảm và PTC gốm tăng.';
    redraw();
  }

  function reset() {
    range.value = standard;
    scale = 'log';
    find('[role=status]').textContent = '';
    update();
  }
  range.oninput = update;
  action('lower').onclick = () => { range.stepDown(); update(); };
  action('higher').onclick = () => { range.stepUp(); update(); };
  scaleButtons.forEach(button => button.onclick = () => { scale = button.dataset.scale; update(); });
  action('reset').onclick = reset;
  action('close').onclick = () => lab.close();
  action('report').onclick = () => window.labReport(lab.id);
  action('record').onclick = () => {
    const n = ntc(temperature), p = ptc(temperature);
    const row = rows.insertRow();
    [rows.rows.length,temperature,decimal.format(n),decimal.format(p)]
      .forEach(value => row.insertCell().textContent = value);
    find('[data-report-summary]').textContent =
      `Ở lần đo gần nhất tại ${temperature} °C, điện trở NTC là ${reportPair(n)} và điện trở PTC gốm là ${reportPair(p)}.`;
    find('.therm-log').hidden = false;
    find('[role=status]').textContent = 'Đã ghi hai số chỉ ôm kế vào báo cáo.';
  };

  const observer = new ResizeObserver(redraw);
  lab.addEventListener('close',() => {
    observer.disconnect();
    document.body.style.overflow = oldOverflow;
  });
  window.openThermistorLab = () => {
    if (lab.open) return;
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    lab.showModal();
    reset();
    observer.observe(scene);
    observer.observe(plot);
  };
})();
