(() => {
  'use strict';

  const gradient=(id,stops,vertical=false)=>`<linearGradient id="snd-${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">
    ${stops.map(([offset,color,opacity=1])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}
  </linearGradient>`;
  const label=(x,y,value,size=17,color='#254d5e',anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}"
    font-weight="700" fill="${color}">${value}</text>`;
  const arm=(id)=>`<g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path id="snd-${id}-edge" stroke="#5d7887" stroke-width="24"/>
    <path id="snd-${id}-metal" stroke="url(#snd-steel)" stroke-width="20"/>
    <path id="snd-${id}-light" stroke="#edf9fb" stroke-opacity=".73" stroke-width="3.2" transform="translate(-4 -1)"/>
  </g>`;

  window.makeSoundProductionScene=scene=>{
    scene.innerHTML=`<defs>
      ${gradient('wall',[[0,'#f6fcfc'],[1,'#dcebed']],true)}
      ${gradient('table',[[0,'#d6e7ea'],[1,'#a8c8d6']],true)}
      ${gradient('steel',[[0,'#557785'],[.21,'#9bb9c5'],[.44,'#e9f3f4'],[.62,'#b9cdd6'],[1,'#698592']])}
      ${gradient('ruler-metal',[[0,'#5e7f8d'],[.34,'#e6f3f4'],[.62,'#afc8d3'],[1,'#7895a4']],true)}
      ${gradient('wood',[[0,'#9c6644'],[.42,'#bd8860'],[.77,'#c48f61'],[1,'#a26d48']])}
      ${gradient('wood-top',[[0,'#e7c491'],[.5,'#d7ae79'],[1,'#b98856']],true)}
      ${gradient('wood-side',[[0,'#936341'],[1,'#684735']],true)}
      ${gradient('box-lip',[[0,'#a66d4c'],[.57,'#e0b581'],[1,'#ab784d']],true)}
      ${gradient('rubber',[[0,'#355060'],[.32,'#536f7e'],[.74,'#2d4559'],[1,'#20364a']],true)}
      ${gradient('clamp',[[0,'#1b5660'],[.34,'#498491'],[.63,'#326978'],[1,'#214a61']])}
      ${gradient('chart',[[0,'#133741'],[1,'#0e2834']],true)}
      <radialGradient id="snd-shadow"><stop stop-color="#315570" stop-opacity=".46"/><stop offset="1" stop-color="#315570" stop-opacity="0"/></radialGradient>
      <radialGradient id="snd-light"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="snd-ball" cx=".32" cy=".28" r=".74"><stop stop-color="#ffedbc"/><stop offset=".57" stop-color="#eca24b"/><stop offset="1" stop-color="#b06434"/></radialGradient>
      <pattern id="snd-wall-grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0V27" fill="none" stroke="#c8dde4" stroke-opacity=".59"/></pattern>
      <pattern id="snd-grain" width="200" height="14" patternUnits="userSpaceOnUse"><path d="M0 7Q42 1 76 6T143 5Q175 2 200 7M26 11Q46 8 62 11M104 10H151" fill="none" stroke="#e9c49c" stroke-opacity=".24" stroke-width="1.2"/></pattern>
      <clipPath id="snd-chart-area"><rect x="112" y="421" width="825" height="122"/></clipPath>
    </defs><g font-family="system-ui,sans-serif">
      <rect width="1020" height="620" fill="url(#snd-wall)"/>
      <rect width="1020" height="322" fill="url(#snd-wall-grid)"/>
      <ellipse cx="491" cy="145" rx="522" ry="239" fill="url(#snd-light)"/>
      <path d="M0 309H1020V620H0Z" fill="url(#snd-table)"/>
      <path d="M0 309H1020" stroke="#bfd7df" stroke-width="1.6"/>
      <g id="snd-fork-apparatus">
        <ellipse cx="545" cy="347" rx="269" ry="23" fill="url(#snd-shadow)"/>
        <path d="M332 273H589L668 292V343H331Z" fill="url(#snd-wood)" stroke="#8b6144" stroke-width="2"/>
        <path d="M332 273L365 256H596L668 292H331Z" fill="url(#snd-wood-top)" stroke="#ad8258" stroke-width="1.65"/>
        <path d="M588 290L668 292V343H588Z" fill="url(#snd-wood-side)" stroke="#80573e" stroke-width="1.6"/>
        <rect x="334" y="293" width="252" height="47" fill="url(#snd-grain)"/>
        <path d="M342 298H580M342 335H580" stroke="#e1b38b" stroke-opacity=".72" stroke-width="1.4"/>
        <ellipse cx="624" cy="317" rx="25" ry="16" fill="#5a3c30" stroke="url(#snd-box-lip)" stroke-width="3.5"/>
        <ellipse cx="624" cy="317" rx="17" ry="9.8" fill="#302927" opacity=".87"/>
        <rect x="381" y="305" width="151" height="27" rx="6" fill="#f4e5cf" stroke="#c69c70"/>
        ${label(456,324,'Hộp cộng hưởng',15,'#674e41')}
        <ellipse cx="481" cy="267" rx="24" ry="7" fill="#786549" opacity=".49"/>
        <path d="M479 265V221" stroke="#64818f" stroke-width="21" stroke-linecap="round"/>
        <path d="M479 264V225" stroke="url(#snd-steel)" stroke-width="17" stroke-linecap="round"/>
        ${arm('left')}${arm('right')}
        ${label(483,38,'Âm thoa · 440 Hz',20)}

        <ellipse cx="688" cy="342" rx="72" ry="15" fill="url(#snd-shadow)"/>
        <path d="M649 324H716L737 338V345H634V338Z" fill="url(#snd-clamp)" stroke="#527c89" stroke-width="1.5"/>
        <path d="M687 330V76Q686 67 675 67H539" fill="none" stroke="#5c7e8b" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M688 324V77Q688 65 676 65H539" fill="none" stroke="#c3dce0" stroke-width="2.3" stroke-linecap="round"/>
        <g id="snd-ball-pendulum">
          <path d="M539 68V135" stroke="#65777d" stroke-width="1.7"/>
          <circle cx="539" cy="145" r="13" fill="url(#snd-ball)" stroke="#b77e48" stroke-width="1.4"/>
          <circle cx="535" cy="141" r="3.4" fill="#ffe5b1" opacity=".72"/>
        </g>
        <path d="M617 124L576 138" stroke="#88a3a8" stroke-width="1.5"/>
        ${label(623,117,'Quả cầu nhẹ',15,'#426979')}

        <g id="snd-hammer">
          <ellipse cx="316" cy="220" rx="77" ry="15" fill="url(#snd-shadow)" opacity=".37"/>
          <path d="M259 221L342 165" stroke="#8b593b" stroke-width="13" stroke-linecap="round"/>
          <path d="M259 219L342 163" stroke="url(#snd-wood-top)" stroke-width="10" stroke-linecap="round"/>
          <path d="M326 146Q326 136 337 135H366Q378 136 378 147V165Q376 173 367 174H337Q326 173 326 164Z"
            fill="url(#snd-rubber)" stroke="#2d4557" stroke-width="1.7"/>
          <path d="M334 141H370" stroke="#8fa9b7" stroke-width="2" stroke-opacity=".58"/>
        </g>
        ${label(275,252,'Búa cao su',16)}
      </g>

      <g id="snd-ruler-apparatus" visibility="hidden">
        <ellipse cx="360" cy="335" rx="250" ry="25" fill="url(#snd-shadow)"/>
        <path d="M143 236H467V318H143Z" fill="url(#snd-wood)" stroke="#876145" stroke-width="2"/>
        <path d="M143 236L183 205H494L467 236Z" fill="url(#snd-wood-top)" stroke="#9f7954" stroke-width="1.8"/>
        <path d="M467 236L494 205V287L467 318Z" fill="url(#snd-wood-side)" stroke="#876145" stroke-width="1.8"/>
        <path d="M145 245H465V314H145Z" fill="url(#snd-grain)"/>
        <path d="M174 235H463M174 301H455" stroke="#e3b68c" stroke-opacity=".66" stroke-width="1.5"/>
        <path d="M204 219H462" stroke="#516f7d" stroke-width="24" opacity=".48" stroke-linecap="round"/>
        <path d="M204 216H462" stroke="url(#snd-ruler-metal)" stroke-width="20" stroke-linecap="round"/>
        <path id="snd-ruler-reference" fill="none" stroke="#577a8c" stroke-width="1.8" stroke-dasharray="6 5"/>
        <path id="snd-ruler-edge" fill="none" stroke="#637f8d" stroke-width="23" stroke-linecap="round"/>
        <path id="snd-ruler-body" fill="none" stroke="url(#snd-ruler-metal)" stroke-width="20" stroke-linecap="round"/>
        <g id="snd-ruler-ticks" stroke="#4a6678" opacity=".88">
          <path d="M231 207v9m15-9v5m15-5v5m15-5v9m15-9v5m15-5v5m15-5v9m15-9v5m15-5v5m15-5v9m15-9v5m15-5v5"/>
          ${Array.from({length:23},(_,i)=>`<path id="snd-tick-${i}"/>`).join('')}
        </g>
        <path d="M410 203V187Q410 181 420 181H446Q457 181 457 190V244H439V204Z" fill="url(#snd-clamp)" stroke="#3b606e" stroke-width="2"/>
        <path d="M439 240H470V266H427V253H439Z" fill="url(#snd-clamp)" stroke="#3b6673" stroke-width="1.7"/>
        <path d="M424 188H448M453 211V248" fill="none" stroke="#99bcc5" stroke-width="2" opacity=".75"/>
        <circle cx="432" cy="195" r="6.5" fill="url(#snd-steel)" stroke="#446779" stroke-width="1.5"/>
        ${label(429,163,'Kẹp bàn',16)}
        ${label(650,112,'Thước thép đàn hồi',20)}
        <path id="snd-ruler-dimension" fill="none" stroke="#577b88" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        <text id="snd-ruler-length" y="310" text-anchor="middle" font-size="16" fill="#345e6b" font-weight="720"></text>
      </g>

      <rect x="34" y="370" width="952" height="222" rx="15" fill="url(#snd-chart)" stroke="#274e60" stroke-width="1.6"/>
      ${label(56,399,'Li độ tương đối theo thời gian',17,'#d8f4f4','start')}
      ${label(937,399,'Cửa sổ 10 ms',14,'#b2d8de','end')}
      ${[0,2,4,6,8,10].map(t=>`<path d="M${112+t*82.5} 421v122" stroke="#477382" stroke-opacity=".54"/>
        ${label(112+t*82.5,567,t+'',13,'#b7d7e0')}`).join('')}
      <path d="M112 424H937M112 482H937M112 540H937" stroke="#477382" stroke-opacity=".68"/>
      ${label(98,429,'+1',13,'#b4d6df','end')}${label(98,487,'0',13,'#b4d6df','end')}${label(98,545,'−1',13,'#b4d6df','end')}${label(969,567,'ms',13,'#b4d6df','end')}
      <path id="snd-signal" d="M112 482H937" fill="none" stroke="#77ecdf" stroke-width="2.65" stroke-linecap="round" clip-path="url(#snd-chart-area)"/>
    </g>`;
    const get=id=>scene.querySelector('#snd-'+id);
    const fork=get('fork-apparatus'), ruler=get('ruler-apparatus'), hammer=get('hammer'), ball=get('ball-pendulum');
    const dimensions=get('ruler-dimension'), rulerLength=get('ruler-length'), reference=get('ruler-reference');
    const rulerLines=[get('ruler-edge'),get('ruler-body')];
    const arms=['left','right'].map(side=>['edge','metal','light'].map(layer=>get(side+'-'+layer)));
    const ticks=Array.from({length:23},(_,i)=>get('tick-'+i));
    const signal=get('signal');
    let lastMode;
    return ({usingFork,length,amplitude,motion,frequency,elapsed})=>{
      if(usingFork!==lastMode){
        fork.setAttribute('visibility',usingFork?'visible':'hidden');
        ruler.setAttribute('visibility',usingFork?'hidden':'visible');
        lastMode=usingFork;
      }
      if(usingFork){
        for(const [i,lines] of arms.entries()){
          const x=i===0?443-motion*10:517+motion*10;
          const curve=`M${x} 77C${x} 126 ${i===0?443:517} 188 ${i===0?445:515} 199Q${i===0?453:507} 223 479 227`;
          lines.forEach(line=>line.setAttribute('d',curve));
        }
        const touch=amplitude>0?Math.max(0,1-Math.abs(elapsed-.12)/.12)*53:0;
        hammer.setAttribute('transform',`translate(${touch} 0)`);
        ball.setAttribute('transform',`rotate(${-Math.abs(motion)*23} 539 68)`);
      }else{
        const free=length*35;
        const tip=460+free, bend=motion*45;
        const curve=`M460 216C${460+free/3} 216 ${460+free*2/3} 216 ${tip} ${216+bend}`;
        rulerLines.forEach(line=>line.setAttribute('d',curve));
        reference.setAttribute('d',amplitude>.03?`M460 216H${tip+14}`:'');
        ticks.forEach((tick,i)=>{
          const distance=(i+1)*17.5;
          const y=207+bend*(distance/free)**3;
          tick.setAttribute('d',distance<free?`M${460+distance} ${y}v${i%2?8:5}`:'');
        });
        dimensions.setAttribute('d',`M464 278V286H${tip}V278`);
        rulerLength.setAttribute('x',(464+tip)/2);
        if(rulerLength.textContent!==length+' cm')rulerLength.textContent=length+' cm';
      }
      const points=Array.from({length:181},(_,i)=>{
        const progress=i/180;
        const y=482-55*amplitude*Math.sin(2*Math.PI*frequency*.01*progress);
        return `${(112+825*progress).toFixed(1)} ${y.toFixed(1)}`;
      });
      signal.setAttribute('d',amplitude>0?'M'+points.join('L'):'M112 482H937');
    };
  };
})();
