(() => {
  'use strict';

  const bottom=533, cm=12.6, start=199, end=630;
  const scaleTop=145, scaleLength=105, scaleMax=1.2;
  const gradient=(id,stops,attributes='')=>
    `<linearGradient id="wd-${id}" ${attributes}>${stops.map(([offset,color,opacity=1])=>
      `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
  const text=(x,y,label,size=17,color='#284f64',anchor='middle')=>
    `<text x="${x}" y="${y}" fill="${color}" font-family="system-ui,sans-serif" font-weight="700" font-size="${size}" text-anchor="${anchor}">${label}</text>`;
  const arrow=(color)=>`<marker id="wd-arrow-${color}" viewBox="0 0 10 10" refX="8.8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
    <path d="M0 0L10 5 0 10Z" fill="${color}"/></marker>`;
  const pointer=(x,cy,direction,color)=>`<path d="M${x} ${cy}h${direction*89}" fill="none" stroke="${color}" stroke-width="3.5"
    stroke-linecap="round" marker-end="url(#wd-arrow-${color})"/>`;
  const pulley=(x,y,id)=>`<g transform="translate(${x} ${y})">
    <path d="M-19 19L-10 -2H10L19 19Z" fill="#263f55" stroke="#162d42" stroke-width="2"/>
    <circle r="20" fill="url(#wd-steel)" stroke="#546d82" stroke-width="2"/>
    <circle r="15.5" fill="#344e63" stroke="#8ea6b6" stroke-width="1.5"/>
    <g id="wd-${id}"><path d="M-13 0H13M0 -13V13" stroke="#bfd1dc" stroke-width="2.1" stroke-linecap="round"/>
    <circle r="5.4" fill="#e1ebef" stroke="#293f54" stroke-width="2"/></g></g>`;

  window.makeWaterDragScene=scene=>{
    const ticks=Array.from({length:13},(_,i)=>{
      const y=bottom-i*cm;
      return `<path d="M130 ${y}h${i%3===0?17:10}" stroke="#526e82" opacity=".77"/>`+
        (i%3===0?text(124,y+4,i,13,'#365968','end'):'');
    }).join('');
    const meterTicks=Array.from({length:13},(_,i)=>{
      const y=scaleTop+i/12*scaleLength;
      const major=i%4===0;
      return `<path d="M752 ${y}h${major?9:4.5}" stroke="#2c5477" stroke-width="${major?1.5:1}"/>`+
        (major?text(766,y+4,(i/10).toFixed(1).replace('.',','),12,'#2a4c6e','start'):'');
    }).join('');
    scene.innerHTML=`
      <defs>
        ${gradient('bg',[[0,'#f8fcfd'],[.74,'#e6f0f5'],[1,'#cbdfea']],'x2="0" y2="1"')}
        ${gradient('steel',[[0,'#647c90'],[.25,'#c5d7e2'],[.5,'#839caf'],[.8,'#e9f2f6'],[1,'#6a879e']])}
        ${gradient('rail',[[0,'#d9e8ef'],[.4,'#a5bbc9'],[.53,'#edf5f8'],[.55,'#9db6c6'],[1,'#627f95']],'x2="0" y2="1"')}
        ${gradient('stand',[[0,'#2a445e'],[.25,'#41667d'],[.64,'#547e96'],[1,'#223d57']])}
        ${gradient('rear-glass',[[0,'#7bb2c8',.22],[.22,'#eaf9ff',.46],[.7,'#d6eef5',.55],[1,'#86b1c3',.41]],'x2="0" y2="1"')}
        ${gradient('glass',[[0,'#bde8f6',.34],[.2,'#fff',.11],[.61,'#bde5f0',.11],[1,'#8aafc4',.29]])}
        ${gradient('water-fill',[[0,'#83edeb',.67],[.42,'#24b5c0',.54],[1,'#148da7',.63]],'x2="0" y2="1"')}
        ${gradient('plate-fill',[[0,'#dcb163'],[.2,'#ffe1a2'],[.74,'#e9a545'],[1,'#ab6026']])}
        ${gradient('body',[[0,'#123d65'],[.24,'#1f5a94'],[.58,'#418bd0'],[1,'#1c4773']])}
        ${gradient('motor',[[0,'#a37b32'],[.48,'#f0d698'],[1,'#c7a25a']])}
        <radialGradient id="wd-shadow"><stop stop-color="#2e5773" stop-opacity=".31"/><stop offset="1" stop-color="#2e5773" stop-opacity="0"/></radialGradient>
        <pattern id="wd-grid" width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M26 0H0V26" fill="none" stroke="#a6bdcd" stroke-opacity=".3"/>
        </pattern>
        ${arrow('seagreen')}${arrow('darkorange')}
        <clipPath id="wd-inside"><path d="M111 338L143 310H768V504L736 536H111Z"/></clipPath>
      </defs>
      <rect width="940" height="610" fill="url(#wd-bg)"/>
      <rect width="940" height="610" fill="url(#wd-grid)"/>
      <path d="M0 552H940V610H0Z" fill="#a7c1d0" opacity=".38"/>
      <ellipse cx="472" cy="550" rx="398" ry="37" fill="url(#wd-shadow)"/>
      <g>
        <path d="M141 320H759L774 308H153Z" fill="#bccddd"/>
        <path d="M141 320H759V510H141Z" fill="url(#wd-rear-glass)" stroke="#759eae" stroke-width="1.6"/>
        <path d="M98 343L141 309H767L736 343Z" fill="#e9f8fb" fill-opacity=".44" stroke="#7298ad" stroke-width="2"/>
        <path d="M104 527H736L767 502H143Z" fill="#9cb3bf" fill-opacity=".62"/>
        <g clip-path="url(#wd-inside)">
          <g id="wd-water">
            <path id="wd-water-volume" fill="url(#wd-water-fill)"/>
            <path id="wd-water-top" fill="#b5ffff" fill-opacity=".73" stroke="#369da9" stroke-width="2"/>
          </g>
          <g id="wd-plate">
            <path d="M-11 319H11V359H-11Z" fill="url(#wd-steel)" stroke="#334b5d" stroke-width="1.5"/>
            <path d="M-22 359L22 338V505L-22 527Z" fill="url(#wd-plate-fill)" stroke="#a2602c" stroke-width="2.4"/>
            <path d="M22 338L29 342V508L22 505Z" fill="#a36634" stroke="#a36634" stroke-width="1.5"/>
            <path d="M-17 365L17 348M-17 516L17 499" fill="none" stroke="#fff1b5" opacity=".9" stroke-width="2.1"/>
            <path d="M-16 383L-16 502" fill="none" stroke="#ffebb1" opacity=".72" stroke-width="2.8"/>
            <circle cx="0" cy="364" r="4.2" fill="#876343" stroke="#ffdfaa"/>
          </g>
          <path id="wd-submerged-tint" fill="#27b8c2" fill-opacity=".18"/>
          <g id="wd-waves" opacity="0">
            <path d="M-72 0q14 -5 28 0t28 0m-78 7q14 -4 28 0t29 0M20 -8q12 -9 24 0t26 0m-53 7q12 -7 24 0t25 0"
              fill="none" stroke="#f0ffff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>
            <path d="M-66 5q14 -5 28 0t28 0M19 -14q13 -9 26 0t28 0" fill="none" stroke="#238b9c" stroke-width="1.6" opacity=".74"/>
          </g>
        </g>
        <path d="M98 343H736V523Q736 535 724 538H109Q98 537 98 524Z" fill="url(#wd-glass)" stroke="#739bad" stroke-width="2.3"/>
        <path d="M736 343L767 309V503L736 532Z" fill="url(#wd-glass)" stroke="#739bad" stroke-width="2"/>
        <path d="M108 354V522Q108 527 115 529H724M108 350H732" fill="none" stroke="#f4ffff" opacity=".8" stroke-width="3"/>
        <path d="M736 346L761 321M745 518L761 501" fill="none" stroke="#effdff" opacity=".61" stroke-width="2"/>
        ${ticks}
        ${text(111,372,'cm',12,'#47697a','start')}
      </g>
      <path d="M95 316H776L791 303H110Z" fill="#d3e4ec" stroke="#7f9bad" stroke-width="1.8"/>
      <rect x="95" y="315" width="682" height="20" rx="4" fill="url(#wd-rail)" stroke="#597b90" stroke-width="1.7"/>
      <path d="M110 321H765" fill="none" stroke="#f4fafd" stroke-width="2.6"/>
      <path d="M782 64H799V314H782Z" fill="url(#wd-stand)" stroke="#3c5d72" stroke-width="1.8"/>
      <path d="M783 75V302M793 75V301" fill="none" stroke="#d3e4f0" opacity=".63" stroke-width="2.1"/>
      <path d="M724 315L747 303H822L807 315Z" fill="#8eabbc"/>
      <rect x="721" y="315" width="95" height="22" rx="4" fill="url(#wd-stand)" stroke="#334e62" stroke-width="2"/>
      <path d="M759 48H789V93H759Z" fill="url(#wd-stand)" stroke="#5f7a8f" stroke-width="1.6"/>
      ${pulley(754,66,'pulley-top')}
      ${pulley(721,282,'pulley-low')}
      <rect x="779" y="275" width="56" height="42" rx="6" fill="url(#wd-motor)" stroke="#715f36" stroke-width="1.8"/>
      <path d="M780 274L789 267H831L835 274Z" fill="#f5d99b" stroke="#9a783a" stroke-width="1.2"/>
      <circle cx="804" cy="294" r="12.4" fill="#354755" stroke="#2a3944" stroke-width="2"/>
      <g id="wd-drive" stroke="#a5bac3" stroke-width="2.4"><path d="M795 294H813M804 285V303"/></g>
      <circle cx="823" cy="285" r="2.7" fill="#75e2b2" stroke="#354755"/>
      <path id="wd-cable" fill="none" stroke="#986034" stroke-width="3.1" stroke-linecap="round"/>
      <path id="wd-cable-light" fill="none" stroke="#f9dbac" stroke-width="1" stroke-linecap="round"/>
      <g id="wd-cart">
        <path d="M-37 288L-29 281H29L38 288Z" fill="#5c7789" stroke="#324c60" stroke-width="1.5"/>
        <rect x="-37" y="288" width="74" height="22" rx="5" fill="#293e51" stroke="#122c44" stroke-width="2"/>
        <path d="M-29 292H29" stroke="#819aad" stroke-width="2" stroke-opacity=".8"/>
        <circle cx="-23" cy="308" r="6.8" fill="#13283c" stroke="#9cb2be" stroke-width="2"/>
        <circle cx="23" cy="308" r="6.8" fill="#13283c" stroke="#9cb2be" stroke-width="2"/>
      </g>
      <g>
        <rect x="714" y="127" width="78" height="133" rx="10" fill="url(#wd-body)" stroke="#204a72" stroke-width="1.9"/>
        <rect x="731" y="136" width="54" height="118" rx="5" fill="#e7f5ff" stroke="#729bbc" stroke-width="1.3"/>
        <rect x="736" y="142" width="12" height="111" rx="5" fill="#c0daec" stroke="#8daac1"/>
        ${meterTicks}
        <path id="wd-spring" fill="none" stroke="#285982" stroke-width="1.65" stroke-linecap="round"/>
        <g id="wd-needle"><path d="M740 0H758l-8 -5H740Z" fill="#dc503d" stroke="#b13f30" stroke-width=".8"/></g>
        ${text(803,148,'N',15,'#315272')}
        <path d="M674 151H708L719 164" fill="none" stroke="#597d90" stroke-width="1.6"/>
        ${text(666,157,'Lực kế',18,'#31576c','end')}
      </g>
      <path d="M859 243H835L811 272" fill="none" stroke="#597d90" stroke-width="1.6"/>
      ${text(854,221,'Bộ ổn định',16,'#31576c')}
      ${text(854,238,'chuyển động',16,'#31576c')}
      <g id="wd-forces">
        ${pointer(0,0,1,'seagreen')}
        ${text(43,-10,'Lực kéo',17,'#226a54')}
        <g id="wd-fluid-force">
          ${pointer(-13,0,-1,'darkorange')}
          ${text(-59,-10,'Lực cản nước',17,'#964d16')}
        </g>
      </g>
      <g>
        <rect x="87" y="60" width="278" height="139" rx="17" fill="#acc4d1" fill-opacity=".43"/>
        <rect x="81" y="53" width="278" height="140" rx="17" fill="url(#wd-stand)" stroke="#2e5871" stroke-width="1.8"/>
        <rect x="97" y="89" width="246" height="65" rx="10" fill="#102c3a" stroke="#658fa3" stroke-width="1.6"/>
        ${text(220,78,'SỐ CHỈ LỰC KẾ',17,'#eef9ff')}
        <text id="wd-reading" x="220" y="132" text-anchor="middle" fill="#b2ffde" font-family="ui-monospace,monospace" font-weight="700" font-size="37"></text>
        <text id="wd-stage-phase" x="220" y="177" text-anchor="middle" fill="#effaff" font-family="system-ui,sans-serif" font-weight="650" font-size="15"></text>
      </g>
      <path d="M728 550L705 535" fill="none" stroke="#597d90" stroke-width="1.5"/>
      ${text(735,563,'Hộp trong suốt',16,'#31576c','start')}
      <text id="wd-stage-depth" x="109" y="562" fill="#31576c" font-family="system-ui,sans-serif" font-weight="700" font-size="18"></text>
      <text id="wd-plate-label" y="585" text-anchor="middle" fill="#865521" font-family="system-ui,sans-serif" font-weight="700" font-size="16">Tấm cản</text>
    `;

    const els=Object.fromEntries(['water','water-volume','water-top','submerged-tint','plate','cart','cable','cable-light',
      'waves','forces','fluid-force','pulley-top','pulley-low','drive','needle','spring','reading','stage-phase','stage-depth','plate-label']
      .map(key=>[key,scene.querySelector('#wd-'+key)]));
    const attr=(key,name,value)=>els[key].setAttribute(name,value);
    const write=(key,value)=>{ if(els[key].textContent!==value)els[key].textContent=value; };

    function render({depth,fraction,rate,force,display,status}) {
      const x=start+(end-start)*fraction;
      const y=bottom-depth*cm;
      const motion=rate>.02;
      const wet=depth>0;
      const needle=scaleTop+Math.min(1,Math.max(0,force/scaleMax))*scaleLength;
      const cable=`M${x+37} 299H722Q739 299 739 282V258M739 128V66Q739 49 754 49Q771 49 771 66V251Q771 279 791 291`;
      attr('water','visibility',wet?'visible':'hidden');
      attr('water-volume','d',`M111 ${y}H736L767 ${y-26}V504L736 ${bottom}H111Z`);
      attr('water-top','d',`M111 ${y}H736L767 ${y-26}H143Z`);
      attr('submerged-tint','d',wet?`M111 ${y}H736V${bottom}H111Z`:'');
      for(const key of ['plate','cart'])attr(key,'transform',`translate(${x} 0)`);
      for(const key of ['cable','cable-light'])attr(key,'d',cable);
      const spin=(x-start)*3.2;
      attr('pulley-top','transform',`rotate(${spin})`);
      attr('pulley-low','transform',`rotate(${-spin})`);
      attr('drive','transform',`rotate(${spin*1.7} 804 294)`);
      attr('waves','opacity',wet&&motion?rate:0);
      attr('waves','transform',`translate(${x} ${y-2}) scale(${.86+rate*.14} 1)`);
      attr('forces','visibility',motion?'visible':'hidden');
      attr('forces','transform',`translate(${x} 260)`);
      attr('fluid-force','visibility',wet?'visible':'hidden');
      attr('needle','transform',`translate(0 ${needle})`);
      const spring=Array.from({length:15},(_,i)=>{
        const sy=130+(needle-131)*i/14;
        return [742+(i===0||i===14?0:i%2===0?4:-4),sy].join(' ');
      }).join('L');
      attr('spring','d','M'+spring);
      attr('plate-label','x',x);
      write('reading',display);
      write('stage-phase',status);
      write('stage-depth',wet?'Mực nước '+depth+' cm':'Hộp rỗng · 0 cm');
    }

    return render;
  };
})();
