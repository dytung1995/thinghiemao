(() => {
  'use strict';

  const gradient=(id,stops,attrs='')=>`<linearGradient id="phg-${id}" ${attrs}>${stops.map(([at,color,opacity=1])=>
    `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
  const label=(x,y,text,size,color='#3b555a',anchor='middle')=>
    `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-family="system-ui,sans-serif"
      font-size="${size}" font-weight="720">${text}</text>`;
  const neat=value=>Number(value.toFixed(2));
  const boxInfo={
    a:{x:276,name:'Hộp A',window:'Cửa sổ bên hông',tag:'#f8ecce',contrast:'#785532'},
    b:{x:804,name:'Hộp B',window:'Cửa sổ trên nóc',tag:'#dff2e6',contrast:'#235b51'}
  };

  function leaf(x,y,angle,size,shade) {
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
      <path d="M0 0C-21 -4-43 -27-60 -58Q-31 -63-15 -56Q11 -47 16 -25Q18 -13 0 0Z"
        fill="#294e31" opacity=".2" transform="translate(2 3)"/>
      <path d="M0 0C-21 -4-43 -27-60 -58Q-31 -63-15 -56Q11 -47 16 -25Q18 -13 0 0Z"
        fill="url(#phg-leaf-${shade})" stroke="#527f3f" stroke-width="1.2"/>
      <path d="M-1 -1Q-16 -29-58 -57" fill="none" stroke="#d3e596" opacity=".92" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M-9 -13Q-11 -29-6 -42M-21 -26Q-33 -27-40 -35M-29 -34Q-31 -46-24 -51M-42 -43L-52 -47"
        fill="none" stroke="#d8eda7" opacity=".65" stroke-width="1.17" stroke-linecap="round"/>
      <path d="M-52 -55Q-33 -56-20 -48" fill="none" stroke="#f1f5b1" opacity=".32" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  }

  function foliage(key) {
    return `
      <path id="phg-stem-shadow-${key}" fill="none" stroke="#436633" stroke-width="10" stroke-linecap="round"/>
      <path id="phg-stem-${key}" fill="none" stroke="url(#phg-stem)" stroke-width="6.1" stroke-linecap="round"/>
      <path id="phg-stem-gloss-${key}" fill="none" stroke="#dae8a4" stroke-width="1.9" opacity=".55" stroke-linecap="round"/>
      ${[0,1,2].map(i=>`<g id="phg-sprig-${key}-${i}">
        <path d="M0 0Q-11 -7-23 -18M1 -3Q12 -12 23 -21" fill="none" stroke="#71964d" stroke-width="3.1" stroke-linecap="round"/>
        ${leaf(-20,-16,i===1?-36:-15,[.79,.66,.56][i],i%3)}
        ${leaf(20,-19,104,i===1 ? .80 : .66,(i+1)%3)}
        ${leaf(0,-7,36,i===0 ? .53 : .59,(i+2)%3)}
      </g>`).join('')}
      <g id="phg-tip-leaves-${key}">
        ${leaf(1,1,40,.58,2)}
        ${leaf(1,3,106,.54,1)}
      </g>`;
  }

  function aperture(key){
    if(key==='a'){
      return `
        <ellipse cx="-152" cy="253" rx="16" ry="40" transform="rotate(-5 -152 253)" fill="#6e5238" opacity=".69"/>
        <ellipse cx="-154" cy="252" rx="12.5" ry="34" transform="rotate(-5 -154 252)" fill="#ffedab" stroke="#b88749" stroke-width="2.5"/>
        <ellipse cx="-155" cy="252" rx="8.5" ry="29" transform="rotate(-5 -155 252)" fill="#fff6cd"/>
        <g id="phg-beam-a" opacity="0">
          <path d="M-151 220L157 204V377L-150 285Z" fill="url(#phg-side-light)"/>
          <path d="M-148 239L120 257M-148 252L97 287M-148 269L85 313" fill="none"
            stroke="#fff1b3" stroke-opacity=".43" stroke-width="1.6" stroke-linecap="round"/>
        </g>`;
    }
    return `
      <ellipse cx="0" cy="127" rx="51" ry="15" fill="#6e5239" opacity=".73"/>
      <ellipse cx="0" cy="124.5" rx="45" ry="11.2" fill="#fff0b9" stroke="#b2884b" stroke-width="2.2"/>
      <ellipse cx="0" cy="124.5" rx="39" ry="8" fill="#fff8d4"/>
      <g id="phg-beam-b" opacity="0">
        <path d="M-39 133H39L111 494H-111Z" fill="url(#phg-top-light)"/>
        <path d="M-23 135L-52 386M0 135V422M23 135L52 386" fill="none"
          stroke="#fff4c9" stroke-opacity=".41" stroke-width="1.6"/>
      </g>`;
  }

  function box(key) {
    const info=boxInfo[key];
    return `<g transform="translate(${info.x} 0)">
      <ellipse cy="587" rx="224" ry="40" fill="url(#phg-contact)"/>
      <path d="M-177 100H178L190 89H-162Z" fill="#d9bb87" stroke="#96805e" stroke-width="1.55"/>
      <path d="M178 100L190 89V583L178 591Z" fill="url(#phg-edge-dark)" stroke="#917451" stroke-width="1.5"/>
      <path d="M-176 101H178V590H-176Z" fill="url(#phg-card-face)" stroke="#987a51" stroke-width="1.8"/>
      <path d="M-157 119H162V570H-157Z" fill="url(#phg-rear)" stroke="#8e7957" stroke-width="2"/>
      <path d="M-157 119L-128 151H134L162 119Z" fill="url(#phg-roof)" stroke="#ab9168" stroke-width="1.15"/>
      <path d="M-157 119L-128 151V533L-157 570Z" fill="url(#phg-left)" stroke="#a18b66" stroke-width="1.3"/>
      <path d="M162 119L134 151V533L162 570Z" fill="url(#phg-right)" stroke="#b29a74" stroke-width="1.3"/>
      <path d="M-157 570L-128 533H134L162 570Z" fill="url(#phg-floor)" stroke="#b39769" stroke-width="1.6"/>
      <rect x="-128" y="151" width="262" height="382" fill="url(#phg-fibre)" opacity=".56"/>
      <path d="M-128 151H134V533H-128ZM-157 119H162V570H-157Z" fill="none" stroke="#7d664b" stroke-opacity=".44" stroke-width="1.4"/>
      <path d="M-170 108H172M-168 582H172M-168 108V581M171 108V581" fill="none"
        stroke="#f4e2b3" stroke-opacity=".69" stroke-width="2.9"/>
      <g clip-path="url(#phg-interior)">
        ${aperture(key)}
        <ellipse cx="2" cy="545" rx="84" ry="14" fill="url(#phg-contact)"/>
        <g>
          <path d="M-47 491L-33 549Q-26 559 0 560Q26 559 33 549L47 491Z"
            fill="url(#phg-pot)" stroke="#8d5749" stroke-width="1.8"/>
          <ellipse cy="490" rx="47" ry="13.4" fill="#c67c62" stroke="#925b4c" stroke-width="1.7"/>
          <ellipse cy="489" rx="41.5" ry="9.3" fill="#69513a" stroke="#825841" stroke-width="1.3"/>
          <path d="M-33 488l5 -2m6 6 9 -3m31 0 5 -2m8 2 4 1m-34 2 6 -1m15 3 3 -2" fill="none"
            stroke="#d2a776" stroke-width="1.8" stroke-linecap="round"/>
          ${foliage(key)}
          <path d="M-44 491Q-1 514 44 491" fill="none" stroke="#efb498" stroke-width="3" stroke-linecap="round"/>
          <path d="M-37 509L-30 545Q-27 551-17 552M37 505L30 540" fill="none"
            stroke="#ffd2ac" opacity=".51" stroke-width="3.4" stroke-linecap="round"/>
          <ellipse cy="558" rx="36" ry="5.1" fill="#a96754" stroke="#825648" stroke-width="1.2"/>
        </g>
      </g>
      <path id="phg-door-edge-${key}" fill="url(#phg-edge-dark)" stroke="#8a7458" stroke-width="1.35"/>
      <path id="phg-door-${key}" fill="url(#phg-card-face)" stroke="#9a7b52" stroke-width="2.2"/>
      <path id="phg-door-mark-${key}" fill="none" stroke="#f6e4b8" stroke-opacity=".84" stroke-width="2"/>
      <path d="M174 183h7v16h-7m0 301h7v16h-7" fill="#8d7959" stroke="#6e5b41" stroke-width="1.15"/>
      <g transform="translate(0 625)">
        <rect x="-161" y="-21" width="322" height="43" rx="10" fill="#fcfffa" stroke="#c9cbc0" stroke-width="1.15"/>
        <rect x="-151" y="-13" width="77" height="28" rx="7.8" fill="${info.tag}"/>
        ${label(-112,7,info.name,17,info.contrast)}
        ${label(-63,7,info.window,16,'#40595b','start')}
      </g>
    </g>`;
  }

  function evaluate(points,t){
    const [p0,p1,p2,p3]=points,k=1-t;
    const position=axis=>k*k*k*p0[axis]+3*k*k*t*p1[axis]+3*k*t*t*p2[axis]+t*t*t*p3[axis];
    const tangent=axis=>3*k*k*(p1[axis]-p0[axis])+6*k*t*(p2[axis]-p1[axis])+3*t*t*(p3[axis]-p2[axis]);
    return [neat(position(0)),neat(position(1)),neat(Math.atan2(tangent(0),-tangent(1))*180/Math.PI)];
  }

  window.makeBeanPhototropismScene=scene=>{
    const leaves=[['#c2d781','#7ca955','#47783e'],['#b4d57b','#72a454','#3b7049'],['#ccd98c','#8aaf55','#507b42']];
    scene.innerHTML=`
      <defs>
        ${gradient('ambient',[[0,'#e1efed'],[.45,'#f5faf2'],[1,'#c7dcd6']],'x2="0" y2="1"')}
        ${gradient('desk',[[0,'#e3eee4'],[.58,'#dfe9e2'],[1,'#b8d2ca']],'x2="0" y2="1"')}
        ${gradient('card-face',[[0,'#d4b680'],[.44,'#e8d0a3'],[.76,'#cfaf79'],[1,'#b99764']],'x2=".7" y2="1"')}
        ${gradient('rear',[[0,'#a9926d'],[.28,'#c7b28d'],[.69,'#e4d1a9'],[1,'#cab18a']],'x2=".38" y2="1"')}
        ${gradient('roof',[[0,'#9b835e'],[1,'#bfa57c']],'x2="0" y2="1"')}
        ${gradient('left',[[0,'#ad9267'],[1,'#c3a984']])}
        ${gradient('right',[[0,'#ab9062'],[1,'#d1b88d']])}
        ${gradient('floor',[[0,'#c0a677'],[.52,'#dcc398'],[1,'#e7d1a3']],'x2="0" y2="1"')}
        ${gradient('edge-dark',[[0,'#a18259'],[1,'#bc9e73']])}
        ${gradient('pot',[[0,'#905348'],[.31,'#ba7965'],[.55,'#d89e80'],[.72,'#b2735d'],[1,'#8d5249']])}
        ${gradient('stem',[[0,'#769647'],[.44,'#bad77a'],[1,'#7ca84c']])}
        ${gradient('side-light',[[0,'#fff3bb',.83],[.39,'#fff1b6',.44],[1,'#fff4d5',0]])}
        ${gradient('top-light',[[0,'#fff3be',.85],[.36,'#fff3c5',.5],[1,'#fff5d0',0]],'x2="0" y2="1"')}
        ${leaves.map(([a,b,c],i)=>gradient('leaf-'+i,[[0,a],[.46,b],[1,c]],'x2=".82" y2="1"')).join('')}
        <pattern id="phg-fibre" width="31" height="26" patternUnits="userSpaceOnUse">
          <path d="M3 5l13 2m5 6 8 1M1 20l10 2m11 1 5 1" fill="none" stroke="#786348" opacity=".24" stroke-width=".75"/>
          <path d="M17 3l3 1m-9 11 5 1m11 4 3 2" fill="none" stroke="#fff0c8" opacity=".68" stroke-width="1"/>
        </pattern>
        <radialGradient id="phg-contact"><stop stop-color="#2e4e47" stop-opacity=".42"/><stop offset="1" stop-color="#2e4e47" stop-opacity="0"/></radialGradient>
        <radialGradient id="phg-sky-glow"><stop stop-color="#fffcdf" stop-opacity=".53"/><stop offset="1" stop-color="#fffcdf" stop-opacity="0"/></radialGradient>
        <clipPath id="phg-interior"><path d="M-157 119H162V570H-157Z"/></clipPath>
      </defs>
      <rect width="1080" height="660" fill="url(#phg-ambient)"/>
      <ellipse cx="365" cy="135" rx="580" ry="340" fill="url(#phg-sky-glow)"/>
      <path d="M0 542H1080V660H0Z" fill="url(#phg-desk)" stroke="#cfdfd6"/>
      ${box('a')}${box('b')}
      <rect x="385" y="20" width="310" height="57" rx="14" fill="#fafef9" stroke="#bdd1c8" stroke-width="1.4"/>
      <text id="phg-phase" x="540" y="44" text-anchor="middle" fill="#204b54" font-family="system-ui,sans-serif" font-weight="750" font-size="17"></text>
      <text id="phg-clock" x="540" y="65" text-anchor="middle" fill="#456974" font-family="system-ui,sans-serif" font-weight="660" font-size="14"></text>
    `;
    const nodes=new Map([...scene.querySelectorAll('[id]')].map(node=>[node.id,node]));
    const el=id=>nodes.get('phg-'+id);
    const attr=(id,key,value)=>el(id).setAttribute(key,value);
    const write=(id,text)=>{if(el(id).textContent!==text)el(id).textContent=text;};
    let lastDoor,lastGrowth,lastLight;

    function stem(key,growth,bend) {
      const angle=key==='a'?-bend:0;
      const radians=angle*Math.PI/180;
      const tipX=key==='a'?-104*growth:0;
      const tipY=258-growth*(key==='a'?28:65);
      const points=[[1,490],[1,367-14*growth],[tipX-75*Math.sin(radians),tipY+75*Math.cos(radians)],[tipX,tipY]];
      const path='M'+points[0].join(' ')+'C'+points.slice(1).map(([x,y])=>neat(x)+' '+neat(y)).join(' ');
      for(const name of ['stem-shadow','stem','stem-gloss'])attr(name+'-'+key,'d',path);
      for(const [index,t] of [.51,.68,.85].entries()){
        const [x,y,direction]=evaluate(points,t);
        const scale=neat(.82+growth*.18+index*.06);
        attr('sprig-'+key+'-'+index,'transform',`translate(${x} ${y}) rotate(${direction}) scale(${scale})`);
      }
      attr('tip-leaves-'+key,'transform',`translate(${neat(tipX)} ${neat(tipY)}) rotate(${angle*.57}) scale(${neat(.86+growth*.14)})`);
    }

    function door(key,closed){
      const x=neat(246-407*closed);
      const offset=neat(-25*(1-closed));
      attr('door-'+key,'d',`M175 112L${x} ${112+offset}V${579+offset}L175 579Z`);
      attr('door-'+key,'fill-opacity',neat(.97-.89*closed**3));
      attr('door-edge-'+key,'d',`M${x} ${112+offset}l10 -8V${572+offset}l-10 7Z`);
      attr('door-edge-'+key,'opacity',1-closed*.66);
      const inset=x+(x>175?-6:6);
      attr('door-mark-'+key,'d',`M175 121L${inset} ${122+offset}V${569+offset}L175 569`);
      attr('door-mark-'+key,'stroke-dasharray',closed>.99?'5 7':'none');
    }

    return ({growth,bend,closed,light,phase,clock})=>{
      if(growth!==lastGrowth){
        lastGrowth=growth;
        stem('a',growth,bend);
        stem('b',growth,bend);
      }
      if(closed!==lastDoor){
        lastDoor=closed;
        door('a',closed);
        door('b',closed);
      }
      if(light!==lastLight){
        lastLight=light;
        attr('beam-a','opacity',light);
        attr('beam-b','opacity',light);
      }
      write('phase',phase);
      write('clock',clock);
    };
  };
})();
