(() => {
  'use strict';

  const gradient=(id,stops,attributes='')=>`<linearGradient id="spr-${id}" ${attributes}>${stops.map(([at,color,opacity=1])=>
    `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
  const label=(x,y,text,size,color='#28434d',anchor='middle')=>
    `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-weight="700" font-size="${size}" fill="${color}" text-anchor="${anchor}">${text}</text>`;

  function seeds(seed) {
    let state=seed;
    const fraction=()=>{ state=(Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296; };
    return Array.from({length:55},()=>{
      const rotation=fraction()*Math.PI*2,r=Math.sqrt(fraction());
      return {
        x:112*Math.cos(rotation)*r,
        y:485+21*Math.sin(rotation)*r,
        angle:fraction()*150-75,
        size:.65+fraction()*.49,
        shade:Math.floor(fraction()*3),
        root:fraction()>.48
      };
    }).sort((a,b)=>a.y-b.y).map(({x,y,angle,size,shade,root})=>`
      <g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
        <ellipse cx="0" cy="4.8" rx="11" ry="5" fill="#304025" fill-opacity=".27"/>
        ${root?'<path class="spr-root" d="M1 2q8 0 12 8t8 4q3 -1 4 -5" fill="none" stroke="#f4e7bf" stroke-width="2.4" stroke-linecap="round"/>':''}
        <path d="M-11.5 0C-13 -7 -6.4 -10 0 -8.3C7.2 -9.4 13 -4.6 11.3 1.8C7.7 10.3 -7.9 9.3 -11.5 0Z"
          fill="url(#spr-bean-${shade})" stroke="#47521e" stroke-width=".8"/>
        <path d="M3 -2q-4 -3-8 0" fill="none" stroke="#735b2c" stroke-width="1.35" stroke-linecap="round"/>
        <ellipse cx="-4.8" cy="-4.7" rx="4.1" ry="1.35" fill="#f2efbb" opacity=".61"/>
      </g>`).join('');
  }

  function sample(key,x,tint,fill){
    return `<g transform="translate(${x} 0)">
      <ellipse cx="3" cy="524" rx="160" ry="37" fill="url(#spr-contact)"/>
      <path d="M-130 209V487Q-130 517 0 517Q130 517 130 487V209Z"
        fill="url(#spr-inner)" stroke="#6b9aa4" stroke-opacity=".66" stroke-width="1.8"/>
      <ellipse cx="0" cy="208" rx="130" ry="26" fill="#6a9da8" fill-opacity=".16" stroke="#80a1ac" stroke-width="2"/>
      <path d="M-124 474C-120 441 120 441 124 474V493C110 523 -110 523 -124 493Z" fill="#aac092" opacity=".44"/>
      <ellipse cx="0" cy="490" rx="124" ry="26" fill="#566444" opacity=".19"/>
      <g clip-path="url(#spr-interior)">
        <g id="spr-seeds-${key}">${seeds(key==='a'?8429:2853)}</g>
        <g id="spr-liquid-${key}" opacity="0">
          <path d="M-127 414V499Q-84 525 0 521Q84 525 127 499V414Z" fill="url(#spr-rinse)"/>
          <ellipse cy="414" rx="127" ry="19" fill="#d2f5f4" fill-opacity=".75" stroke="#64a9b0" stroke-width="1.4"/>
          <path d="M-107 415q13 -8 26 -1t30 -1m60 3q25 -9 51 1" fill="none" stroke="#f4ffff" stroke-width="2.2"/>
          <circle cx="70" cy="461" r="5" fill="none" stroke="#ebffff" opacity=".8"/>
          <circle cx="80" cy="444" r="3.3" fill="none" stroke="#efffff" opacity=".8"/>
        </g>
      </g>
      <g id="spr-steam-${key}" opacity="0" fill="none" stroke="#f9ffff" stroke-opacity=".85" stroke-width="5" stroke-linecap="round">
        <path d="M-28 389q15 -22 0 -47t4 -45M8 396q17 -22 3 -43t4 -46M42 391q16 -27 2 -48t5 -44"/>
      </g>
      <g id="spr-arm-${key}" visibility="hidden">
        <path d="M121 133L67 144Q62 145 62 152V420Q62 431 50 431H-21"
          fill="none" stroke="#485f6d" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M120 132L67 143Q61 144 61 151V418Q61 430 49 430H-19"
          fill="none" stroke="url(#spr-metal)" stroke-width="4.3" stroke-linecap="round"/>
        <path d="M90 138L129 129" fill="none" stroke="#294b5a" stroke-width="11" stroke-linecap="round"/>
        <path d="M91 136L128 128" fill="none" stroke="#97b3bc" stroke-width="2.25" stroke-linecap="round"/>
        <ellipse cx="-20" cy="433" rx="33" ry="8.8" fill="#546976" stroke="#364754"/>
        <ellipse cx="-20" cy="429" rx="33" ry="7.8" fill="url(#spr-metal)" stroke="#647e89"/>
        <path d="M-40 395V427Q-40 435-20 435Q0 435 0 427V395Z" fill="url(#spr-wax)" stroke="#a68351" stroke-width="1.2"/>
        <ellipse cx="-20" cy="395" rx="20" ry="7" fill="#ffebbb" stroke="#b99e68" stroke-width="1.2"/>
        <ellipse cx="-20" cy="395" rx="8" ry="2.9" fill="#c59852" opacity=".69"/>
        <path d="M-20 394q3 -6 1 -13" fill="none" stroke="#433b35" stroke-width="3.1" stroke-linecap="round"/>
        <g id="spr-flame-${key}" opacity="0">
          <ellipse cx="-20" cy="360" rx="74" ry="73" fill="url(#spr-halo)"/>
          <g id="spr-flame-shape-${key}">
            <path d="M-20 385C-38 379-40 364-29 350Q-16 334-20 320C-14 338 6 349-2 370Q-8 382-20 385Z"
              fill="url(#spr-fire)" stroke="#eb852e" stroke-width="1.3"/>
            <path d="M-20 384q-12 -6-5 -17t8 -16q1 8 7 14t-4 17Z" fill="#fff7ce" opacity=".96"/>
            <path d="M-27 385q5 -9 13 -2l-6 5Z" fill="#87bcf2"/>
          </g>
        </g>
        <g id="spr-smoke-${key}" opacity="0">
          <path d="M-19 379q22 -15 1 -32t2 -32q20 -14 9 -37" fill="none"
            stroke="#8a9da6" stroke-opacity=".83" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M-17 370q7 -11-7 -18t-5 -24" fill="none" stroke="#f3f7f1" stroke-opacity=".66" stroke-width="3.6" stroke-linecap="round"/>
        </g>
      </g>
      <path d="M-130 210V487Q-130 517 0 517Q130 517 130 487V210Z" fill="url(#spr-front)" stroke="#60939c" stroke-width="2"/>
      <path d="M-119 228V478Q-118 490 -99 497M114 233V476Q114 491 99 496" fill="none"
        stroke="#fff" stroke-opacity=".87" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M-107 242V457M106 244V438" fill="none" stroke="#dcf2f3" stroke-opacity=".48" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M-128 486C-100 527 102 527 128 486" fill="none" stroke="#426671" stroke-opacity=".47" stroke-width="3.1"/>
      <path d="M-111 492q111 35 222 0" fill="none" stroke="#ecfcff" stroke-opacity=".78" stroke-width="3.4"/>
      <path d="M-130 208a130 26 0 0 0 260 0" fill="none" stroke="#5d8f9a" stroke-width="3.6"/>
      <path d="M-118 211a123 22 0 0 0 236 0" fill="none" stroke="#f6ffff" stroke-opacity=".78" stroke-width="2"/>
      <g id="spr-lid-${key}">
        <path d="M-137 199v10q2 25 137 25t137-25v-10Z" fill="url(#spr-lid-rim)" stroke="#335766" stroke-width="1.6"/>
        <ellipse cy="199" rx="137" ry="26" fill="url(#spr-lid-top)" stroke="#4b7884" stroke-width="2"/>
        <ellipse cy="197" rx="127" ry="21" fill="none" stroke="#d7f2f4" opacity=".8" stroke-width="2.1"/>
        <path d="M-24 176V191Q-24 197 0 198Q24 197 24 191V176Z" fill="url(#spr-metal)" stroke="#3a6575" stroke-width="1.3"/>
        <ellipse cy="175" rx="24" ry="7.6" fill="#cfebed" stroke="#4a7181" stroke-width="1.6"/>
        <path d="M-18 174q16 -7 33 -1" fill="none" stroke="#f6ffff" stroke-width="1.9" stroke-linecap="round"/>
      </g>
      <path d="M-188 543H188L202 555V604H-202V555Z" fill="#c2d6db" opacity=".47"/>
      <rect x="-204" y="538" width="408" height="65" rx="13" fill="#fcfffe" stroke="#abccd1" stroke-width="1.25"/>
      <rect x="-192" y="550" width="88" height="40" rx="10" fill="${fill}"/>
      ${label(-148,576,'Bình '+key.toUpperCase(),20,tint)}
      <text id="spr-subject-${key}" x="-88" y="564" font-family="system-ui,sans-serif" font-size="17" font-weight="740" fill="#25434f"></text>
      <text id="spr-result-${key}" x="-88" y="586" font-family="system-ui,sans-serif" font-size="15" font-weight="690" fill="${tint}"></text>
    </g>`;
  }

  window.makeSeedRespirationScene=scene=>{
    scene.innerHTML=`
      <defs>
        ${gradient('background',[[0,'#dcebf0'],[.45,'#f1f9f9'],[1,'#c6dbe0']],'x2="0" y2="1"')}
        ${gradient('desk',[[0,'#e5eeed'],[.48,'#dce8e6'],[1,'#b8cdd1']],'x2="0" y2="1"')}
        ${gradient('inner',[[0,'#7fb2be',.28],[.15,'#d3e9ec',.21],[.54,'#f2fcfb',.34],[.85,'#b8dce2',.22],[1,'#6797aa',.35]])}
        ${gradient('front',[[0,'#79b6c1',.38],[.11,'#d7f6fa',.45],[.21,'#e9faff',.10],[.6,'#f0fbfd',.03],[.85,'#f8fdff',.17],[1,'#66a9b4',.35]])}
        ${gradient('lid-top',[[0,'#d6eff1'],[.38,'#9fc5cb'],[1,'#759aab']],'x2="0" y2="1"')}
        ${gradient('lid-rim',[[0,'#315867'],[.34,'#658a96'],[.54,'#a6c8ce'],[1,'#466d7b']])}
        ${gradient('metal',[[0,'#587785'],[.4,'#fff'],[.64,'#a4bdc5'],[1,'#7794a3']])}
        ${gradient('wax',[[0,'#bf9250'],[.27,'#f5d187'],[.6,'#fff1c5'],[1,'#cd9f5b']])}
        ${gradient('rinse',[[0,'#d9ffff',.53],[1,'#89c8cc',.72]],'x2="0" y2="1"')}
        ${gradient('fire',[[0,'#ff7a2a'],[.45,'#ffad37'],[.83,'#ffe771'],[1,'#fff5c0']],'x2="0" y2="1"')}
        ${gradient('bean-0',[[0,'#dce288'],[.48,'#9da94d'],[1,'#5a6d2d']],'x2="0" y2="1"')}
        ${gradient('bean-1',[[0,'#e4dc90'],[.43,'#adad57'],[1,'#766b32']],'x2="0" y2="1"')}
        ${gradient('bean-2',[[0,'#bdce7f'],[.48,'#88a34e'],[1,'#4f6838']],'x2="0" y2="1"')}
        <radialGradient id="spr-contact"><stop stop-color="#234a4d" stop-opacity=".38"/><stop offset="1" stop-color="#234a4d" stop-opacity="0"/></radialGradient>
        <radialGradient id="spr-halo"><stop stop-color="#ffca52" stop-opacity=".67"/><stop offset=".6" stop-color="#ffa251" stop-opacity=".26"/><stop offset="1" stop-color="#ff9f33" stop-opacity="0"/></radialGradient>
        <radialGradient id="spr-light"><stop stop-color="#fff" stop-opacity=".88"/><stop offset="1" stop-color="#f4ffff" stop-opacity="0"/></radialGradient>
        <clipPath id="spr-interior"><path d="M-127 211V486Q-124 516 0 516Q124 516 127 486V211Z"/></clipPath>
      </defs>
      <rect width="1040" height="634" fill="url(#spr-background)"/>
      <ellipse cx="340" cy="150" rx="676" ry="412" fill="url(#spr-light)"/>
      <path d="M0 417H1040V634H0Z" fill="url(#spr-desk)" stroke="#d0e4e3" stroke-width="1.6"/>
      <path d="M0 564H1040M520 418V513" fill="none" stroke="#e1efef" stroke-opacity=".66"/>
      ${sample('a',283,'#136963','#dff6ee')}${sample('b',757,'#7c572d','#f8ecdc')}
      <g>
        <rect x="358" y="31" width="324" height="55" rx="14" fill="#f9fefd" stroke="#b4cfd3" stroke-width="1.3"/>
        <text id="spr-phase" x="520" y="53" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="750" font-size="17" fill="#244855"></text>
        <text id="spr-clock" x="520" y="73" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="660" font-size="13" fill="#416473"></text>
      </g>`;
    const elements=new Map([...scene.querySelectorAll('[id]')].map(node=>[node.id,node]));
    const attr=(id,key,value)=>elements.get('spr-'+id).setAttribute(key,value);
    const write=(id,text)=>{const node=elements.get('spr-'+id);if(node.textContent!==text)node.textContent=text;};
    return ({closed,treated,rinse,insert,flames,smoke,pulse,phase,clock,observations})=>{
      for(const [index,key] of ['a','b'].entries()){
        const side=index===0?-1:1;
        attr('lid-'+key,'transform',`translate(${side*42*(1-closed)} ${-63*(1-closed)}) rotate(${side*13*(1-closed)} 0 199)`);
        attr('arm-'+key,'visibility',insert===null?'hidden':'visible');
        attr('arm-'+key,'transform',`translate(0 ${insert===null?0:(1-insert)*-215})`);
        attr('flame-'+key,'opacity',Math.min(1,flames[index]*1.45));
        attr('flame-shape-'+key,'transform',
          `translate(-20 384) rotate(${pulse*side*3}) scale(${.72+.28*flames[index]} ${.45+.55*flames[index]}) translate(20 -384)`);
        attr('smoke-'+key,'opacity',smoke[index]);
        attr('smoke-'+key,'transform',`translate(${pulse*3} ${pulse*-5})`);
      }
      attr('liquid-b','opacity',rinse);
      attr('steam-b','opacity',rinse*.8);
      elements.get('spr-seeds-b').classList.toggle('spr-treated',treated);
      write('subject-a','50 g hạt nảy mầm');
      write('subject-b',treated?'50 g hạt đã xử lí':'50 g hạt nảy mầm');
      write('result-a',observations[0]);
      write('result-b',observations[1]);
      write('phase',phase);
      write('clock',clock);
    };
  };
})();
