(() => {
  'use strict';

  const original = {field3, inside, sourceArt, magneticDrawing, bindMagnet, sourceControls, capture};
  const pairIndex = names.length;
  const centerX = 320;
  const centerY = 210;
  const barHalfWidth = 55;
  const poleOffset = 45;
  const flips = ['leftFlipped', 'rightFlipped'];
  names.push('Hai nam châm thẳng');

  const selected = () => cur?.id === 'magnet' && source === pairIndex;
  const barOffset = () => barHalfWidth + vals.pairGap / 2;
  const facing = () => [vals.leftFlipped ? 'N' : 'S', vals.rightFlipped ? 'S' : 'N'];

  window.field3 = function (x, y, z) {
    if (!selected()) return original.field3(x, y, z);

    const offset = barOffset();
    const dy = y - centerY;
    const transverseSquared = dy * dy + z * z + 36;
    let horizontal = 0;
    let weightSum = 0;
    for (let i = 0; i < flips.length; i++) {
      const barCenter = centerX + (i === 0 ? -offset : offset);
      const polarity = vals[flips[i]] ? -1 : 1;
      const north = x - (barCenter - polarity * poleOffset);
      const south = x - (barCenter + polarity * poleOffset);
      const northWeight = vals.strength / (north * north + transverseSquared) ** 1.5;
      const southWeight = vals.strength / (south * south + transverseSquared) ** 1.5;
      horizontal += northWeight * north - southWeight * south;
      weightSum += northWeight - southWeight;
    }
    return [horizontal, weightSum * dy, weightSum * z];
  };

  window.inside = function (x, y) {
    if (!selected()) return original.inside(x, y);
    return Math.abs(y - centerY) < 19 &&
      Math.abs(Math.abs(x - centerX) - barOffset()) < barHalfWidth;
  };

  window.sourceArt = function () {
    if (!selected()) return original.sourceArt();

    return flips.map((key, i) => {
      const x = centerX + (i === 0 ? -barOffset() : barOffset());
      const poles = vals[key] ? ['S', 'N'] : ['N', 'S'];
      const halves = poles.map((pole, j) => {
        const fill = pole === 'N' ? 'red' : 'blue';
        return `<rect x="${x + (j - 1) * barHalfWidth}" y="194" width="${barHalfWidth}"
          height="32" rx="4" fill="url(#${fill})"/>${text(x + (j - .5) * barHalfWidth, 216, pole, 19, 'white')}`;
      }).join('');
      return `<g aria-label="Thanh ${i === 0 ? 'A' : 'B'}">${halves}
        <text x="${x}" y="246" text-anchor="middle" font-size="12" fill="#d3e5ee"
          stroke="#05080b" stroke-width="3" paint-order="stroke">Thanh ${i === 0 ? 'A' : 'B'}</text></g>`;
    }).join('');
  };

  window.magneticDrawing = function () {
    if (!selected()) return original.magneticDrawing();

    const [left, right] = facing();
    const throughGap = left !== right;
    const countAroundPoles = vals.lines - Number(throughGap);
    const seeds = [];
    for (let i = 0; i < flips.length; i++) {
      const outward = vals[flips[i]] ? 1 : -1;
      const x = centerX + (i === 0 ? -barOffset() : barOffset()) + outward * poleOffset;
      const count = i === 0 ? Math.ceil(countAroundPoles / 2) : Math.floor(countAroundPoles / 2);
      const pairs = Math.ceil(count / 2);
      for (let k = 0; k < count; k++) {
        const spread = 1.6 - 1.05 * Math.floor(k / 2) / Math.max(1, pairs - 1);
        const angle = (k % 2 === 0 ? -1 : 1) * spread;
        seeds.push([x + outward * 36 * Math.cos(angle), centerY + 36 * Math.sin(angle)]);
      }
    }
    if (throughGap) seeds.push([centerX, centerY]);
    return original.magneticDrawing(seeds);
  };

  window.bindMagnet = function () {
    if (!selected()) return original.bindMagnet();
    if (inside(...compassPos)) compassPos = [490, 302];

    original.bindMagnet({
      dragAnywhere: true,
      onReadout(fieldMt) {
        const [left, right] = facing();
        const same = left === right;
        const nullField = fieldMt < .005;
        $('magneedle').setAttribute('visibility', nullField ? 'hidden' : 'visible');
        $('readout').insertAdjacentHTML('beforeend', `<br><strong>Hai cực đối diện ${left} – ${right}</strong><br>` +
          (same ? 'Cùng tên. Đường sức uốn ra ngoài khe.' : 'Khác tên. Đường sức đi qua khe từ N đến S.') +
          (nullField ? '<br>B gần bằng 0. La bàn không có hướng xác định.' : ''));
      }
    });
    $('hint').textContent = 'Kéo la bàn hoặc chạm vào mặt cắt để đổi vị trí. Đảo cực từng thanh và so sánh đường sức trong khe.';
  };

  window.sourceControls = function () {
    if (!selected()) return original.sourceControls();

    spatial = false;
    vals.pairGap ??= 78;
    const pairControls = `<h4>Hướng các cực</h4><div style="display:flex;flex-wrap:wrap;gap:6px"
      role="group" aria-label="Đổi cực từng thanh">
      <button type="button" data-flip="leftFlipped">Đảo cực thanh A</button>
      <button type="button" data-flip="rightFlipped">Đảo cực thanh B</button></div>
      <label>Khoảng cách tương đối <b id="dual-gap-value">${vals.pairGap}</b>
        <input id="dual-gap" type="range" min="36" max="130" step="2" value="${vals.pairGap}"
          aria-label="Khoảng cách giữa hai thanh"></label>
      <label>Cường độ tương đối <b id="dual-strength-value">${vals.strength}</b>
        <input id="dual-strength" type="range" min="1" max="5" value="${vals.strength}"
          aria-label="Cường độ tương đối"></label>`;
    original.sourceControls(pairControls);
    $('theory').textContent = 'Từ trường tổng hợp tuân theo nguyên lý chồng chất. Bên ngoài thanh, đường sức đi từ cực N tới cực S. Với hai thanh giống nhau, khi hai cực cùng tên đối diện, từ trường triệt tiêu tại trung điểm.';

    for (const button of $('sliders').querySelectorAll('[data-flip]')) {
      const key = button.dataset.flip;
      button.setAttribute('aria-pressed', Boolean(vals[key]));
      button.onclick = () => {
        vals[key] = !vals[key];
        button.setAttribute('aria-pressed', vals[key]);
        draw();
      };
    }
    $('dual-gap').oninput = event => {
      vals.pairGap = Number(event.target.value);
      $('dual-gap-value').textContent = vals.pairGap;
      draw();
    };
    $('dual-strength').oninput = event => {
      vals.strength = Number(event.target.value);
      $('dual-strength-value').textContent = vals.strength;
      draw();
    };
  };

  window.capture = function () {
    if (!selected()) return original.capture();
    const reading = $('readout').innerText.split('\n').map(line => line.trim()).filter(Boolean);
    history.push(`Hai nam châm thẳng · Khoảng cách tương đối ${vals.pairGap} · Cường độ tương đối ${vals.strength} · ${reading.join(' · ')}`);
    showHistory();
  };

  const style = document.createElement('style');
  style.textContent = `
    #lab:has(#dual-gap) #sliders button { min-width:44px; min-height:44px; }
    #lab #sliders [data-flip][aria-pressed=true] { background:#075e55; }
  `;
  document.head.append(style);
})();
