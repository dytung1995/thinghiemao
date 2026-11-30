(() => {
  'use strict';

  const id='radioactiveDecay';
  const lab=$('lab'), svg=$('drawing'), sliders=$('sliders'), readout=$('readout');
  const original={draw,back,capture};
  const label=svg.getAttribute('aria-label');
  const year=365.2425*86400;
  const isotopes={
    radon:{name:'Radon-222',parent:'²²²Rn',daughter:'²¹⁸Po',radiation:'α',half:3.8235,unit:'ngày',seconds:3.8235*86400},
    iodine:{name:'Iốt-131',parent:'¹³¹I',daughter:'¹³¹Xe',radiation:'β⁻',half:8.02,unit:'ngày',seconds:8.02*86400},
    carbon:{name:'Carbon-14',parent:'¹⁴C',daughter:'¹⁴N',radiation:'β⁻',half:5730,unit:'năm',seconds:5730*year}
  };
  const decimal=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});
  const exponent=new Intl.NumberFormat('vi-VN',{notation:'scientific',maximumFractionDigits:3});
  const n=value=>decimal.format(value);
  const maximumTime=12;
  let sample, displayedMode, running=false, frame=0, last=0, lastPaint=0;

  const style=document.createElement('style');
  style.textContent=`
    #lab[data-decay-lab] .surface{padding:6px;min-width:0}
    #lab[data-decay-lab] #drawing{display:block;width:100%;height:auto;max-height:77dvh;background:#0b1523}
    #lab[data-decay-lab] [hidden]{display:none!important}
    .decay-buttons{display:flex;flex-wrap:wrap;gap:6px;margin:5px 0 8px}
    .decay-buttons button,.decay-select{min-width:44px;min-height:44px;padding:6px 9px;border:1px solid #bed3e5;border-radius:10px;background:#edf5ff;color:#244867}
    .decay-buttons button[aria-pressed=true]{background:#156165;color:white;border-color:#156165}
    .decay-select{width:100%}
    .decay-data{margin:0;font-size:14px}.decay-data div{display:flex;justify-content:space-between;gap:6px;padding:5px 0;border-bottom:1px solid #dce7f1}
    .decay-data dd{margin:0;font-weight:700;text-align:right}
    @media(min-width:850px){#lab[data-decay-lab] .panel{grid-template-columns:minmax(0,1fr) minmax(270px,319px);gap:10px}}
  `;
  document.head.append(style);

  const txt=(x,y,value,size=16,fill='#cfdfed',align='middle')=>
    `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" fill="${fill}" text-anchor="${align}" font-weight="600">${value}</text>`;
  const rect=(x,y,width,height,color,extra='')=>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}" ${extra}/>`;
  const line=(x1,y1,x2,y2,stroke,width=1,attrs='')=>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" ${attrs}/>`;
  const path=(points,color,dash='')=>
    `<polyline points="${points.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2.5" stroke-dasharray="${dash}"/>`;
  const dating=()=>vals.mode==='carbon';
  const isotope=()=>isotopes[vals.isotope];

  function reset() {
    const lives=Array.from({length:vals.size},()=>-Math.log2(1-Math.random()));
    const sorted=lives.map((time,index)=>({time,index})).sort((a,b)=>a.time-b.time);
    sample={lives,sorted,time:0,index:0,bins:Array(maximumTime*4).fill(0)};
    displayedMode=null;
  }

  function definitions() {
    return `<defs>
      <linearGradient id="decay-bg" x2="0" y2="1"><stop stop-color="#0a1421"/><stop offset="1" stop-color="#11233a"/></linearGradient>
      <radialGradient id="decay-parent" cx=".32" cy=".27"><stop stop-color="#e7fcff"/><stop offset=".49" stop-color="#67cdf7"/><stop offset="1" stop-color="#225987"/></radialGradient>
      <radialGradient id="decay-daughter" cx=".33" cy=".28"><stop stop-color="#fff1c0"/><stop offset=".46" stop-color="#f7b65f"/><stop offset="1" stop-color="#9d542e"/></radialGradient>
      </defs>${rect(0,0,1120,690,'url(#decay-bg)')}`;
  }

  function vial() {
    const columns=Math.ceil(Math.sqrt(vals.size*.91));
    const rows=Math.ceil(vals.size/columns);
    const gap=Math.min(506/columns,510/rows);
    const startX=280-(columns-1)*gap/2, startY=348-(rows-1)*gap/2;
    const dots=sample.lives.map((_,i)=>
      `<circle data-nucleus="${i}" cx="${startX+(i%columns)*gap}" cy="${startY+Math.floor(i/columns)*gap}" r="${gap*.43}" fill="url(#decay-parent)"/>`).join('');
    return definitions()+txt(278,57,isotope().parent+' → '+isotope().daughter+' · '+isotope().radiation,28)+
      rect(19,83,521,539,'#0a1524','rx="10" stroke="#39536c"')+dots+
      txt(279,659,'Hạt nhân mẹ màu xanh · Hạt nhân con màu cam',17)+
      '<g id="decay-plot"></g>';
  }

  function advance(amount) {
    sample.time=Math.min(maximumTime,sample.time+amount);
    while(sample.index<sample.sorted.length && sample.sorted[sample.index].time<=sample.time){
      const event=sample.sorted[sample.index++];
      const bin=Math.min(sample.bins.length-1,Math.floor(event.time*4));
      sample.bins[bin]++;
      svg.querySelector(`[data-nucleus="${event.index}"]`).setAttribute('fill','url(#decay-daughter)');
    }
  }

  function curve({startX,endX,top,bottom,extent,scale,actual,activity}) {
    const X=t=>startX+(endX-startX)*t/extent;
    const Y=value=>bottom-(bottom-top)*value/scale;
    const intervals=extent>=8?2:1;
    const xGrid=Array.from({length:Math.floor(extent/intervals)+1},(_,i)=>{
      const time=i*intervals;
      return line(X(time),top,X(time),bottom,'#30465b')+txt(X(time),bottom+24,time+'T',13);
    }).join('');
    const yGrid=[0,.25,.5,.75,1].map(f=>line(startX,Y(scale*f),endX,Y(scale*f),'#30465b')+
      txt(startX-9,Y(scale*f)+5,n(scale*f),13,'#afc4d8','end')).join('');
    const ideal=Array.from({length:101},(_,i)=>{
      const time=extent*i/100;
      return [X(time),Y(scale*2**(-time))];
    });
    const bars=activity?sample.bins.slice(0,extent*4).map((number,i)=>{
      const time=i/4;
      return rect(X(time)+1,Y(number),X(time+.25)-X(time)-2,bottom-Y(number),'#be8b5a','opacity=".43"');
    }).join(''):'';
    const measured=actual?path(actual.map(([t,v])=>[X(t),Y(v)]),'#67d6fe'):'';
    return rect(startX,top,endX-startX,bottom-top,'#0a1525','stroke="#4a6680"')+xGrid+yGrid+
      bars+path(ideal,'#b6c7d6','6 5')+measured;
  }

  function samplePlot() {
    const points=[[0,vals.size]];
    // Keep exact step endpoints while bounding the work for large samples.
    for(let i=0;i<sample.index;i+=Math.max(1,Math.ceil(vals.size/420))){
      const time=sample.sorted[i].time;
      points.push([time,vals.size-i],[time,vals.size-i-1]);
    }
    points.push([sample.time,vals.size-sample.index]);
    return txt(835,57,'Số hạt nhân mẹ theo thời gian',24)+
      curve({startX:606,endX:1081,top:118,bottom:590,extent:Math.max(6,Math.ceil(sample.time)),
        scale:vals.size,actual:points,activity:true})+
      txt(777,648,'Mô phỏng',15,'#67d6fe')+txt(874,648,'Lý thuyết',15,'#bdcbd9')+
      txt(986,648,'Số phân rã mỗi T/4',15,'#e6b880');
  }

  function carbonArt() {
    const fraction=vals.activity/100, age=5730*Math.log2(1/fraction);
    const pointX=603+479*Math.log2(1/fraction)/8, pointY=544-387*fraction;
    const vial=(x,which,f)=>{
      const height=200*f;
      return rect(x,209,129,233,'#244057','rx="15" stroke="#b2ccd9" stroke-width="2"')+
        rect(x+12,421-height,105,height,'url(#decay-parent)','rx="7"')+
        rect(x+18,186,93,32,'#7395ad','rx="5"')+txt(x+65,473,which,16)+
        txt(x+65,505,n(100*f)+' %',26,'#9ce1ff');
    };
    return definitions()+txt(560,55,'Định tuổi bằng carbon-14',28)+
      txt(275,128,'Hoạt độ carbon-14 tương đối',20)+
      vial(102,'Mẫu sống (H₀)',1)+vial(312,'Mẫu cần định tuổi (H)',fraction)+
      txt(271,595,'Tuổi ước tính: '+n(Math.round(age))+' năm',24,'#ffd28b')+
      txt(836,121,'Tỉ phần hoạt độ H/H₀ (%)',20)+
      curve({startX:603,endX:1082,top:157,bottom:544,extent:8,scale:100})+
      line(pointX,pointY,pointX,544,'#ffca78',2,'stroke-dasharray="4 4"')+
      `<circle cx="${pointX}" cy="${pointY}" r="6" fill="#ffca78"/>`+
      txt(846,609,'1T = 5.730 năm',17,'#d6e9fa');
  }

  function render() {
    const selected=isotope();
    let rows;
    if(dating()){
      svg.innerHTML=carbonArt();
      rows=[['Tỉ phần hoạt độ H/H₀',n(vals.activity)+' %'],
        ['Chu kỳ bán rã carbon-14','5.730 năm'],['Tuổi ước tính',n(Math.round(5730*Math.log2(100/vals.activity)))+' năm']];
    }else{
      if(displayedMode!=='sample'){
        svg.innerHTML=vial();
        displayedMode='sample';
        for(let i=0;i<sample.index;i++)svg.querySelector(`[data-nucleus="${sample.sorted[i].index}"]`).setAttribute('fill','url(#decay-daughter)');
      }
      $('decay-plot').innerHTML=samplePlot();
      const left=vals.size-sample.index;
      rows=[['Đồng vị',selected.name],['Chu kỳ bán rã T',n(selected.half)+' '+selected.unit],
        ['Thời gian t',n(sample.time*selected.half)+' '+selected.unit],['t/T',n(sample.time)],
        ['Số hạt nhân mẹ',n(left)],['Số hạt nhân con',n(sample.index)],
        ['N/N₀ mô phỏng',n(left/vals.size)],['N/N₀ lý thuyết',n(2**(-sample.time))],
        ['Hoạt độ',exponent.format(Math.LN2*left/selected.seconds)+' Bq']];
    }
    readout.innerHTML='<dl class="decay-data">'+rows.map(([key,value])=>`<div><dt>${key}</dt> <dd>${value}</dd></div>`).join('')+'</dl>';
  }

  function update() {
    const date=dating();
    for(const [,key,,,,unit] of cur.controls)$('v_'+key).textContent=n(vals[key])+unit;
    $('s_speed').closest('label').hidden=date;
    $('s_activity').closest('label').hidden=!date;
    sliders.querySelector('[data-decay-controls]').hidden=date;
    sliders.querySelector('[data-date-presets]').hidden=!date;
    sliders.querySelector('[data-decay-run]').textContent=running?'Tạm dừng':'Chạy phân rã';
    for(const button of sliders.querySelectorAll('[data-decay-mode]'))button.setAttribute('aria-pressed',button.dataset.decayMode===vals.mode);
    for(const button of sliders.querySelectorAll('[data-decay-size]'))button.setAttribute('aria-pressed',Number(button.dataset.decaySize)===vals.size);
    render();
  }

  function stop() {
    cancelAnimationFrame(frame);
    running=false;last=0;lastPaint=0;
  }

  function tick(now) {
    if(last)advance(Math.min(.075,(now-last)/1000)*vals.speed);
    last=now;
    if(sample.time>=maximumTime){stop();update();return;}
    if(now-lastPaint>=65){render();lastPaint=now;}
    frame=requestAnimationFrame(tick);
  }

  function mount() {
    const section=document.createElement('div');
    section.innerHTML=`
      <div class="decay-buttons" role="group" aria-label="Chế độ">
        <button type="button" data-decay-mode="sample">Định luật phóng xạ</button><button type="button" data-decay-mode="carbon">Định tuổi carbon-14</button>
      </div>
      <div data-decay-controls>
        <label for="decay-isotope">Đồng vị</label><select id="decay-isotope" class="decay-select">
          ${Object.entries(isotopes).map(([key,selected])=>`<option value="${key}">${selected.name} · ${n(selected.half)} ${selected.unit}</option>`).join('')}
        </select>
        <div class="decay-buttons" role="group" aria-label="Số hạt nhân ban đầu">
          ${[100,400,1000,2500].map(size=>`<button type="button" data-decay-size="${size}">${n(size)} hạt</button>`).join('')}
        </div>
        <div class="decay-buttons">
          <button type="button" data-decay-run>Chạy phân rã</button><button type="button" data-decay-step>+1 chu kỳ</button><button type="button" data-decay-reset>Đặt lại</button>
        </div>
      </div>
      <div class="decay-buttons" data-date-presets role="group" aria-label="Tỉ phần hoạt độ còn lại">
        ${[100,50,25,12.5].map(f=>`<button type="button" data-date-fraction="${f}">${n(f)} %</button>`).join('')}
      </div>`;
    sliders.prepend(section);
    section.querySelector('select').onchange=event=>{stop();vals.isotope=event.target.value;reset();update();};
    section.onclick=event=>{
      const button=event.target.closest('button');
      if(!button)return;
      const {decayMode,decaySize,dateFraction}=button.dataset;
      if(decayMode){
        stop();vals.mode=decayMode;displayedMode=null;
      }else if(decaySize){
        stop();vals.size=Number(decaySize);reset();
      }else if(dateFraction){
        vals.activity=Number(dateFraction);$('s_activity').value=vals.activity;
      }else if(button.hasAttribute('data-decay-reset')){
        stop();reset();
      }else if(button.hasAttribute('data-decay-step')){
        stop();advance(1);
      }else if(button.hasAttribute('data-decay-run')){
        if(running)stop();
        else{
          if(sample.time>=maximumTime)reset();
          running=true;frame=requestAnimationFrame(tick);
        }
      }else return;
      update();
    };
    for(const [name,key] of cur.controls)$('s_'+key).setAttribute('aria-label',name);
  }

  function clean() {
    if(!lab.hasAttribute('data-decay-lab'))return;
    stop();
    lab.removeAttribute('data-decay-lab');
    delete lab.dataset.labReportId;
    svg.setAttribute('viewBox','0 0 640 420');
    if(label===null)svg.removeAttribute('aria-label');else svg.setAttribute('aria-label',label);
  }

  window.draw=function(){
    if(cur?.id!==id){clean();return original.draw.apply(this,arguments);}
    if(!lab.hasAttribute('data-decay-lab')){
      lab.dataset.decayLab='';
      lab.dataset.labReportId=id;
      svg.setAttribute('viewBox','0 0 1120 690');
      svg.setAttribute('aria-label','Mẫu phân rã và đồ thị bán rã hoặc định tuổi mẫu carbon-14');
      svg.onclick=svg.onpointerdown=svg.onpointermove=svg.onpointerup=svg.onpointercancel=svg.onwheel=null;
      Object.assign(vals,{mode:'sample',isotope:'radon',size:1000});
      reset();mount();
      $('hint').textContent='Mỗi lần đặt lại tạo một mẫu ngẫu nhiên. Tuổi carbon-14 tính từ tỉ phần hoạt độ trong mô hình, chưa hiệu chỉnh theo đường chuẩn khảo cổ.';
    }
    update();
  };
  window.back=function(){clean();return original.back.apply(this,arguments);};
  window.capture=function(){
    if(cur?.id!==id)return original.capture.apply(this,arguments);
    if(!dating()&&!sample.time)return;
    const settings=dating()?'Định tuổi carbon-14':'N₀ = '+n(vals.size);
    history.push(settings+' · '+[...readout.querySelectorAll('dl div')].map(row=>row.textContent.trim()).join(' · '));
    showHistory();
  };
})();
