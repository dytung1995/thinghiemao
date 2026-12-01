(() => {
  'use strict';

  const id='copperPlating';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const speed=15;
  let mounted=false, renderScene, ui, history, elapsed, closed, frame=0, lastTick;

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-copper-plating] .surface{padding:6px;min-width:0}
    #lab[data-copper-plating] #drawing{display:block;width:100%;height:auto;max-height:74dvh;border-radius:12px;background:#e2eef1}
    #lab[data-copper-plating] button{min-width:44px;min-height:44px}
    #lab[data-copper-plating] #cp-switch-target{cursor:pointer}
    #lab[data-copper-plating] button:disabled{opacity:.47;cursor:not-allowed}
    .cp-actions{display:grid;gap:7px}
    .cp-actions button{margin:0;border:1px solid #b7d1da;border-radius:9px;background:#edf6f9;color:#17485d;
      padding:8px 10px;font-size:14px;font-weight:680;line-height:1.2}
    .cp-actions button[data-cp-action=power]{background:#166674;border-color:#166674;color:white}
    .cp-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
    .cp-status,.cp-summary{margin:0;padding:8px 9px;border-radius:8px;background:#e7f4f6;color:#244f5c;font-size:14px;line-height:1.4}
    .cp-summary{margin-top:8px}
    .cp-readings{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .cp-readings div{display:grid;grid-template-columns:1fr 1.3fr;align-items:center;gap:7px;padding:6px 0;border-bottom:1px solid #d3e5ea}
    .cp-readings dd{display:flex;justify-content:flex-end;align-items:center;gap:6px;text-align:right;margin:0;font-weight:720}
    .cp-clock{color:#155b6f}
    .cp-swatch{flex:none;width:17px;height:17px;border:1px solid #607f8e;border-radius:4px;background:linear-gradient(120deg,#738995,#e3eef1,#8196a0)}
    .cp-swatch[data-color=trace]{background:linear-gradient(120deg,#91a6af,#d28c62,#d7e5e9)}
    .cp-swatch[data-color=copper]{background:linear-gradient(120deg,#9c462d,#eda775,#b15237);border-color:#a16247}
    .cp-result-table{width:100%;border-collapse:collapse;text-align:center;font-size:12px}
    .cp-result-table th,.cp-result-table td{padding:4px 3px;border:1px solid #d2e1e7}
    .cp-result-table caption{margin-bottom:4px;text-align:left;font-weight:750}
    @media(min-width:850px){#lab[data-copper-plating] .panel{grid-template-columns:minmax(0,1fr) minmax(285px,330px);gap:10px}}
  `;
  document.head.append(style);

  function timeLabel(seconds){
    return Math.floor(seconds/60)+' phút '+String(seconds%60).padStart(2,'0')+' giây';
  }

  function observation(){
    const seconds=Math.floor(elapsed);
    const color=seconds<6?'silver':seconds<60?'trace':'copper';
    const cathode={silver:'Bạc xám',trace:'Có đốm đỏ nâu',copper:'Phủ đồng đỏ nâu'}[color];
    const anode=seconds<60?'Màu đồng đỏ':'Mòn nhẹ ở phần ngập';
    return {seconds,color,cathode,anode,closed};
  }

  function write(node,text){
    if(node.textContent!==text)node.textContent=text;
  }

  function render(){
    renderScene({closed,elapsed});
    const data=observation();
    write(ui.clock,timeLabel(data.seconds));
    write(ui.cathode,data.cathode);
    write(ui.anode,data.anode);
    if(ui.swatch.dataset.color!==data.color)ui.swatch.dataset.color=data.color;
    const last=history.at(-1);
    record.disabled=data.seconds===last?.seconds&&closed===last.closed;
  }

  function syncControls(){
    lab.toggleAttribute('data-copper-plating-running',closed);
    write(ui.power,closed?'Mở công tắc':'Đóng công tắc');
    ui.power.setAttribute('aria-pressed',String(closed));
    ui.advance.disabled=!closed;
    ui.status.textContent=closed?'Mạch kín. Quan sát phần inox ngập trong dung dịch.':elapsed===0?
      'Mạch hở. Ghi màu ban đầu của inox rồi đóng công tắc.':elapsed>=6?
      'Mạch hở. Quá trình mạ dừng và lớp đồng đã bám vẫn còn.':'Mạch hở. Thời gian đóng mạch tạm dừng.';
    render();
  }

  function tick(now){
    if(!mounted||cur?.id!==id||!closed)return;
    if(lastTick!==null)elapsed+=Math.min(.15,(now-lastTick)/1000)*speed;
    lastTick=now;
    render();
    frame=requestAnimationFrame(tick);
  }

  function togglePower(){
    closed=!closed;
    if(closed){
      lastTick=null;
      frame=requestAnimationFrame(tick);
    }else cancelAnimationFrame(frame);
    syncControls();
  }

  function reset(){
    cancelAnimationFrame(frame);
    elapsed=0;
    closed=false;
    syncControls();
  }

  function showRecords(){
    if(!history.length){
      records.textContent='Chưa ghi quan sát.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="cp-result-table"><caption>Quan sát hai điện cực</caption><thead><tr>
      <th scope="col">Thời gian đóng mạch</th><th scope="col">Công tắc</th><th scope="col">Inox (−)</th><th scope="col">Đồng (+)</th>
      </tr></thead><tbody>${history.map(data=>`<tr><td>${timeLabel(data.seconds)}</td>
      <td>${data.closed?'Đóng':'Mở'}</td><td>${data.cathode}</td><td>${data.anode}</td></tr>`).join('')}</tbody></table>`;
    const last=history.at(-1);
    ui.summary.hidden=false;
    ui.summary.textContent=last.color==='silver'?`Sau ${timeLabel(last.seconds)} đóng mạch, thanh inox vẫn có màu bạc xám.`:
      `Sau ${timeLabel(last.seconds)} đóng mạch, màu đỏ nâu trên inox cho thấy đồng kim loại đã bám lên cực âm.`;
  }

  function mountControls(){
    controls.innerHTML=`<div class="cp-actions">
      <button type="button" data-cp-action="power" aria-pressed="false">Đóng công tắc</button>
      <div class="cp-options">
        <button type="button" data-cp-action="advance">Tua thêm 1 phút</button>
        <button type="button" data-cp-action="reset">Đặt lại lượt</button>
      </div>
      <p class="cp-status" role="status"></p>
    </div>`;
    readout.innerHTML=`<dl class="cp-readings">
      <div><dt>Thời gian đóng mạch</dt><dd class="cp-clock" data-cp-reading="clock"></dd></div>
      <div><dt>Thanh inox (−)</dt><dd><span class="cp-swatch" aria-hidden="true"></span><span data-cp-reading="cathode"></span></dd></div>
      <div><dt>Thanh đồng (+)</dt><dd data-cp-reading="anode"></dd></div>
    </dl><p class="cp-summary" data-report-summary hidden></p>`;
    const action=key=>controls.querySelector(`[data-cp-action=${key}]`);
    const value=key=>readout.querySelector(`[data-cp-reading=${key}]`);
    ui={power:action('power'),advance:action('advance'),status:controls.querySelector('[role=status]'),
      clock:value('clock'),cathode:value('cathode'),anode:value('anode'),swatch:readout.querySelector('.cp-swatch'),
      summary:readout.querySelector('[data-report-summary]')};
    ui.power.onclick=togglePower;
    ui.advance.onclick=()=>{
      if(!closed)return;
      elapsed+=60;
      render();
    };
    action('reset').onclick=reset;
  }

  function clean(){
    if(!mounted)return;
    cancelAnimationFrame(frame);
    mounted=false;
    delete lab.dataset.copperPlating;
    delete lab.dataset.copperPlatingRunning;
    delete lab.dataset.labReportId;
    scene.onclick=null;
    scene.setAttribute('viewBox','0 0 640 420');
    if(previous.label===null)scene.removeAttribute('aria-label');
    else scene.setAttribute('aria-label',previous.label);
    record.disabled=false;
    record.textContent=previous.recordLabel;
    renderScene=null;
    ui=null;
  }

  window.draw=function(){
    if(cur?.id!==id){clean();return previous.draw.apply(this,arguments);}
    if(mounted)return;
    mounted=true;
    lab.dataset.copperPlating='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 1020 590');
    scene.setAttribute('aria-label','Mạch hai pin nối tiếp, công tắc, thanh đồng nối cực dương và thanh inox nối cực âm trong dung dịch CuSO₄');
    scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    scene.onclick=event=>{
      if(event.target.closest('#cp-switch-target'))togglePower();
    };
    renderScene=window.makeCopperPlatingScene(scene);
    mountControls();
    history=[];
    record.textContent='Ghi quan sát';
    $('hint').textContent='Chạm công tắc trên mô hình hoặc dùng nút điều khiển. Khi mạch kín, 1 giây thực tương ứng 15 giây mô phỏng.';
    reset();
    showRecords();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(record.disabled)return;
    history.push(observation());
    showRecords();
    render();
  };
  window.resetData=function(){
    if(cur?.id!==id)return previous.resetData.apply(this,arguments);
    history=[];
    showRecords();
    render();
  };
})();
