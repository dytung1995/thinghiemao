(() => {
  'use strict';

  const id='soundProduction';
  const lab=$('lab'), scene=$('drawing'), controls=$('sliders'), readout=$('readout'), records=$('records');
  const record=lab.querySelector('button[onclick="capture()"]');
  const previous={draw,back,capture,resetData,label:scene.getAttribute('aria-label'),recordLabel:record.textContent};
  const levels=[{name:'Nhẹ',amplitude:.35},{name:'Vừa',amplitude:.64},{name:'Mạnh',amplitude:1}];
  const minLength=4, maxLength=12;
  const number=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
  let mounted=false, ui, renderScene, usingFork, length, level, trial, playing, saved, audible, audioBlocked;
  let audioContext, voice, frame=0, started;

  const css=document.createElement('style');
  css.textContent=`
    #lab[data-sound-production] .surface{padding:6px;min-width:0}
    #lab[data-sound-production] #drawing{display:block;width:100%;height:auto;max-height:75dvh;border-radius:12px;background:#e2eff2}
    #lab[data-sound-production] button{min-width:44px;min-height:44px}
    #lab[data-sound-production] button:disabled{opacity:.46;cursor:not-allowed}
    .snd-controls{display:grid;gap:7px}
    .snd-controls [hidden]{display:none!important}
    .snd-modes,.snd-steps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .snd-levels{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
    .snd-controls button:not(.touch-stepper>button){margin:0;border:1px solid #b8d1db;border-radius:9px;background:#edf6f8;color:#265469;
      padding:7px 9px;font-size:14px;line-height:1.2}
    .snd-controls button:not(.touch-stepper>button)[aria-pressed=true]{background:#d8edf0;border-color:#8ab7c1;font-weight:750}
    .snd-controls button[data-snd-action=play]{background:#166875;border-color:#166875;color:white;font-weight:750}
    .snd-setting{padding:7px 9px;border:1px solid #d2e4e9;border-radius:9px;background:#f5fafb}
    .snd-setting label{display:flex;justify-content:space-between;gap:7px;margin:0 0 5px;font-size:14px;color:#24586a;font-weight:700}
    .snd-setting output{white-space:nowrap}
    .snd-strength-label{margin:0 0 5px;font-size:14px;font-weight:700;color:#24586a}
    .snd-status,.snd-summary{margin:0;padding:8px 10px;border-radius:8px;background:#e8f4f5;color:#254f60;font-size:14px;line-height:1.4}
    .snd-summary{margin-top:8px}
    .snd-readings{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
    .snd-readings div{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #d6e4e8}
    .snd-readings dd{margin:0;text-align:right;font-weight:750}
    .snd-table{width:100%;border-collapse:collapse;text-align:center;font-size:12px;font-variant-numeric:tabular-nums}
    .snd-table th,.snd-table td{padding:4px 3px;border:1px solid #d5e4e8}
    .snd-table caption{text-align:left;margin-bottom:4px;font-weight:700}
    @media(min-width:850px){#lab[data-sound-production] .panel{grid-template-columns:minmax(0,1fr) minmax(300px,350px);gap:10px}}
  `;
  document.head.append(css);

  function write(node,text){
    if(node.textContent!==text)node.textContent=text;
  }

  function currentFrequency(){
    return usingFork?440:220*(8/length)**2;
  }

  function envelope(){
    return playing?trial.amplitude*Math.exp(-4*trial.elapsed/trial.duration):0;
  }

  function render(){
    const amplitude=envelope();
    const frequency=currentFrequency();
    const elapsed=trial?.elapsed??0;
    const visualFrequency=usingFork?4:Math.min(5.3,2+frequency/210);
    const motion=playing?amplitude*Math.sin(2*Math.PI*visualFrequency*elapsed):0;
    renderScene({usingFork,length,amplitude,motion,frequency,elapsed});
    write(ui.frequency,number.format(frequency)+' Hz');
    write(ui.amplitude,Math.round(amplitude*100)+'%');
  }

  function syncControls(){
    ui.lengthGroup.hidden=usingFork;
    ui.range.value=String(length);
    ui.lengthDisplay.value=length+' cm';
    ui.range.disabled=playing;
    ui.lower.disabled=playing||length<=minLength;
    ui.higher.disabled=playing||length>=maxLength;
    for(const button of ui.modeButtons)button.setAttribute('aria-pressed',String((button.dataset.sndMode==='fork')===usingFork));
    for(const button of ui.levelButtons){
      button.disabled=playing;
      button.setAttribute('aria-pressed',String(Number(button.dataset.sndLevel)===level));
    }
    write(ui.play,usingFork?'Gõ âm thoa':'Gảy thước');
    write(ui.audio,audible?'Tắt âm thanh':'Bật âm thanh');
    ui.audio.setAttribute('aria-pressed',String(audible));
    ui.stop.disabled=!playing;
    ui.audioNotice.hidden=!audioBlocked;
    write(ui.status,playing?(usingFork?'Âm thoa dao động. Quả cầu nhẹ giúp nhận ra chuyển động.':'Đầu thước dao động quanh vị trí cân bằng.'):
      trial?.result==='Dừng khi chạm'?'Dao động và âm dừng khi giữ nguồn âm.':
      trial?'Dao động tắt dần. Thử đổi mức kích thích hoặc chiều dài rồi làm lại.':
      usingFork?'Gõ âm thoa và quan sát quả cầu nhẹ trước và sau khi gõ.':'Đổi chiều dài phần tự do, sau đó gảy đầu thước.');
    const result=playing?'Đang dao động':trial?.result;
    record.disabled=!trial||saved.some(row=>row.trial===trial&&row.result===result);
    render();
  }

  function stopVoice(){
    if(!voice)return;
    const now=audioContext.currentTime;
    const {oscillator,gain}=voice;
    voice=null;
    const value=gain.gain.value;
    if(gain.gain.cancelAndHoldAtTime)gain.gain.cancelAndHoldAtTime(now);
    else{
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(value,now);
    }
    gain.gain.linearRampToValueAtTime(0,now+.035);
    oscillator.stop(now+.04);
  }

  async function playVoice(){
    if(!audible||!playing)return;
    const sample=trial;
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)throw new Error('Web Audio unavailable');
      audioContext??=new Context();
      await audioContext.resume();
      if(!mounted||!audible||!playing||sample!==trial)return;
      if(audioContext.state!=='running')throw new Error('Web Audio suspended');
      const remaining=sample.duration-sample.elapsed;
      if(remaining<=.02)return;
      stopVoice();
      const oscillator=audioContext.createOscillator(), gain=audioContext.createGain();
      const now=audioContext.currentTime;
      oscillator.type=sample.usingFork?'sine':'triangle';
      oscillator.frequency.value=sample.frequency;
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      gain.gain.setValueAtTime(.0001,now);
      gain.gain.exponentialRampToValueAtTime(.095*envelope(),now+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,now+remaining);
      const currentVoice={oscillator,gain};
      voice=currentVoice;
      oscillator.onended=()=>{
        if(voice===currentVoice)voice=null;
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(now);
      oscillator.stop(now+remaining);
      audioBlocked=false;
      ui.audioNotice.hidden=true;
    }catch{
      if(!mounted||sample!==trial||!audible)return;
      audioBlocked=true;
      ui.audioNotice.hidden=false;
    }
  }

  function finish(result){
    cancelAnimationFrame(frame);
    stopVoice();
    playing=false;
    trial.result=result;
    syncControls();
  }

  function tick(now){
    if(!mounted||cur?.id!==id||!playing)return;
    started??=now;
    trial.elapsed=(now-started)/1000;
    if(trial.elapsed>=trial.duration){finish('Tắt dần');return;}
    render();
    frame=requestAnimationFrame(tick);
  }

  function play(){
    cancelAnimationFrame(frame);
    stopVoice();
    trial={usingFork,length,level,amplitude:levels[level].amplitude,frequency:currentFrequency(),duration:usingFork?2.8:1.65,elapsed:0};
    started=null;
    playing=true;
    syncControls();
    playVoice();
    frame=requestAnimationFrame(tick);
  }

  function resetTrial(){
    cancelAnimationFrame(frame);
    stopVoice();
    playing=false;
    trial=null;
    syncControls();
  }

  function showRecords(){
    if(!saved.length){
      records.textContent='Chưa ghi quan sát.';
      ui.summary.hidden=true;
      ui.summary.textContent='';
      return;
    }
    records.innerHTML=`<table class="snd-table"><caption>Kết quả tạo âm</caption><thead><tr>
      <th scope="col">Nguồn âm</th><th scope="col">Chiều dài</th><th scope="col">Kích thích</th><th scope="col">Tần số (Hz)</th>
      <th scope="col">Biên độ ban đầu</th><th scope="col">Quan sát</th></tr></thead><tbody>${saved.map(({trial:sample,result})=>
      `<tr><td>${sample.usingFork?'Âm thoa':'Thước thép'}</td><td>${sample.usingFork?'—':sample.length+' cm'}</td>
      <td>${levels[sample.level].name}</td><td>${number.format(sample.frequency)}</td><td>${Math.round(sample.amplitude*100)}%</td><td>${result}</td></tr>`
      ).join('')}</tbody></table>`;
    const {trial:sample,result}=saved.at(-1);
    ui.summary.hidden=false;
    ui.summary.textContent=`${sample.usingFork?'Âm thoa':'Thước thép'} dao động ở ${number.format(sample.frequency)} Hz sau khi kích thích. ${result==='Dừng khi chạm'?'Âm dừng khi giữ nguồn âm.':'So sánh các lần thử để liên hệ biên độ với độ to và tần số với độ cao.'}`;
  }

  function mountControls(){
    controls.innerHTML=`<div class="snd-controls">
      <div class="snd-modes" role="group" aria-label="Nguồn âm"><button type="button" data-snd-mode="fork">Âm thoa</button>
        <button type="button" data-snd-mode="ruler">Thước thép</button></div>
      <div class="snd-setting" data-snd-length>
        <label for="snd-length">Chiều dài phần tự do <output for="snd-length"></output></label>
        <div class="touch-stepper"><button type="button" data-snd-action="lower" aria-label="Giảm 1 cm">−</button>
          <input type="range" id="snd-length" min="${minLength}" max="${maxLength}" step="1" value="8">
          <button type="button" data-snd-action="higher" aria-label="Tăng 1 cm">+</button></div>
      </div>
      <div class="snd-setting">
        <p class="snd-strength-label" id="snd-level-label">Mức kích thích</p>
        <div class="snd-levels" role="group" aria-labelledby="snd-level-label">${levels.map(({name},i)=>
          `<button type="button" data-snd-level="${i}">${name}</button>`).join('')}</div>
      </div>
      <button type="button" data-snd-action="play">Gõ âm thoa</button>
      <div class="snd-steps"><button type="button" data-snd-action="stop">Chạm để dừng</button>
        <button type="button" data-snd-action="audio">Tắt âm thanh</button></div>
      <p class="snd-status" role="status"></p>
      <p class="snd-status" data-snd-audio-notice role="status" hidden>Trình duyệt chưa phát được âm thanh.</p>
    </div>`;
    readout.innerHTML=`<dl class="snd-readings">
      <div><dt>Tần số của nguồn</dt><dd data-snd-reading="frequency"></dd></div>
      <div><dt>Biên độ tương đối</dt><dd data-snd-reading="amplitude"></dd></div>
    </dl><p class="snd-summary" data-report-summary hidden></p>`;
    const action=key=>controls.querySelector(`[data-snd-action=${key}]`);
    const reading=key=>readout.querySelector(`[data-snd-reading=${key}]`);
    ui={modeButtons:[...controls.querySelectorAll('[data-snd-mode]')],levelButtons:[...controls.querySelectorAll('[data-snd-level]')],
      lengthGroup:controls.querySelector('[data-snd-length]'),range:$('snd-length'),lengthDisplay:controls.querySelector('output'),
      lower:action('lower'),higher:action('higher'),play:action('play'),stop:action('stop'),audio:action('audio'),
      status:controls.querySelector('[role=status]'),audioNotice:controls.querySelector('[data-snd-audio-notice]'),
      frequency:reading('frequency'),amplitude:reading('amplitude'),summary:readout.querySelector('[data-report-summary]')};
    function setLength(value){
      length=value;
      resetTrial();
    }
    ui.range.oninput=()=>setLength(ui.range.valueAsNumber);
    ui.lower.onclick=()=>setLength(length-1);
    ui.higher.onclick=()=>setLength(length+1);
    for(const mode of ui.modeButtons)mode.onclick=()=>{
      const fork=mode.dataset.sndMode==='fork';
      if(fork===usingFork)return;
      usingFork=fork;
      resetTrial();
    };
    for(const button of ui.levelButtons)button.onclick=()=>{
      level=Number(button.dataset.sndLevel);
      syncControls();
    };
    ui.play.onclick=play;
    ui.stop.onclick=()=>finish('Dừng khi chạm');
    ui.audio.onclick=()=>{
      audible=!audible;
      audioBlocked=false;
      if(audible)playVoice();
      else stopVoice();
      syncControls();
    };
  }

  function clean(){
    if(!mounted)return;
    cancelAnimationFrame(frame);
    stopVoice();
    if(audioContext){
      audioContext.close().catch(()=>{});
      audioContext=null;
    }
    mounted=false;
    delete lab.dataset.soundProduction;
    delete lab.dataset.labReportId;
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
    lab.dataset.soundProduction='';
    lab.dataset.labReportId=id;
    scene.setAttribute('viewBox','0 0 1020 620');
    scene.setAttribute('aria-label','Âm thoa hoặc thước thép và đồ thị li độ tương đối trong 10 mili giây');
    scene.onclick=scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=scene.onwheel=null;
    renderScene=window.makeSoundProductionScene(scene);
    mountControls();
    usingFork=true;
    length=8;
    level=1;
    saved=[];
    audible=true;
    audioBlocked=false;
    record.textContent='Ghi quan sát';
    $('hint').textContent='Chuyển động trên hình được làm chậm. Âm phát theo tần số hiển thị.';
    resetTrial();
    showRecords();
  };
  window.back=function(){clean();return previous.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return previous.capture.apply(this,arguments);
    if(record.disabled)return;
    saved.push({trial,result:playing?'Đang dao động':trial.result});
    showRecords();
    syncControls();
  };
  window.resetData=function(){
    if(cur?.id!==id)return previous.resetData.apply(this,arguments);
    saved=[];
    showRecords();
    syncControls();
  };
})();
