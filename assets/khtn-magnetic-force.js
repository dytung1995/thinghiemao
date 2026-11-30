(() => {
  'use strict';

  const id = 'magneticForce';
  const lab = $('lab'), svg = $('drawing'), panel = $('sliders');
  const readout = $('readout');
  const previous = {draw, back, capture};
  const previousLabel = svg.getAttribute('aria-label');
  const field = 0.15;
  const activeLength = 0.05;
  const homeX = -72;
  const railY = 108;
  const railZ = 76;
  const rodZ = railZ + 6;
  const formatNumber = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 2});
  const labels = {1: 'Ray sau → ray trước', '-1': 'Ray trước → ray sau'};
  const directions = {1: 'Ra sau dọc ray', '-1': 'Ra trước dọc ray'};
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, rodX = homeX;

  const style = document.createElement('style');
  style.textContent = `
    #lab[data-lab-report-id=magneticForce] #drawing {
      display:block; width:100%; height:auto; max-height:min(73dvh,740px);
      background:#edf4f9; border:1px solid #d1dfea; border-radius:12px;
    }
    #lab[data-lab-report-id=magneticForce] .surface { padding:6px; }
    #lab[data-lab-report-id=magneticForce] #hint { padding-inline:6px; }
    .force-controls { display:grid; gap:10px; }
    .force-choices { display:flex; flex-wrap:wrap; gap:6px; }
    .force-choices button {
      flex:1 1 auto; min-width:44px; min-height:44px; padding:6px 9px;
      background:#eff6ff; color:#18436d; border:1px solid #bed2e8;
    }
    .force-choices button[aria-pressed=true] { color:#fff; background:#194fa0; border-color:#194fa0; }
    .force-control-label { display:block; font-size:13px; margin-bottom:5px; color:#23436a; }
    .force-data { margin:0; font-size:14px; font-variant-numeric:tabular-nums; }
    .force-data div { display:flex; justify-content:space-between; gap:8px; padding:5px 0; border-bottom:1px solid #d8e6f2; }
    .force-data dd { margin:0; font-weight:700; text-align:right; }
    #lab[data-lab-report-id=magneticForce] #readout { margin-block:10px; }
    @media(min-width:850px) {
      #lab[data-lab-report-id=magneticForce] .panel { grid-template-columns:minmax(0,1fr) minmax(255px,315px); gap:10px; }
    }
  `;
  document.head.append(style);

  // Increasing x goes right along the rails; increasing y goes from the rear rail to the front.
  function project([x, y, z]) {
    return [550 + 1.15 * (1.1 * x + .62 * y), 365 + 1.15 * (-.26 * x + .22 * y - z)];
  }

  const point = xyz => project(xyz).map(n => n.toFixed(1)).join(' ');
  const coords = list => list.map(point).join(' ');
  const polygon = (list, fill, attrs = '') => `<polygon points="${coords(list)}" fill="${fill}" ${attrs}/>`;
  const path = (segments, attrs) => `<path d="${segments.map(([op,...points]) =>
    op + points.map(point).join(' ')).join(' ')}" ${attrs}/>`;

  function line(from, to, color, width, extra='') {
    return path([['M',from],['L',to]], `fill="none" stroke="${color}" stroke-width="${width}"
      stroke-linecap="round" ${extra}`);
  }

  function outlinedLabel(position, label, color, size = 22, outline = '#f4f8fc') {
    const [x,y] = project(position);
    return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="700"
      font-family="Arial, sans-serif" text-anchor="middle" stroke="${outline}" stroke-width="3"
      stroke-linejoin="round" paint-order="stroke">${label}</text>`;
  }

  function slab() {
    const footprint = [[-295,-145],[-282,-160],[278,-160],[295,-143],
      [295,143],[279,160],[-280,160],[-295,144]];
    const top = footprint.map(([x,y]) => [x,y,13]);
    const bottom = footprint.map(([x,y]) => [x,y,-12]);
    return polygon(bottom.map(([x,y]) => [x+6,y+7,-16]), '#304f54', 'opacity=".20" filter="url(#mf-shadow)"') +
      top.map((p,i) => {
        const next = (i + 1) % top.length;
        return polygon([bottom[i], bottom[next], top[next], p], i === 5 ? 'url(#mf-base-front)' : '#217a46');
      }).join('') +
      polygon(top, 'url(#mf-base-top)', 'stroke="#d0ef9e" stroke-width="1.2"') +
      line([-276,155,13],[273,155,13],'#e0f6ab',2,'opacity=".52"');
  }

  function magnet() {
    const back = -43, front = 43;
    const upperPoleTop = 196, upperPoleBottom = 160;
    const outline = (y, fill) => path([
      ['M',[-153,y,upperPoleTop]],['L',[52,y,upperPoleTop]],
      ['C',[139,y,upperPoleTop],[173,y,164],[173,y,95]],
      ['C',[173,y,45],[128,y,23],[52,y,23]],['L',[-153,y,23]],['L',[-153,y,57]],['L',[52,y,57]],
      ['C',[97,y,57],[124,y,70],[124,y,95]],
      ['C',[124,y,135],[98,y,upperPoleBottom],[52,y,upperPoleBottom]],['L',[-153,y,upperPoleBottom]],['Z']
    ], `fill="${fill}" stroke="#142332" stroke-width="1.1"`);
    const [sx,sy] = project([42,0,12]);
    return `
      <ellipse cx="${sx}" cy="${sy}" rx="199" ry="60" transform="rotate(-13 ${sx} ${sy})"
        fill="#123e26" opacity=".25" filter="url(#mf-shadow)"/>
      ${outline(back,'#101a23')}
      ${polygon([[-153,back,upperPoleBottom],[-153,back,upperPoleTop],[-153,front,upperPoleTop],[-153,front,upperPoleBottom]],'url(#mf-blue)')}
      ${polygon([[-153,back,23],[-153,back,57],[-153,front,57],[-153,front,23]],'url(#mf-red)')}
      ${polygon([[-153,back,57],[52,back,57],[52,front,57],[-153,front,57]],'#923d39')}
      ${path([['M',[-153,back,upperPoleTop]],['L',[52,back,upperPoleTop]],['C',[139,back,upperPoleTop],[173,back,164],[173,back,95]],
        ['L',[173,front,95]],['C',[173,front,164],[139,front,upperPoleTop],[52,front,upperPoleTop]],['L',[-153,front,upperPoleTop]],['Z']],
        'fill="url(#mf-magnet-top)" stroke="#557084" stroke-width="1"')}
      ${outline(front,'url(#mf-magnet-side)')}
      ${polygon([[-153,front,upperPoleTop],[-106,front,upperPoleTop],[-106,front,upperPoleBottom],[-153,front,upperPoleBottom]],'url(#mf-blue)')}
      ${polygon([[-153,front,57],[-106,front,57],[-106,front,23],[-153,front,23]],'url(#mf-red)')}
      ${line([-151,front,upperPoleTop-3],[51,front,upperPoleTop-3],'#91a9bb',1.4,'opacity=".40"')}
      ${outlinedLabel([-154,-11,upperPoleBottom+10],'N','#f8fbff',19,'#102253')}
      ${outlinedLabel([-154,-11,32],'S','#fff7ee',19,'#652924')}
    `;
  }

  function rod(from, to, shine, width) {
    const shift = ([x,y,z]) => [x,y,z+width*.18];
    return line(from,to,'#303f42',width+1.5) +
      line(from,to,shine,width) +
      line(shift(from),shift(to),'#fff5c7',Math.max(1,width*.24),'opacity=".72"');
  }

  function rail(y) {
    return [-218,181].map(x => {
      const [sx,sy] = project([x,y,12]);
      return `<ellipse cx="${sx}" cy="${sy}" rx="13" ry="6" fill="#27683e" opacity=".6"/>` +
        rod([x,y,13],[x,y,72],'url(#mf-steel)',7);
    }).join('') + rod([-221,y,railZ],[185,y,railZ],'url(#mf-rail)',8);
  }

  function terminal(end, y, key, fill) {
    const [x,base] = project([end,y,13]);
    const top = base - 31;
    return `<ellipse cx="${x}" cy="${base}" rx="16" ry="8" fill="#21452d" opacity=".5"/>
      <path d="M${x-13} ${top}h26v28q-13 13-26 0z" fill="${fill}" stroke="#323b3a"/>
      <ellipse cx="${x}" cy="${top}" rx="13" ry="7" fill="${fill}" stroke="#ffffff" stroke-opacity=".62"/>
      <ellipse cx="${x}" cy="${top-1}" rx="7" ry="3.5" fill="#161f25"/>
      <text id="mf-terminal-${key}" x="${x+23}" y="${top+16}" font-family="Arial,sans-serif" font-size="22"
        font-weight="700" fill="#14283a" stroke="#e9f7df" stroke-width="3" paint-order="stroke"></text>`;
  }

  function wire(end, y, color) {
    const segments = [['M',[179,y,72]],['C',[204,y,72],[195,y,32],[219,y,32]],
      ['C',[end-11,y,33],[end-12,y,41],[end-1,y,41]]];
    return path(segments,'fill="none" stroke="#263136" stroke-width="8" stroke-linecap="round"') +
      path(segments,`fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"`);
  }

  function arrow(from, to, color, marker, width = 4) {
    return line(from,to,'#f5f9fc',width+2,'opacity=".82"') +
      line(from,to,color,width,`marker-end="url(#mf-${marker})"`);
  }

  function stage() {
    const defs = [
      ['bg','#f9fcff','#e2edf5'],['base-top','#b1ee6e','#46b557'],['base-front','#5ac065','#247642'],
      ['magnet-top','#62778b','#172634'],['magnet-side','#182837','#513134'],
      ['blue','#476aa1','#172b58'],['red','#bc6659','#672e2a'],
      ['steel','#5a726a','#b7c4ad'],['rail','#879487','#c6c8a0'],['copper','#a7681c','#dfaf48']
    ].map(([key,top,bottom]) => `<linearGradient id="mf-${key}" x2="0" y2="1">
      <stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`).join('');
    const markers = [['b','#1974bd'],['i','#087564'],['f','#812cc6']].map(([key,color]) =>
      `<marker id="mf-${key}" markerWidth="10" markerHeight="10" refX="8" refY="5"
        orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L10 5 0 10Z" fill="${color}"/></marker>`).join('');
    svg.innerHTML = `<defs>${defs}${markers}
      <filter id="mf-shadow" x="-25%" y="-60%" width="150%" height="220%">
        <feGaussianBlur stdDeviation="10"/>
      </filter>
      <pattern id="mf-grid" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M0 32V0H32" fill="none" stroke="#c5d8e7" stroke-opacity=".36"/>
      </pattern>
      </defs>
      <rect width="1120" height="595" fill="url(#mf-bg)"/>
      <rect width="1120" height="595" fill="url(#mf-grid)"/>
      ${slab()}${rail(-railY)}${wire(270,-railY,'#607385')}${terminal(270,-railY,'rear','#343e49')}
      ${magnet()}
      <g opacity=".86">
        ${[-132,-104,-76,-48,-20].map(x => arrow([x,12,155],[x,12,61],'#1974bd','b',3)).join('')}
        ${outlinedLabel([-161,12,111],'B','#155a96')}
      </g>
      ${rail(railY)}${wire(238,railY,'#be5a50')}${terminal(238,railY,'front','#c24a45')}
      ${outlinedLabel([-209,-railY-25,78],'Ray sau','#344e67',15)}
      ${outlinedLabel([91,railY+26,22],'Ray trước','#344e67',15)}
      <g id="mf-moving"></g>`;
  }

  function model() {
    const amps = vals.closed ? vals.current : 0;
    // +y × -z points in -x. Reversing I reverses the force at the same magnitude.
    const sign = amps > 0 ? -vals.direction : 0;
    return {amps, sign, milliNewtons:field * amps * activeLength * 1000};
  }

  function movingRod(x, force) {
    const {sign} = force;
    const currentX = x + 25;
    const currentFrom = -vals.direction * 65;
    const currentTo = vals.direction * 65;
    const tipX = x + sign * 88;
    $('mf-moving').innerHTML = rod([x,-128,rodZ],[x,128,rodZ],'url(#mf-copper)',10) +
      (sign ? `
        ${arrow([currentX,currentFrom,105],[currentX,currentTo,105],'#087564','i')}
        ${outlinedLabel([currentX,currentTo,120],'I','#075749')}
        ${line([x,128,rodZ],[x,148,67],'#754396',2,'stroke-dasharray="3 4"')}
        ${arrow([x,148,67],[tipX,148,67],'#812cc6','f',6)}
        ${outlinedLabel([tipX,148,83],'F','#7224ad')}
      ` : '');
  }

  function animateRod(force, initial) {
    cancelAnimationFrame(frame);
    const target = force.sign ? homeX + force.sign * 54 : rodX;
    if (initial || reducedMotion.matches || Math.abs(rodX-target)<.1) {
      rodX = target;
      movingRod(rodX,force);
      return;
    }
    const from = rodX, start = performance.now();
    const duration = 950 + (3 - force.amps) * 140;
    movingRod(from,force);
    const animate = now => {
      const t = Math.max(0, Math.min(1,(now-start)/duration));
      rodX = from + (target-from) * (1 - (1-t)**3);
      movingRod(rodX,force);
      if (t<1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
  }

  function controls() {
    const box = document.createElement('div');
    box.className = 'force-controls';
    box.innerHTML = `<div><strong class="force-control-label">Mạch điện</strong>
        <div class="force-choices" role="group" aria-label="Mạch điện">
          <button type="button" data-switch="1">Đóng mạch</button>
          <button type="button" data-switch="0">Ngắt mạch và đặt lại</button>
        </div>
      </div>
      <div><strong class="force-control-label">Chiều dòng điện</strong>
        <div class="force-choices" role="group" aria-label="Chiều dòng điện">
          <button type="button" data-direction="1">${labels[1]}</button>
          <button type="button" data-direction="-1">${labels[-1]}</button>
        </div>
      </div>`;
    panel.prepend(box);
    panel.querySelector('#s_current').setAttribute('aria-label', 'Cường độ dòng điện');
    box.querySelectorAll('[data-switch]').forEach(button => {
      button.onclick = () => {
        vals.closed = button.dataset.switch === '1';
        if (!vals.closed) rodX = homeX;
        draw();
      };
    });
    box.querySelectorAll('[data-direction]').forEach(button => {
      button.onclick = () => { vals.direction = Number(button.dataset.direction); draw(); };
    });
  }

  function redraw(initial) {
    vals.closed ??= false;
    vals.direction ??= 1;
    const force = model();
    for (const button of panel.querySelectorAll('[data-switch]')) {
      button.setAttribute('aria-pressed', (button.dataset.switch === '1') === vals.closed);
    }
    for (const button of panel.querySelectorAll('[data-direction]')) {
      button.setAttribute('aria-pressed', Number(button.dataset.direction) === vals.direction);
    }
    $('v_current').textContent = formatNumber.format(vals.current) + ' A';
    $('mf-terminal-rear').textContent = vals.direction > 0 ? '+' : '−';
    $('mf-terminal-front').textContent = vals.direction > 0 ? '−' : '+';
    const rows = [
      ['Mạch điện',vals.closed ? 'Đóng' : 'Ngắt'],
      ['Dòng điện I',formatNumber.format(force.amps) + ' A'],
      ['Chiều dòng điện',force.amps ? labels[vals.direction] : '—'],
      ['Từ trường B','0,15 T · N xuống S'],
      ['Chiều dài L trong từ trường','5 cm'],
      ['Hướng lực từ',force.sign ? directions[force.sign] : 'Không có lực từ'],
      ['Độ lớn lực từ',formatNumber.format(force.milliNewtons) + ' mN']
    ];
    readout.innerHTML = '<dl class="force-data">'+rows.map(([label,value]) =>
      `<div><dt>${label}</dt> <dd>${value}</dd></div>`).join('')+'</dl>';
    animateRod(force,initial);
  }

  function clean() {
    if (lab.dataset.labReportId !== id) return;
    cancelAnimationFrame(frame);
    delete lab.dataset.labReportId;
    svg.setAttribute('viewBox','0 0 640 420');
    if (previousLabel === null) svg.removeAttribute('aria-label');
    else svg.setAttribute('aria-label',previousLabel);
  }

  window.draw = function () {
    if (cur?.id !== id) {
      clean();
      return previous.draw();
    }
    const initial = lab.dataset.labReportId !== id;
    if (initial) {
      lab.dataset.labReportId = id;
      svg.setAttribute('viewBox','0 0 1120 595');
      svg.setAttribute('aria-label','Bộ thí nghiệm nam châm chữ U và thanh dẫn trên hai ray');
      svg.onclick = svg.onpointerdown = svg.onpointermove = svg.onpointerup = svg.onpointercancel = svg.onwheel = null;
      controls();
      stage();
      rodX = homeX;
      $('hint').textContent = 'Chọn chiều dòng điện rồi đóng mạch để quan sát thanh trượt ra trước hoặc ra sau. Ngắt mạch sẽ đặt thanh về giữa cho lượt tiếp theo.';
    }
    redraw(initial);
  };

  window.back = function () {
    clean();
    return previous.back();
  };

  window.capture = function () {
    if (cur?.id !== id) return previous.capture();
    const observed = [...readout.querySelectorAll('.force-data div')].map(row => {
      const [label,value] = row.children;
      return label.textContent + ': ' + value.textContent;
    });
    history.push(observed.join(' · '));
    showHistory();
  };
})();
