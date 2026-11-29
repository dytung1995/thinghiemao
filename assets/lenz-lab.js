(() => {
  'use strict';

  const materials = [
    {name:'Đồng', accent:'#ffc495', body:0xb46a3e, rim:0xc98755, damping:29},
    {name:'Nhôm', accent:'#e0ebf7', body:0xa0b3c9, rim:0xc2d0df, damping:17},
    {name:'Nhựa', accent:'#94e6e1', body:0x8dd8da, rim:0x86bbc6, damping:0}
  ];
  const gravity = 9.81;
  const tubeLength = 100;
  const formatTime = new Intl.NumberFormat('vi-VN', {minimumFractionDigits:3, maximumFractionDigits:3});
  const topic = SUBJECT_CATALOG.physics.topics.find(item => item.experiments.some(lab => lab.id === 'foucaultBrake'));
  topic.experiments.push({
    id:'lenz-drop', ready:true, code:'VL12-LENZ',
    titleVi:'Định luật Lenz – Nam châm rơi trong ống',
    titleEn:'Lenz’s law – Falling magnets in tubes',
    descVi:'Thả ba nam châm giống nhau qua ống đồng, nhôm và nhựa. Đo thời gian rơi và giải thích tác dụng của dòng điện xoáy.',
    descEn:'Release three identical magnets into copper, aluminium and plastic tubes and compare their fall times.',
    thumbImage:'assets/lenz.webp'
  });

  function distance(time, damping) {
    if (damping === 0) return gravity * time * time / 2;
    // Integrate dv/dt = g − damping × v with v(0) = 0.
    return gravity / damping * (time + Math.expm1(-damping * time) / damping);
  }

  function crossing(target, damping) {
    if (damping === 0) return Math.sqrt(2 * target / gravity);
    let low = 0, high = target * damping / gravity + 1 / damping;
    for (let step = 0; step < 32; step++) {
      const time = (low + high) / 2;
      if (distance(time, damping) < target) low = time;
      else high = time;
    }
    return (low + high) / 2;
  }

  const lab = document.createElement('dialog');
  lab.id = 'lenz-lab';
  lab.setAttribute('aria-labelledby', 'lenz-title');
  lab.innerHTML = `
    <header class="lenz-header">
      <button type="button" data-action="close" autofocus>← Vật lý</button>
      <h2 id="lenz-title">Định luật Lenz – Nam châm rơi trong ống</h2>
      <div class="lenz-actions">
        <button type="button" data-action="drop" class="lenz-primary">Thả nam châm</button>
        <button type="button" data-action="reset">Đặt lại</button>
      </div>
    </header>
    <div class="lenz-layout">
      <div class="lenz-workbench">
        <div class="lenz-stage" role="img" aria-label="Ba nam châm giống nhau trong ống đồng, nhôm và nhựa, cạnh thước đo 100 cm. Vạch màu lục chỉ mốc đo.">
          <div class="lenz-render" hidden></div>
          <svg class="lenz-diagram" viewBox="0 0 900 580" aria-hidden="true"></svg>
        </div>
        <div class="lenz-timers">
          ${materials.map(({name,accent}) => `
            <div class="lenz-meter" style="--lenz-accent:${accent}">
              <h3>Ống ${name.toLowerCase()}</h3>
              <div class="lenz-meter-screen"><output aria-label="Thời gian qua ống ${name.toLowerCase()}, tính bằng giây" aria-live="off">0,000</output> <small aria-hidden="true">s</small></div>
            </div>`).join('')}
        </div>
      </div>
      <aside class="lenz-controls" aria-label="Điều khiển và kết quả">
        <section class="lenz-panel">
          <h3>Thiết lập phép đo</h3>
          <div class="lenz-control-title">
            <label for="lenz-distance">Quãng đường đo</label>
            <output for="lenz-distance" id="lenz-distance-value">100 cm</output>
          </div>
          <div class="lenz-range touch-stepper">
            <button type="button" data-action="shorter" aria-label="Giảm 5 cm">−</button>
            <input id="lenz-distance" type="range" min="30" max="100" step="5" value="100">
            <button type="button" data-action="longer" aria-label="Tăng 5 cm">+</button>
          </div>
          <strong>Tốc độ phát</strong>
          <div class="lenz-options" role="group" aria-label="Tốc độ phát">
            <button type="button" data-speed="1" aria-pressed="true">Thời gian thực</button>
            <button type="button" data-speed="4" aria-pressed="false">Chậm 4 lần</button>
          </div>
          <p class="lenz-status" role="status"></p>
        </section>
        <section class="lenz-panel">
          <h3>Kết quả</h3>
          <div class="lenz-options">
            <button type="button" data-action="record" disabled>Ghi kết quả</button>
            <button type="button" data-action="report">Báo cáo A4</button>
          </div>
          <div class="lenz-log" hidden>
            <table class="lenz-table" aria-label="Các lần đo đã ghi">
              <thead><tr><th>Lần</th><th>Đo (cm)</th><th>Đồng (s)</th><th>Nhôm (s)</th><th>Nhựa (s)</th></tr></thead>
              <tbody id="lenz-measurements"></tbody>
            </table>
            <p data-report-summary></p>
          </div>
        </section>
        <details class="lenz-panel lenz-theory">
          <summary>Giải thích theo định luật Lenz</summary>
          <p data-report-theory>Nam châm rơi làm biến thiên từ thông qua các vòng kín trong thành ống kim loại, sinh ra dòng điện xoáy. Từ trường của dòng điện này chống lại sự biến thiên từ thông, tạo lực hãm hướng lên. Với ba ống cùng kích thước trong mô hình, đồng dẫn điện tốt hơn nhôm nên hãm mạnh hơn. Trong ống nhựa cách điện, nam châm gần như rơi tự do.</p>
          <p>Mô hình dùng lực hãm tỉ lệ với tốc độ, Fₕ = kv, với hệ số minh họa cho từng vật liệu. Ống kim loại được vẽ cắt lớp để nhìn nam châm. Thành ống trong phép tính vẫn khép kín. Chế độ quay chậm chỉ đổi tốc độ hiển thị.</p>
        </details>
      </aside>
    </div>`;
  document.body.append(lab);

  const query = selector => lab.querySelector(selector);
  const action = name => query(`[data-action="${name}"]`);
  const range = query('#lenz-distance');
  const status = query('.lenz-status');
  const host = query('.lenz-render');
  const diagram = query('.lenz-diagram');
  const clocks = [...lab.querySelectorAll('.lenz-meter output')];
  const speeds = [...lab.querySelectorAll('[data-speed]')];
  const measurementRows = query('#lenz-measurements');
  const experimentTime = Math.max(...materials.map(({damping}) => crossing(tubeLength / 100, damping)));

  let state = 'ready', playback = 1, elapsed = 0, startedAt, frame = 0;
  let finishTimes = [], recorded = false, view3D, oldOverflow;

  function updateControls() {
    const running = state === 'running';
    const cm = +range.value;
    query('#lenz-distance-value').value = `${cm} cm`;
    range.setAttribute('aria-valuetext',`${cm} cm`);
    action('drop').disabled = running;
    action('drop').textContent = state === 'finished' ? 'Thả lại' : 'Thả nam châm';
    action('record').disabled = state !== 'finished' || recorded;
    range.disabled = running;
    action('shorter').disabled = running || cm === +range.min;
    action('longer').disabled = running || cm === +range.max;
    speeds.forEach(button => {
      button.disabled = running;
      button.setAttribute('aria-pressed', +button.dataset.speed === playback);
    });
  }

  function draw() {
    const positions = materials.map(({damping}) => Math.min(tubeLength, distance(elapsed,damping) * 100));
    const stops = finishTimes.map(time => elapsed >= time);
    const mark = +range.value;
    clocks.forEach((clock,index) => {
      const value = formatTime.format(Math.min(elapsed,finishTimes[index]));
      if (clock.value !== value) clock.value = value;
      clock.closest('.lenz-meter').toggleAttribute('data-finished', state !== 'ready' && stops[index]);
    });
    if (view3D) view3D.draw(positions, mark);
    else drawDiagram(positions, mark);
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    state = 'ready';
    elapsed = 0;
    recorded = false;
    finishTimes = materials.map(({damping}) => crossing(+range.value / 100,damping));
    status.textContent = 'Vạch lục là mốc dừng của cả ba đồng hồ. Thả đồng thời từ vạch 0 cm.';
    updateControls();
    if (lab.open) draw();
  }

  function tick(now) {
    startedAt ??= now;
    elapsed = Math.min(experimentTime, (now - startedAt) / (1000 * playback));
    draw();
    if (elapsed < experimentTime) {
      frame = requestAnimationFrame(tick);
      return;
    }
    frame = 0;
    state = 'finished';
    status.textContent = 'Đã hoàn tất. So sánh ba đồng hồ, rồi ghi kết quả.';
    updateControls();
  }

  action('drop').onclick = () => {
    reset();
    state = 'running';
    startedAt = undefined;
    status.textContent = 'Đang thả. Mỗi đồng hồ dừng khi nam châm qua vạch lục.';
    updateControls();
    frame = requestAnimationFrame(tick);
  };

  function stepRange(direction) {
    if (direction < 0) range.stepDown();
    else range.stepUp();
    reset();
  }

  action('reset').onclick = reset;
  range.addEventListener('input', reset);
  action('shorter').onclick = () => stepRange(-1);
  action('longer').onclick = () => stepRange(1);
  speeds.forEach(button => button.onclick = () => {
    playback = +button.dataset.speed;
    updateControls();
  });

  action('record').onclick = () => {
    if (state !== 'finished' || recorded) return;
    recorded = true;
    const times = finishTimes.map(time => formatTime.format(time));
    const row = measurementRows.insertRow();
    [measurementRows.rows.length,range.value,...times].forEach(value => row.insertCell().textContent = value);
    query('[data-report-summary]').textContent = `Ở lần đo ${range.value} cm vừa ghi, nam châm rơi nhanh nhất trong ống nhựa (${times[2]} s), tiếp theo là nhôm (${times[1]} s) và chậm nhất trong đồng (${times[0]} s).`;
    query('.lenz-log').hidden = false;
    status.textContent = 'Đã ghi kết quả mô phỏng vào bảng và báo cáo.';
    updateControls();
  };
  action('report').onclick = () => window.labReport(lab.id);
  action('close').onclick = () => lab.close();

  function buildDiagram() {
    diagram.innerHTML = `
      <defs>
        <linearGradient id="lenz-bg" x2="0" y2="1"><stop stop-color="#192c45"/><stop offset="1" stop-color="#33506d"/></linearGradient>
        ${[['#6b341c','#eaac7b','#503023'],['#4b6075','#cad9e8','#3c5066'],['#316d7d','#a7e2e7','#2b5269']].map(([a,b,c],i) =>
          `<linearGradient id="lenz-pipe-${i}"><stop stop-color="${a}"/><stop offset=".18" stop-color="${b}"/><stop offset=".35" stop-color="${c}"/><stop offset=".67" stop-color="${a}"/><stop offset=".9" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>`).join('')}
        <linearGradient id="lenz-red"><stop stop-color="#7c1527"/><stop offset=".38" stop-color="#ef4d58"/><stop offset="1" stop-color="#a61731"/></linearGradient>
        <linearGradient id="lenz-blue"><stop stop-color="#103273"/><stop offset=".38" stop-color="#3e9aff"/><stop offset="1" stop-color="#173880"/></linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#lenz-bg)"/>
      <ellipse cx="450" cy="535" rx="421" ry="26" fill="#0f1e31" opacity=".55"/>
      <path d="M42 513H857L878 536H22Z" fill="#506780" stroke="#607f9a"/>
      <path d="M22 536H878V548H22Z" fill="#152842"/>
      ${materials.map((_,index) => {
        const ruler = Array.from({length:51}, (_,tick) => {
          const y = 82 + tick * 8.4;
          const numbered = tick % 10 === 0;
          return `<path d="M-95 ${y}h${numbered ? -14 : -7}" stroke="#45637b"/>
            ${numbered ? `<text x="-114" y="${y+4}" text-anchor="end">${tick*2}</text>` : ''}`;
        }).join('');
        return `<g transform="translate(${150+index*300} 0)">
          <ellipse cy="510" rx="66" ry="15" fill="#12263e"/>
          <ellipse cy="505" rx="59" ry="13" fill="#57718a"/>
          <rect x="-150" y="57" width="58" height="459" rx="4" fill="#dce9f1" stroke="#6b879f"/>
          <g font-size="15" fill="#233d57"><text x="-134" y="73">cm</text>${ruler}</g>
          <rect x="-37" y="78" width="74" height="428" fill="url(#lenz-pipe-${index})" opacity="${index === 2 ? .45 : 1}"/>
          <ellipse cy="78" rx="37" ry="11" fill="#112438" stroke="url(#lenz-pipe-${index})" stroke-width="5"/>
          <path d="M-37 505Q0 525 37 505" fill="none" stroke="url(#lenz-pipe-${index})" stroke-width="6"/>
          <g class="lenz-diagram-magnet">
            <rect x="-18" y="-28" width="36" height="29" rx="4" fill="url(#lenz-red)"/>
            <rect x="-18" width="36" height="28" rx="4" fill="url(#lenz-blue)"/>
            <path d="M-18 0H18" stroke="#e1e6f1" stroke-width="2"/>
            <g fill="white" font-size="16" font-weight="700" text-anchor="middle"><text y="-8">N</text><text y="20">S</text></g>
          </g>
          <path class="lenz-diagram-gate" d="M-99 0h65m68 0h20" stroke="#5cf0ae" stroke-width="4" stroke-linecap="round"/>
          <path d="M-35 91V496M35 91V496" stroke="${index === 2 ? '#b6f2f7' : '#e8f1fc'}" opacity=".5" stroke-width="3"/>
        </g>`;
      }).join('')}`;
  }

  function drawDiagram(positions, mark) {
    const magnets = diagram.querySelectorAll('.lenz-diagram-magnet');
    const gates = diagram.querySelectorAll('.lenz-diagram-gate');
    positions.forEach((cm,i) => magnets[i].setAttribute('transform',`translate(0 ${82+cm*4.2})`));
    gates.forEach(gate => gate.setAttribute('transform',`translate(0 ${82+mark*4.2})`));
  }

  function makeBench(geometry) {
    const {T,setup,mat,box,cyl} = geometry;
    const stage = setup(host);
    const {scene,cam,r} = stage;
    const height = 4.55, bottom = .63, top = bottom + height;
    const scaleY = cm => top - cm / tubeLength * height;
    const center = 2.69;
    cam.position.set(0,5.95,17.5);
    cam.lookAt(0,center,0);
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    scene.background = new T.Color(0x1b2f45);
    scene.fog = new T.Fog(scene.background,19,37);
    const keyLight = scene.children.find(light => light.isDirectionalLight && light.castShadow);
    if (keyLight) keyLight.position.set(-5,12,6);
    let disposed = false;

    function dispose() {
      if (disposed) return;
      disposed = true;
      const meshes = new Set(), covers = new Set();
      scene.traverse(object => {
        if (!object.isMesh) return;
        meshes.add(object.geometry);
        covers.add(object.material);
      });
      for (const mesh of meshes) mesh.dispose();
      for (const cover of covers) {
        cover.map?.dispose();
        cover.dispose();
      }
      stage.dispose();
      r.domElement.remove();
    }

    try {
      const stand = mat(0x213951,.45,.33), slab = mat(0x465d77,.5,.33);
      const rubber = mat(0x172635,.1,.72), steel = mat(0x778a9d,.67,.26);
      const floor = new T.Mesh(new T.PlaneGeometry(160,160),mat(0x27374b,.05,.91));
      floor.rotation.x = -Math.PI/2;
      floor.receiveShadow = true;
      scene.add(floor);
      box(scene,9.25,.15,2.15,stand,0,.08,0);
      box(scene,9.16,.055,2.08,slab,0,.181,0);
      const magnetRed = mat(0xcb2839,.37,.25), magnetBlue = mat(0x2661bf,.4,.23);
      const gateMaterial = mat(0x36e7a3,.18,.32,{emissive:0x128c59,emissiveIntensity:.55});

      function poleMaterial(letter) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext('2d');
        ctx.font = 'bold 106px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#182a45';
        ctx.lineWidth = 6;
        ctx.strokeText(letter,64,69);
        ctx.fillText(letter,64,69);
        const map = new T.CanvasTexture(canvas);
        map.colorSpace = T.SRGBColorSpace;
        return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
      }
      const poles = [poleMaterial('N'),poleMaterial('S')];
      const poleFace = new T.PlaneGeometry(.22,.22);

      function rulerTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 192;
        canvas.height = 1200;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#edf4f8';
        ctx.fillRect(0,0,192,1200);
        ctx.strokeStyle = '#9bb0c2';
        ctx.lineWidth = 3;
        ctx.strokeRect(2,2,188,1196);
        ctx.font = 'bold 26px Arial';
        ctx.fillStyle = '#243d53';
        ctx.textAlign = 'left';
        ctx.fillText('cm',15,36);
        ctx.textAlign = 'right';
        for (let cm = 0; cm <= 100; cm += 2) {
          const y = 66 + cm * 10.68;
          const labeled = cm % 20 === 0;
          ctx.fillRect(labeled ? 119 : 146,y,labeled ? 62 : 35,labeled ? 4 : 2);
          if (labeled) ctx.fillText(cm,108,y+9);
        }
        const tex = new T.CanvasTexture(canvas);
        tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = Math.min(4,r.capabilities.getMaxAnisotropy());
        return tex;
      }
      const ruler = new T.MeshBasicMaterial({map:rulerTexture(),toneMapped:false});
      const sets = materials.map(({body,rim,damping},i) => {
        const x = (i-1) * 3.02;
        cyl(scene,.63,.12,stand,x,.27,0);
        cyl(scene,.40,.035,rubber,x,.347,0);
        for (const dx of [-.47,.47]) cyl(scene,.058,.05,steel,x+dx,.35,.18);
        box(scene,.73,5.13,.095,stand,x-.92,2.86,-.09);
        const rulerFace = new T.Mesh(new T.PlaneGeometry(.72,5.11),ruler);
        rulerFace.position.set(x-.92,2.88,-.036);
        scene.add(rulerFace);

        const transparent = damping === 0;
        const outer = .39, inner = .33;
        const pipeMaterial = mat(body,transparent ? .1 : .83,transparent ? .15 : .26,{
          side:T.DoubleSide, transparent, opacity:transparent ? .17 : 1, depthWrite:!transparent
        });
        const trim = mat(rim,.64,.24,{side:T.DoubleSide});
        const profile = (lower,upper) => [
          new T.Vector2(inner,lower),new T.Vector2(outer,lower),new T.Vector2(outer,upper),
          new T.Vector2(inner,upper),new T.Vector2(inner,lower)
        ];
        function tube(lower,upper,material,fullWidth) {
          const shell = new T.Mesh(new T.LatheGeometry(profile(lower,upper),64,fullWidth ? 0 : Math.PI/3, fullWidth ? Math.PI*2 : Math.PI*4/3),material);
          shell.position.x = x;
          shell.castShadow = !transparent;
          scene.add(shell);
        }
        tube(bottom-.27,top+.03,pipeMaterial,transparent);
        tube(top-.065,top+.035,trim,transparent);
        tube(bottom-.28,bottom-.13,trim,true);
        if (!transparent) {
          for (const side of [-1,1]) {
            box(scene,.045,height+.13,.048,trim,x+side*.31,(top+bottom-.1)/2,.18);
          }
        }

        const magnet = new T.Group();
        const radius = .224;
        cyl(magnet,radius,.258,magnetRed,0,.142,0);
        cyl(magnet,radius,.258,magnetBlue,0,-.142,0);
        cyl(magnet,radius+.003,.026,steel,0,0,0);
        poles.forEach((material,index) => {
          const face = new T.Mesh(poleFace,material);
          face.position.set(0,index === 0 ? .142 : -.142,radius+.002);
          magnet.add(face);
        });
        magnet.position.x = x;
        scene.add(magnet);

        const gate = new T.Group();
        box(gate,.60,.045,.075,gateMaterial,-.58,0,.20);
        box(gate,.22,.066,.14,gateMaterial,.47,0,.10);
        gate.position.x = x;
        scene.add(gate);
        return {magnet,gate};
      });

      return {
        draw(positions,mark) {
          sets.forEach(({magnet,gate},index) => {
            magnet.position.y = scaleY(positions[index]);
            gate.position.y = scaleY(mark);
          });
          if (!host.clientWidth || !host.clientHeight) return;
          const ratio = host.clientWidth / host.clientHeight;
          const halfView = Math.max(3.10,5.06/ratio);
          cam.fov = T.MathUtils.radToDeg(2*Math.atan(halfView/Math.hypot(cam.position.z,cam.position.y-center)));
          cam.updateProjectionMatrix();
          stage.render();
        },
        dispose
      };
    } catch (error) {
      dispose();
      throw error;
    }
  }

  buildDiagram();
  const resize = new ResizeObserver(() => {
    if (lab.open && !frame) draw();
  });
  function useDiagram() {
    const view = view3D;
    view3D = undefined;
    host.hidden = true;
    diagram.removeAttribute('hidden');
    view?.dispose();
  }
  function contextLost() {
    host.removeEventListener('webglcontextlost',contextLost,true);
    useDiagram();
    if (lab.open) draw();
  }

  window.openLenzLab = () => {
    if (lab.open) return;
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    lab.showModal();
    if (window.labCircuitGeometry) {
      host.hidden = false;
      try {
        view3D = makeBench(window.labCircuitGeometry);
        host.addEventListener('webglcontextlost',contextLost,true);
        diagram.setAttribute('hidden','');
      } catch {
        useDiagram();
      }
    }
    reset();
    resize.observe(query('.lenz-stage'));
  };

  lab.addEventListener('close', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    resize.disconnect();
    host.removeEventListener('webglcontextlost',contextLost,true);
    useDiagram();
    document.body.style.overflow = oldOverflow;
  });
})();
