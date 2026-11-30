(() => {
  'use strict';

  const specs = {
    4:{
      phases:[
        ['Nạp','Pít-tông đi xuống. Xupáp nạp mở để hòa khí vào xi-lanh.',90],
        ['Nén','Pít-tông đi lên và nén hòa khí. Hai xupáp đóng.',270],
        ['Cháy – sinh công','Bugi đánh lửa đầu kỳ. Khí cháy giãn nở và đẩy pít-tông xuống.',385],
        ['Xả','Xupáp xả mở. Pít-tông đi lên đẩy khí cháy ra ngoài.',630]
      ],
      theory:'Động cơ xăng 4 kỳ thực hiện nạp, nén, cháy – sinh công và xả trong hai vòng trục khuỷu (720°). Bugi đánh lửa ở đầu kỳ sinh công trong mô hình. Thời điểm mở xupáp được lý tưởng hóa.',
      description:'Quan sát bốn kỳ nạp, nén, sinh công và xả qua pít-tông, bugi và hai xupáp.'
    },
    2:{
      phases:[
        ['Pít-tông đi xuống','Cháy – sinh công. Khi pít-tông gần điểm chết dưới, cửa xả mở trước, tiếp đó là cửa quét.',50],
        ['Pít-tông đi lên','Cửa quét đóng trước cửa xả. Hòa khí trong xi-lanh được nén, đồng thời hòa khí mới được hút vào cácte.',290]
      ],
      theory:'Động cơ xăng 2 kỳ kiểu quét cácte hoàn tất chu trình trong một vòng trục khuỷu (360°). Pít-tông điều khiển cửa xả và cửa quét; van nạp một chiều cấp hòa khí vào cácte. Khí nạp và khí xả có thể trao đổi đồng thời quanh điểm chết dưới.',
      description:'Theo dõi động cơ xăng hai kỳ kiểu quét cácte, cửa xả mở trước cửa quét và van nạp một chiều.'
    }
  };

  SUBJECT_CATALOG.technology.topics.push({
    topicVi:'THPT · Động cơ đốt trong',topicEn:'Upper secondary · Internal combustion engines',
    experiments:[4,2].map(mode=>({
      id:'engine-'+mode+'t',ready:true,kind:'model',code:'CN-DC'+mode,
      titleVi:'Động cơ đốt trong '+mode+' kỳ',titleEn:mode+'-stroke internal combustion engine',
      descVi:specs[mode].description,descEn:mode+'-stroke spark ignition engine cutaway',
      keywords:'động cơ xăng '+mode+' thì piston cácte',thumbImage:'assets/engine-'+mode+'t.webp',
      report:{
        goal:'Xác định quan hệ giữa góc trục khuỷu, chuyển động của pít-tông và quá trình nạp, xả trong một chu trình.',
        apparatus:'Mô hình cắt lớp động cơ xăng '+mode+' kỳ, vạch góc trục khuỷu và bảng chỉ thị cửa khí.',
        procedure:'Chạy chậm hoặc chọn từng kỳ. Tạm dừng ở các góc khác nhau, ghi vị trí pít-tông và trạng thái đường khí. So sánh số vòng trục khuỷu cần cho một chu trình.'
      }
    }))
  });

  const {geometry,makePainter}=window.engineScene;
  const {x,crankY,radius,rod,crownOffset,exhaustTop,transferTop}=geometry;
  const tdc = crankY-radius-rod;
  function engineState(mode,position) {
    const cycle=mode*180;
    const angle=position%cycle;
    const radians=angle*Math.PI/180;
    const shaftX=x+radius*Math.sin(radians);
    const shaftY=crankY-radius*Math.cos(radians);
    const pinY=shaftY-Math.sqrt(rod*rod-(shaftX-x)**2);
    const crown=pinY-crownOffset;
    const phase=Math.floor(angle/180);
    const local=angle%180;
    const down=phase%2===0;
    const dead=local<.03;
    const lift=dead?0:12*Math.sin(local*Math.PI/180);
    const travel=(pinY-tdc)/(2*radius)*100;
    if (mode===4) {
      const intakeLift=phase===0?lift:0;
      const exhaustLift=phase===3?lift:0;
      return {mode,angle,radians,shaftX,shaftY,pinY,crown,phase,down,dead,travel,
        intake:intakeLift>0,exhaust:exhaustLift>0,transfer:false,intakeLift,exhaustLift,
        spark:phase===2&&local<24,gas:['fresh','compressed','hot','spent'][phase],
        title:specs[4].phases[phase][0],description:specs[4].phases[phase][1]};
    }

    const exhaust=crown>exhaustTop, transfer=crown>transferTop;
    const intake=!down&&!transfer&&!dead;
    const spark=angle<24;
    let title=down?'Giãn nở sinh công':'Nén trong xi-lanh';
    let description=specs[2].phases[phase][1];
    if (transfer) {
      title='Quét khí';
      description='Hòa khí từ cácte đi qua cửa quét vào xi-lanh và đẩy khí cháy ra cửa xả.';
    } else if (exhaust) {
      title='Cửa xả mở';
      description=down?'Cửa xả mở trước để khí cháy thoát ra. Cửa quét sắp mở.':'Cửa quét đã đóng. Khí còn thoát qua cửa xả cho tới khi pít-tông che cửa.';
    }
    const gas=transfer?'sweep':exhaust?'spent':down?'hot':'compressed';
    return {mode,angle,radians,shaftX,shaftY,pinY,crown,phase,down,dead,travel,intake,exhaust,transfer,spark,gas,title,description};
  }

  const lab=document.createElement('dialog');
  lab.id='engine-lab';
  lab.setAttribute('aria-labelledby','engine-title');
  lab.innerHTML=`
    <header class="mech-header">
      <button type="button" data-action="close" autofocus>← Công nghệ</button>
      <h2 id="engine-title"></h2>
      <div class="mech-options">
        <button type="button" data-action="play" class="mech-primary">Chạy mô phỏng</button>
        <button type="button" data-action="reset">Đặt lại</button>
      </div>
    </header>
    <div class="mech-layout">
      <div class="mech-view">
        <canvas class="mech-scene" role="img">Mô hình cắt lớp động cơ.</canvas>
        <dl class="mech-meters">
          <div><dt>Góc trục khuỷu</dt><dd data-read="angle">—</dd></div>
          <div><dt>Vị trí pít-tông</dt><dd data-read="position">—</dd></div>
          <div><dt>Một chu trình</dt><dd data-read="cycle">—</dd></div>
        </dl>
      </div>
      <aside class="mech-aside" aria-label="Điều khiển và kết quả">
        <section class="mech-panel">
          <h3>Chu trình động cơ</h3>
          <div class="mech-options" role="group" aria-label="Chọn động cơ">
            <button type="button" data-mode="4">4 kỳ</button>
            <button type="button" data-mode="2">2 kỳ</button>
          </div>
          <p class="mech-current" data-read="phase"></p>
          <p data-read="description"></p>
          <dl class="engine-valves">
            <div><dt data-intake-label></dt><dd data-read="intake"></dd></div>
            <div><dt data-exhaust-label></dt><dd data-read="exhaust"></dd></div>
            <div data-transfer><dt>Cửa quét</dt><dd data-read="transfer"></dd></div>
          </dl>
        </section>
        <section class="mech-panel">
          <h3>Quan sát từng kỳ</h3>
          <div class="engine-phase-options" role="group" aria-label="Chọn kỳ"></div>
          <button type="button" data-action="sweep" hidden>Xem quét khí</button>
          <div class="mech-setting"><label for="engine-angle">Góc trục khuỷu</label><output for="engine-angle"></output></div>
          <div class="touch-stepper">
            <button type="button" data-action="angle-down" aria-label="Giảm góc trục khuỷu 5 độ">−</button>
            <input type="range" id="engine-angle" min="0" max="720" step="5" value="0">
            <button type="button" data-action="angle-up" aria-label="Tăng góc trục khuỷu 5 độ">+</button>
          </div>
          <div class="mech-setting"><label for="engine-speed">Tốc độ trục khuỷu</label><output for="engine-speed"></output></div>
          <div class="touch-stepper">
            <button type="button" data-action="speed-down" aria-label="Giảm tốc độ trục khuỷu">−</button>
            <input type="range" id="engine-speed" min="5" max="60" step="1" value="18">
            <button type="button" data-action="speed-up" aria-label="Tăng tốc độ trục khuỷu">+</button>
          </div>
        </section>
        <section class="mech-panel">
          <h3>Quan sát đã ghi</h3>
          <div class="mech-options">
            <button type="button" data-action="record">Ghi trạng thái</button>
            <button type="button" data-action="report">Báo cáo A4</button>
          </div>
          <div class="mech-history" hidden>
            <table aria-label="Các trạng thái động cơ đã ghi">
              <thead><tr><th>Lần</th><th>Góc</th><th>Vị trí</th><th>Đường khí mở</th></tr></thead>
              <tbody id="engine-records"></tbody>
            </table>
            <p data-report-summary></p>
          </div>
          <p class="mech-feedback" role="status"></p>
        </section>
        <details class="mech-panel mech-theory">
          <summary>Nguyên lý hoạt động</summary>
          <p data-report-theory></p>
          <p>Màu xanh biểu thị hòa khí mới. Màu cam biểu thị khí cháy đang giãn nở. Màu xám biểu thị khí xả.</p>
        </details>
      </aside>
    </div>`;
  document.body.append(lab);

  const find=selector=>lab.querySelector(selector);
  const action=name=>find(`[data-action="${name}"]`);
  const readings=new Map([...lab.querySelectorAll('[data-read]')].map(node=>[node.dataset.read,node]));
  const setText=(node,text)=>{if(node.textContent!==text) node.textContent=text;};
  const angleInput=find('#engine-angle'), speedInput=find('#engine-speed');
  const angleOut=find('output[for=engine-angle]'), speedOut=find('output[for=engine-speed]');
  const phaseControls=find('.engine-phase-options'), canvas=find('.mech-scene');
  const paint=makePainter(canvas);
  const rows=find('#engine-records');
  const saved=new Map([[4,[]],[2,[]]]);
  let mode=4, angle=0, state, playing=false, frame=0, lastTime, oldOverflow;

  function positionLabel(state) {
    if (state.dead) return state.down?'Điểm chết trên':'Điểm chết dưới';
    return Math.round(state.travel)+'% hành trình';
  }

  function update() {
    state=engineState(mode,angle);
    const shownAngle=Math.floor(angle);
    setText(readings.get('angle'),shownAngle+'°');
    setText(readings.get('position'),positionLabel(state));
    setText(readings.get('cycle'),mode/2+' vòng · '+mode*180+'°');
    setText(readings.get('phase'),state.title);
    setText(readings.get('description'),state.description);
    for (const key of ['intake','exhaust','transfer']) {
      const node=readings.get(key);
      setText(node,state[key]?'Mở':'Đóng');
      node.toggleAttribute('data-open',state[key]);
    }
    for(const [index,button] of [...phaseControls.children].entries()) button.setAttribute('aria-pressed',index===state.phase);
    angleInput.value=Math.round(shownAngle/5)*5;
    const angleText=shownAngle+'°';
    angleOut.value=angleText;
    angleInput.setAttribute('aria-valuetext',angleText);
    speedOut.value=speedInput.value+' vòng/phút';
    speedInput.setAttribute('aria-valuetext',speedOut.value);
    action('angle-down').disabled=shownAngle===0;
    action('angle-up').disabled=shownAngle===+angleInput.max;
    action('speed-down').disabled=speedInput.value===speedInput.min;
    action('speed-up').disabled=speedInput.value===speedInput.max;
    setText(action('play'),playing?'Tạm dừng':'Chạy mô phỏng');
    if(lab.open) paint(state);
  }

  function stop() {
    playing=false;
    cancelAnimationFrame(frame);
    frame=0;
  }

  function tick(now) {
    lastTime??=now;
    angle=(angle+Math.min(.08,(now-lastTime)/1000)*6*+speedInput.value)%(mode*180);
    lastTime=now;
    update();
    frame=requestAnimationFrame(tick);
  }

  function go(value) {
    stop();
    angle=value;
    update();
  }

  action('play').onclick=()=>{
    if(playing) stop();
    else {
      playing=true;
      lastTime=undefined;
      frame=requestAnimationFrame(tick);
    }
    update();
  };
  angleInput.oninput=()=>go(+angleInput.value);
  speedInput.oninput=update;
  for (const [name,direction] of [['angle-down',-5],['angle-up',5]]) {
    action(name).onclick=()=>go(Math.min(+angleInput.max,Math.max(0,Math.round(angle/5)*5+direction)));
  }
  action('speed-down').onclick=()=>{speedInput.stepDown();update();};
  action('speed-up').onclick=()=>{speedInput.stepUp();update();};
  action('sweep').onclick=()=>go(165);
  action('reset').onclick=()=>{
    speedInput.value=18;
    find('[role=status]').textContent='';
    go(0);
  };
  action('close').onclick=()=>lab.close();
  action('report').onclick=()=>window.labReport(lab.id);

  function renderLog() {
    const log=saved.get(mode), last=log.at(-1);
    rows.replaceChildren();
    log.forEach(({angle,location,open},index)=>{
      const row=rows.insertRow();
      [index+1,angle,location,open].forEach(value=>row.insertCell().textContent=value);
    });
    find('.mech-history').hidden=!last;
    find('[data-report-summary]').textContent=last?
      `Lần ghi gần nhất ở góc ${last.angle}, pít-tông ở ${last.location.toLowerCase()}, giai đoạn ${last.title.toLowerCase()}. Đường khí mở: ${last.open}.`:'';
  }

  action('record').onclick=()=>{
    const open=[state.intake?'Nạp':'',state.exhaust?'Xả':'',state.transfer?'Quét':''].filter(Boolean).join(', ') || '—';
    saved.get(mode).push({angle:readings.get('angle').textContent,location:positionLabel(state),title:state.title,open});
    renderLog();
    find('[role=status]').textContent='Đã ghi trạng thái vào bảng và báo cáo.';
  };

  lab.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>window.openExperiment('engine-'+button.dataset.mode+'t'));
  const observer=new ResizeObserver(()=>{if(lab.open) paint(state);});
  lab.addEventListener('close',()=>{
    stop();
    observer.disconnect();
    document.body.style.overflow=oldOverflow;
  });
  window.openEngineLab=id=>{
    const choice=id==='engine-4t'?4:2;
    if(lab.open&&choice===mode) return;
    mode=choice;
    const spec=specs[mode];
    angleInput.max=mode*180;
    find('#engine-title').textContent='Động cơ đốt trong '+mode+' kỳ';
    canvas.setAttribute('aria-label',spec.description);
    find('[data-report-theory]').textContent=spec.theory;
    find('[data-intake-label]').textContent=mode===4?'Xupáp nạp':'Van nạp';
    find('[data-exhaust-label]').textContent=mode===4?'Xupáp xả':'Cửa xả';
    find('[data-transfer]').hidden=mode===4;
    action('sweep').hidden=mode===4;
    phaseControls.innerHTML=spec.phases.map(([name])=>`<button type="button">${name}</button>`).join('');
    [...phaseControls.children].forEach((button,i)=>button.onclick=()=>go(spec.phases[i][2]));
    lab.querySelectorAll('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',+button.dataset.mode===mode));
    renderLog();
    if(!lab.open) {
      oldOverflow=document.body.style.overflow;
      document.body.style.overflow='hidden';
      lab.showModal();
      observer.observe(canvas);
    }
    action('reset').click();
  };
})();
