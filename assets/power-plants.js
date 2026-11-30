(() => {
  'use strict';

  const format = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
  const plants = {
    hydro:{
      name:'Thủy điện', en:'Hydroelectric power plant', code:'VL12-PT1',
      description:'Điều chỉnh cột nước và lưu lượng, quan sát nước qua ống áp lực làm quay tuabin.',
      theory:'Thế năng của nước chuyển thành cơ năng quay tuabin, rồi thành điện năng ở máy phát. Công suất nước P = ρgQH, với ρ = 1.000 kg/m³, g = 9,81 m/s² và hiệu suất tổng minh họa bằng 88%.',
      inputs:[
        {id:'head',label:'Cột nước H',unit:'m',min:5,max:120,step:5,value:45},
        {id:'flow',label:'Lưu lượng Q',unit:'m³/s',min:0,max:80,step:2,value:40}
      ],
      power({head,flow}) {
        const input = 1000 * 9.81 * head * flow / 1e6;
        return [input,input*.88];
      },
      steps:[
        ['Hồ chứa','Hồ ở cao hơn cửa xả. Chênh lệch cột nước tạo năng lượng cho dòng nước qua hệ thống.'],
        ['Ống áp lực','Ống dẫn nước từ hồ xuống tuabin. Lưu lượng Q cho biết thể tích nước qua ống trong mỗi giây.'],
        ['Tuabin','Nước truyền năng lượng làm tuabin quay. Nước tiếp tục đi ra kênh xả.'],
        ['Máy phát','Trục tuabin kéo máy phát. Máy phát biến cơ năng quay thành điện năng.'],
        ['Lưới điện','Điện do máy phát tạo ra đi qua thiết bị biến áp trước khi truyền lên lưới.']
      ]
    },
    coal:{
      name:'Nhiệt điện than', en:'Coal-fired power plant', code:'VL12-PT2',
      description:'Theo dõi than vào lò hơi, hơi nước làm quay tuabin, rồi ngưng tụ trở lại thành nước.',
      theory:'Năng lượng hóa học của than thành nhiệt trong lò hơi. Hơi nước truyền năng lượng cho tuabin kéo máy phát. Nhiệt trị than minh họa là 24 MJ/kg và hiệu suất từ nhiệt nhiên liệu đến điện năng là 36%.',
      inputs:[
        {id:'fuel',label:'Lưu lượng than',unit:'kg/s',min:0,max:30,step:1,value:20}
      ],
      power({fuel}) {
        const input = fuel * 24;
        return [input,input*.36];
      },
      steps:[
        ['Than','Băng tải đưa than từ kho đến hệ thống cấp nhiên liệu của lò.'],
        ['Lò hơi','Than cháy cấp nhiệt cho nước trong lò ống, tạo hơi nước. Khí thải đi theo đường riêng và cần được xử lý.'],
        ['Tuabin hơi','Hơi giãn nở qua các tầng cánh tuabin và làm trục quay.'],
        ['Máy phát','Máy phát nhận cơ năng từ trục tuabin để tạo dòng điện.'],
        ['Bình ngưng','Hơi sau tuabin nhả nhiệt, ngưng tụ thành nước rồi được bơm trở về lò.'],
        ['Lưới điện','Máy biến áp điều chỉnh mức điện áp trước khi điện được đưa lên lưới.']
      ]
    },
    nuclear:{
      name:'Điện hạt nhân', en:'Nuclear power plant', code:'VL12-PT3',
      description:'Khảo sát nguyên lý chuyển nhiệt phân hạch thành điện và phân biệt ba vòng nước của mô hình lò nước áp lực.',
      theory:'Trong mô hình nhà máy lò nước áp lực, năng lượng phân hạch cấp nhiệt cho vòng sơ cấp. Bộ sinh hơi trao đổi nhiệt qua vách ống với vòng thứ cấp. Tuabin và máy phát chuyển một phần nhiệt thành điện, với hiệu suất minh họa 33%.',
      inputs:[
        {id:'thermal',label:'Công suất nhiệt minh họa',unit:'MW',min:0,max:3000,step:100,value:2400}
      ],
      power({thermal}) {
        return [thermal,thermal*.33];
      },
      steps:[
        ['Lò phản ứng','Phân hạch giải phóng nhiệt. Nước ở vòng sơ cấp mang nhiệt tới bộ sinh hơi rồi quay về lò. Đường màu cam biểu diễn vòng này.'],
        ['Bộ sinh hơi','Nước sơ cấp truyền nhiệt qua vách ống cho nước thứ cấp. Hai dòng nước tách biệt. Đường màu vàng đưa hơi thứ cấp đến tuabin.'],
        ['Tuabin và máy phát','Hơi thứ cấp làm quay tuabin, kéo máy phát tạo điện.'],
        ['Bình ngưng','Hơi thứ cấp nhả nhiệt, trở lại dạng lỏng và được bơm về bộ sinh hơi. Nước làm mát nhận nhiệt qua một mạch riêng.'],
        ['Tháp giải nhiệt','Vòng nước làm mát thải nhiệt ra môi trường qua tháp. Làn trắng là hơi ẩm hoặc giọt nước ngưng từ vòng làm mát.'],
        ['Lưới điện','Điện đi từ máy phát qua thiết bị biến áp tới lưới.']
      ]
    },
    solar:{
      name:'Điện mặt trời', en:'Solar photovoltaic power plant', code:'VL12-PT4',
      description:'Thay đổi bức xạ và diện tích tấm pin, quan sát điện một chiều qua biến tần tới lưới.',
      theory:'Tế bào quang điện chuyển bức xạ thành điện một chiều. Công suất ánh sáng tới tấm pin là G nhân diện tích tấm. Mô hình dùng hiệu suất tấm pin 20% và hiệu suất biến tần 96%.',
      inputs:[
        {id:'irradiance',label:'Bức xạ tới tấm pin',unit:'W/m²',min:0,max:1100,step:50,value:800},
        {id:'area',label:'Diện tích tấm pin',unit:'m²',min:1000,max:40000,step:1000,value:20000}
      ],
      power({irradiance,area}) {
        const input = irradiance * area / 1e6;
        return [input,input*.20*.96];
      },
      steps:[
        ['Ánh sáng','Bức xạ càng mạnh thì mỗi mét vuông tấm pin nhận càng nhiều năng lượng trong một giây.'],
        ['Tấm quang điện','Các tế bào quang điện tạo dòng một chiều. Tăng diện tích tấm làm tăng công suất tại cùng mức bức xạ.'],
        ['Biến tần','Biến tần đổi điện một chiều của dàn pin thành điện xoay chiều.'],
        ['Lưới điện','Điện xoay chiều được đưa lên lưới qua thiết bị đóng cắt và biến áp.']
      ]
    },
    wind:{
      name:'Điện gió', en:'Wind power plant', code:'VL12-PT5',
      description:'Thay đổi tốc độ gió và số tuabin. Quan sát ngưỡng bắt đầu phát, giới hạn công suất và ngắt khi gió mạnh.',
      theory:'Công suất gió qua vùng quét cánh là ½ρAv³. Mô hình lấy ρ = 1,225 kg/m³, bán kính cánh 50 m, hệ số thu năng lượng 0,36 và hiệu suất máy phát 94%. Mỗi tuabin giới hạn ở 2,5 MW, phát từ 3 m/s và ngắt ở 25 m/s.',
      inputs:[
        {id:'speed',label:'Tốc độ gió',unit:'m/s',min:0,max:30,step:.5,value:9},
        {id:'count',label:'Số tuabin',choices:[1,3,5],value:3}
      ],
      power({speed,count}) {
        const input = .5 * 1.225 * Math.PI * 50**2 * speed**3 * count / 1e6;
        const output = speed < 3 || speed >= 25 ? 0 : Math.min(input*.36*.94,2.5*count);
        return [input,output];
      },
      steps:[
        ['Luồng gió','Khi tốc độ tăng, năng lượng gió qua cùng vùng quét tăng theo lập phương tốc độ.'],
        ['Cánh tuabin','Lực khí động làm cánh quay. Tuabin chỉ phát trong dải tốc độ gió quy định.'],
        ['Máy phát','Máy phát trong cụm đầu tuabin nhận cơ năng của rôto. Công suất bị giới hạn bởi định mức.'],
        ['Lưới điện','Cáp thu gom đưa điện từ các tuabin đến trạm biến áp để hòa lưới.']
      ]
    }
  };

  const topic = {
    topicVi:'Lớp 12 · Sản xuất điện và chuyển hóa năng lượng',
    topicEn:'Grade 12 · Power generation and energy conversion',
    experiments:Object.entries(plants).map(([key,model]) => ({
      id:'plant-'+key, ready:true, kind:'model', code:model.code,
      titleVi:'Nhà máy '+model.name.toLowerCase(), titleEn:model.en,
      descVi:model.description, descEn:model.en,
      thumbImage:'assets/power-plants/'+key+'.webp',
      report:{
        goal:'Quan sát cấu tạo nhà máy và khảo sát sự chuyển hóa năng lượng khi thay đổi điều kiện đầu vào.',
        apparatus:model.steps.map(([name]) => name).join(', ') + ' và đồng hồ công suất trong mô hình.',
        procedure:'Chọn từng bộ phận để theo dõi quá trình chuyển hóa. Chạy mô phỏng, đổi một điều kiện đầu vào và ghi công suất vào, công suất điện. So sánh các lần ghi.'
      }
    }))
  };
  const physics = SUBJECT_CATALOG.physics.topics;
  const supplementary = physics.findIndex(group => group.topicVi.includes('Nội dung bổ sung'));
  const insertion = supplementary < 0 ? physics.length : supplementary;
  physics.splice(insertion,0,topic);
  physics.slice(insertion).forEach((group,index) => {
    const number = insertion+index+1;
    group.topicVi = `Chủ đề ${number}: ${group.topicVi.replace(/^Chủ đề \d+:\s*/,'')}`;
    group.topicEn = `Topic ${number}: ${group.topicEn.replace(/^(Topic|Chủ đề) \d+:\s*/,'')}`;
  });

  const lab = document.createElement('dialog');
  lab.id = 'power-plant-lab';
  lab.setAttribute('aria-labelledby','plant-title');
  lab.innerHTML = `
    <header class="plant-header">
      <button type="button" data-action="close" autofocus>← Vật lý</button>
      <h2 id="plant-title"></h2>
      <div class="plant-actions">
        <button type="button" data-action="run" class="plant-primary">Vận hành</button>
        <button type="button" data-action="reset">Đặt lại</button>
      </div>
    </header>
    <nav class="plant-switcher" aria-label="Chọn nhà máy điện">
      ${Object.entries(plants).map(([key,{name}]) => `<button type="button" data-plant="${key}">${name}</button>`).join('')}
    </nav>
    <div class="plant-layout">
      <div class="plant-workbench">
        <canvas class="plant-stage" role="img">Mô hình quá trình phát điện.</canvas>
        <div class="plant-process" role="group" aria-label="Các bộ phận của nhà máy"></div>
        <div class="plant-explanation" aria-live="polite"><strong></strong> <p></p></div>
      </div>
      <aside class="plant-controls" aria-label="Điều kiện và kết quả mô phỏng">
        <section class="plant-panel">
          <h3>Điều kiện đầu vào</h3>
          <div class="plant-parameters"></div>
          <p class="plant-input-note" role="status"></p>
        </section>
        <section class="plant-panel">
          <h3>Số đo mô phỏng</h3>
          <dl class="plant-readings">
            <div><dt>Công suất vào</dt><dd data-read="input">—</dd></div>
            <div><dt>Công suất điện</dt><dd data-read="output">—</dd></div>
            <div><dt>Tỷ lệ chuyển đổi</dt><dd data-read="efficiency">—</dd></div>
          </dl>
          <div class="plant-actions">
            <button type="button" data-action="record" disabled>Ghi kết quả</button>
            <button type="button" data-action="report">Báo cáo A4</button>
          </div>
          <div class="plant-history" hidden>
            <table aria-label="Số liệu đã ghi của nhà máy">
              <thead><tr><th>Lần</th><th>Điều kiện</th><th>P vào<br>(MW)</th><th>P điện<br>(MW)</th><th>Tỷ lệ<br>(%)</th></tr></thead>
              <tbody id="plant-records"></tbody>
            </table>
            <p data-report-summary></p>
          </div>
        </section>
        <details class="plant-panel plant-theory">
          <summary>Cơ sở của mô hình</summary>
          <p data-report-theory></p>
        </details>
      </aside>
    </div>`;
  document.body.append(lab);

  const find = selector => lab.querySelector(selector);
  const action = name => find(`[data-action="${name}"]`);
  const canvas = find('canvas');
  const paint = window.makePowerPlantPainter(canvas);
  const rows = find('#plant-records');
  const parameters = find('.plant-parameters');
  const status = find('.plant-input-note');
  const reads = ['input','output','efficiency'].map(name => find(`[data-read="${name}"]`));
  const previous = new Map();
  let key, step, active = false, values, frame = 0, elapsed = 0, start, oldOverflow;

  function setStep(index) {
    step = index;
    const [name,explanation] = plants[key].steps[step];
    find('.plant-explanation strong').textContent = name + '.';
    find('.plant-explanation p').textContent = explanation;
    lab.querySelectorAll('[data-step-index]').forEach(button => {
      button.setAttribute('aria-pressed',+button.dataset.stepIndex === step);
    });
    draw();
  }

  function displayValue(value,unit) {
    return unit ? `${format.format(value)} ${unit}` : format.format(value);
  }

  function renderParameters() {
    parameters.innerHTML = plants[key].inputs.map(({id,label,unit,min,max,step,choices}) => choices ?
      `<strong>${label}</strong><div class="plant-actions" role="group" aria-label="${label}">
        ${choices.map(value => `<button type="button" data-choice="${id}" data-value="${value}">${value} tuabin</button>`).join('')}
      </div>` :
      `<div class="plant-range-title">
        <label for="plant-${id}">${label}</label><output for="plant-${id}"></output>
      </div>
      <div class="touch-stepper">
        <button type="button" aria-label="Giảm ${label.toLowerCase()}">−</button>
        <input id="plant-${id}" data-input="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${values[id]}">
        <button type="button" aria-label="Tăng ${label.toLowerCase()}">+</button>
      </div>`).join('');

    plants[key].inputs.forEach(({id,unit,choices,min,max}) => {
      if (choices) {
        const buttons = [...parameters.querySelectorAll(`[data-choice="${id}"]`)];
        const select = value => {
          values[id] = value;
          buttons.forEach(button => button.setAttribute('aria-pressed',+button.dataset.value === value));
          update();
        };
        buttons.forEach(button => button.onclick = () => select(+button.dataset.value));
        buttons.forEach(button => button.setAttribute('aria-pressed',+button.dataset.value === values[id]));
        return;
      }
      const input = parameters.querySelector('#plant-'+id);
      const readout = parameters.querySelector(`output[for="plant-${id}"]`);
      const minus = input.previousElementSibling, plus = input.nextElementSibling;
      const sync = () => {
        values[id] = +input.value;
        readout.value = displayValue(values[id],unit);
        input.setAttribute('aria-valuetext',readout.value);
        minus.disabled = values[id] === min;
        plus.disabled = values[id] === max;
      };
      sync();
      input.oninput = () => { sync(); update(); };
      minus.onclick = () => { input.stepDown(); sync(); update(); };
      plus.onclick = () => { input.stepUp(); sync(); update(); };
    });
  }

  function power() {
    const [input,output] = active ? plants[key].power(values) : [0,0];
    return {input,output,efficiency:input > 0 ? 100*output/input : null};
  }

  function draw() {
    if (key && lab.open) paint(key,{values,active,...power(),step,elapsed});
  }

  function update() {
    const {input,output,efficiency} = power();
    reads[0].textContent = displayValue(input,'MW');
    reads[1].textContent = displayValue(output,'MW');
    reads[2].textContent = efficiency === null ? '—' : displayValue(efficiency,'%');
    action('run').textContent = active ? 'Dừng' : 'Vận hành';
    action('record').disabled = !active;
    if (!active) status.textContent = 'Chọn điều kiện rồi nhấn Vận hành.';
    else if (key === 'wind' && values.speed >= 25) status.textContent = 'Gió từ 25 m/s. Tuabin ngắt để bảo vệ thiết bị.';
    else if (key === 'wind' && values.speed < 3) status.textContent = 'Gió dưới 3 m/s. Tuabin chưa phát điện.';
    else if (input === 0) status.textContent = 'Chưa có năng lượng cấp vào nhà máy.';
    else status.textContent = 'Nhà máy đang phát điện.';
    draw();
  }

  function renderLog() {
    const entries = previous.get(key) || [];
    rows.replaceChildren();
    entries.forEach(({settings,input,output,efficiency},index) => {
      const row = rows.insertRow();
      [index+1,settings,format.format(input),format.format(output),efficiency === null ? '—' : format.format(efficiency)]
        .forEach(value => row.insertCell().textContent = value);
    });
    const last = entries.at(-1);
    find('.plant-history').hidden = !last;
    find('[data-report-summary]').textContent = last ?
      `Lần ghi gần nhất có công suất vào ${displayValue(last.input,'MW')} và công suất điện ${displayValue(last.output,'MW')}.` : '';
  }

  function stop() {
    active = false;
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function animate(now) {
    start ??= now;
    elapsed = (now-start)/1000;
    draw();
    frame = requestAnimationFrame(animate);
  }
  action('run').onclick = () => {
    if (active) stop();
    else {
      active = true;
      start = undefined;
      elapsed = 0;
      frame = requestAnimationFrame(animate);
    }
    update();
  };

  function reset() {
    stop();
    elapsed = 0;
    values = Object.fromEntries(plants[key].inputs.map(({id,value}) => [id,value]));
    renderParameters();
    update();
  }

  action('record').onclick = () => {
    if (!active) return;
    if (!previous.has(key)) previous.set(key,[]);
    const settings = plants[key].inputs.map(({id,label,unit}) => `${label}: ${displayValue(values[id],unit)}`).join(' · ');
    previous.get(key).push({settings,...power()});
    renderLog();
    status.textContent = 'Đã ghi kết quả vào bảng và báo cáo.';
  };

  action('reset').onclick = reset;
  action('report').onclick = () => window.labReport(lab.id);
  action('close').onclick = () => lab.close();
  lab.querySelectorAll('[data-plant]').forEach(button => {
    button.onclick = () => window.openExperiment('plant-'+button.dataset.plant);
  });

  const observer = new ResizeObserver(draw);
  lab.addEventListener('close',() => {
    stop();
    observer.disconnect();
    document.body.style.overflow = oldOverflow;
  });

  window.openPowerPlant = id => {
    const next = id.slice('plant-'.length);
    if (!Object.hasOwn(plants,next) || (lab.open && key === next)) return;
    const model = plants[next];
    key = next;
    find('#plant-title').textContent = 'Nhà máy '+model.name.toLowerCase();
    canvas.setAttribute('aria-label',model.description);
    find('[data-report-theory]').textContent = model.theory;
    lab.querySelectorAll('[data-plant]').forEach(button => button.setAttribute('aria-pressed',button.dataset.plant === key));
    find('.plant-process').innerHTML = model.steps.map(([name],index) =>
      `<button type="button" data-step-index="${index}">${name}</button>`).join('');
    lab.querySelectorAll('[data-step-index]').forEach(button => button.onclick = () => setStep(+button.dataset.stepIndex));
    if (!lab.open) {
      oldOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      lab.showModal();
      observer.observe(canvas);
    }
    reset();
    setStep(0);
    renderLog();
  };
})();
