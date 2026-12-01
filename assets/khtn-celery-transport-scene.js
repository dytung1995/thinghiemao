(() => {
  'use strict';

  const gradient=(id,stops,attrs='')=>`<linearGradient id="cel-${id}" ${attrs}>${stops.map(([at,color,opacity=1])=>
    `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
  const label=(x,y,text,size,color='#254757',anchor='middle')=>
    `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-family="system-ui,sans-serif"
      font-size="${size}" font-weight="720">${text}</text>`;
  const format=n=>Number(n.toFixed(2));
  const colors={
    a:{name:'Cốc A',liquid:'Nước màu đỏ',dark:'#a22c40',medium:'#d23651',light:'#ffe1e4',label:'#8e2940'},
    b:{name:'Cốc B',liquid:'Nước màu xanh dương',dark:'#126e91',medium:'#199bc0',light:'#d9f3ff',label:'#145f7c'}
  };

  const clusters=[
    {axis:'M-1 319Q-64 297-110 263Q-133 247-154 229',weight:7,start:.39,end:.74,leaves:[
      [-153,229,-79,78,29],[-133,244,-34,72,29],[-136,243,16,73,29],[-103,270,-87,62,25],
      [-107,263,-33,59,25],[-84,280,28,61,25]
    ]},
    {axis:'M-6 286Q48 275 108 237L157 202',weight:7,start:.46,end:.79,leaves:[
      [150,207,53,83,31],[147,206,11,77,29],[118,229,78,70,27],[116,229,2,69,23],[83,254,72,63,25],
      [81,250,14,61,26]
    ]},
    {axis:'M-9 245Q-61 205-94 157L-105 132',weight:6,start:.54,end:.86,leaves:[
      [-106,135,-33,79,29],[-105,146,-74,63,25],[-100,152,13,71,28],[-84,178,-72,73,29],
      [-77,186,18,60,26],[-56,207,-52,59,23]
    ]},
    {axis:'M-13 207Q12 161 73 127L103 103',weight:6,start:.60,end:.90,leaves:[
      [101,105,54,78,33],[89,114,12,66,23],[67,132,75,68,29],[63,135,2,66,24],
      [37,157,54,67,24],[31,171,-15,63,27]
    ]},
    {axis:'M-21 188Q-26 145-15 117L-4 93',weight:5,start:.63,end:.91,leaves:[
      [-4,96,4,68,27],[-11,110,-35,64,23],[-12,107,35,56,22],[-18,132,-47,63,27],
      [-17,134,38,62,28]
    ]}
  ];

  function leaflet([x,y,rotation,length,width],index,timing,color,key) {
    const curve=index%2===0?width*.19:-width*.25;
    const count=21;
    const edge=side=>Array.from({length:count-1},(_,i)=>{
      const t=(i+1)/count;
      const taper=Math.sin(Math.PI*t)**.86*(1.22-.45*t);
      const lobe=.88+.15*Math.sin(5.8*Math.PI*t+index*.47+side*.45);
      const tooth=(i+index+(side===1?1:0))%3===0?1.19:.90;
      return [format(curve*t*t+side*width*taper*lobe*tooth),format(-length*t)];
    });
    const tip=[curve,-length];
    const outline='M0 0L'+[...edge(-1),tip,...edge(1).reverse()].map(p=>p.join(' ')).join('L')+'Z';
    const axis=`M0 0Q0 ${-length*.55} ${curve} ${-length}`;
    const veins=Array.from({length:5},(_,i)=>{
      const t=.19+i*.137;
      const z=-length*t, center=curve*t*t;
      const reach=width*Math.sin(Math.PI*t)**.82*.72;
      return `M${format(center)} ${format(z)}q${format(-reach*.44)} -3 ${format(-reach)} ${format(-length*.15)}
        M${format(center)} ${format(z)}q${format(reach*.42)} -3 ${format(reach)} ${format(-length*.15)}`;
    }).join('');
    const mask='cel-leaf-mask-'+key+'-'+index;
    return `<g transform="translate(${x} ${y}) rotate(${rotation})">
      <clipPath id="${mask}"><path d="${outline}"/></clipPath>
      <path d="${outline}" fill="#154332" opacity=".16" transform="translate(1.9 2.7)"/>
      <path d="${outline}" fill="url(#cel-leaf-${index%4})" stroke="#3b7744" stroke-width=".85"/>
      <g clip-path="url(#${mask})">
      <path d="${axis}" fill="none" stroke="#a8cf75" opacity=".76" stroke-width="1.55"/>
      <path d="${veins}" fill="none" stroke="#b3cf80" opacity=".48" stroke-width=".9"/>
      <path d="${axis}" fill="none" stroke="${color.dark}" pathLength="1" stroke-width="2.25" stroke-linecap="round"
        data-cel-start="${timing}" data-cel-end=".985" opacity=".82"/>
      <path d="${veins}" fill="none" stroke="${color.medium}" pathLength="1" stroke-width="1.2" stroke-linecap="round"
        data-cel-start=".875" data-cel-end="1" opacity=".65"/>
      </g>
    </g>`;
  }

  function plant(key,color) {
    const axis='M-7 546C-10 453-3 392-2 337Q0 279-10 247Q-17 208-21 181';
    return `<g transform="scale(${key==='a'?1:-1} 1)">
      <path d="M-28 545C-29 467-14 386-16 323Q-17 261-30 185L-19 166Q0 230 13 283Q25 345 21 392
        Q16 462 17 545Q-3 556-28 545Z" fill="url(#cel-stalk)" stroke="#577c3b" stroke-width="1.5"/>
      <path d="M-20 541Q-20 440-8 375Q-2 328-8 290L-25 187M8 541Q3 435 14 365Q18 303-9 235"
        fill="none" stroke="#ebf5ac" stroke-opacity=".72" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M-14 540Q-16 464-2 378Q7 325-13 261M2 541Q-3 453 9 392"
        fill="none" stroke="#527b3c" stroke-opacity=".56" stroke-width="1.6"/>
      <path d="${axis}" fill="none" stroke="${color.medium}" stroke-width="3.8" pathLength="1"
        data-cel-start="0" data-cel-end=".67" stroke-linecap="round"/>
      <path d="M-20 544Q-17 407-10 349L-16 295" fill="none" stroke="${color.dark}" stroke-width="2.25" pathLength="1"
        data-cel-start="0" data-cel-end=".53" stroke-linecap="round" opacity=".8"/>
      ${clusters.map(({axis:branch,weight,start,end,leaves},i)=>`
        <path d="${branch}" fill="none" stroke="#548546" stroke-width="${weight+1}" stroke-linecap="round"/>
        <path d="${branch}" fill="none" stroke="#b3d273" stroke-width="${weight*.64}" stroke-linecap="round"/>
        <path d="${branch}" fill="none" stroke="${color.medium}" stroke-width="2.4" stroke-linecap="round" pathLength="1"
          data-cel-start="${start}" data-cel-end="${end}"/>
        ${leaves.map((leaf,j)=>{
          const shape=key==='a'?leaf:[leaf[0],leaf[1],leaf[2]+((i+j)%3-1)*6,leaf[3]*(.93+j%3*.04),leaf[4]];
          return leaflet(shape,i*7+j,Math.min(.94,end+(j%3)*.025),color,key);
        }).join('')}
      `).join('')}
    </g>`;
  }

  function tag(color,x,y){
    return `<g transform="translate(${x} ${y})">
      <rect x="-178" y="-23" width="356" height="56" rx="12" stroke="#b9cfd1" fill="#f9fdfc" stroke-width="1.3"/>
      <rect x="-167" y="-14" width="81" height="38" rx="9" fill="${color.light}"/>
      ${label(-126,11,color.name,19,color.label)}
      ${label(-72,11,color.liquid,17,'#2e5260','start')}
    </g>`;
  }

  function jar(key,x) {
    const color=colors[key];
    return `<g transform="translate(${x} 0)">
      <ellipse cy="555" rx="123" ry="34" fill="url(#cel-shadow)"/>
      <path d="M-107 397L-82 542Q-76 561 0 561Q76 561 82 542L107 397Z"
        fill="url(#cel-glass-back)" stroke="#82a9af" stroke-width="1.6"/>
      <ellipse cy="398" rx="106" ry="20" fill="#cce7e9" fill-opacity=".37" stroke="#88abb2" stroke-width="1.75"/>
      <path d="M-99 457L-80 538Q-73 553 0 556Q73 553 80 538L99 457Z" fill="url(#cel-water-${key})"/>
      <ellipse cy="457" rx="99" ry="14.5" fill="${color.medium}" fill-opacity=".57" stroke="${color.dark}" stroke-opacity=".5" stroke-width="1.5"/>
      ${plant(key,color)}
      <path d="M-99 457L-80 538Q-73 553 0 556Q73 553 80 538L99 457Q0 476-99 457Z"
        fill="url(#cel-water-${key})" opacity=".49"/>
      <path d="M-107 397L-82 542Q-76 561 0 561Q76 561 82 542L107 397Z"
        fill="url(#cel-glass-front)" stroke="#6693a3" stroke-width="2.2"/>
      <path d="M-107 398a107 20 0 0 0 214 0M-99 401a100 16 0 0 0 198 0" fill="none" stroke="#eafbef" stroke-width="3.1"/>
      <path d="M-94 421L-73 534Q-70 543-53 548M93 426L74 536" fill="none" stroke="#f6ffff" stroke-opacity=".78" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M-68 462Q-1 477 72 462M-64 543Q0 559 64 543" fill="none" stroke="#faffff" opacity=".48" stroke-width="2.15"/>
      ${tag(color,0,598)}
    </g>`;
  }

  const section='M-133 -33C-124 -69-99 -71-73 -53Q0 -14 72 -53C100 -72 126 -68 134 -30'+
    'C139 4 128 45 86 66Q0 109-85 65C-124 46-141 2-133 -33Z';
  const bundles=[[-115,-15],[-105,15],[-85,40],[-61,52],[-31,61],[0,65],[32,61],[62,53],[88,38],[108,15],[118,-15]];
  function cells() {
    const drawing=[];
    for(let row=0;row<18;row++){
      for(let col=0;col<28;col++){
        const seed=(row*19+col*13)%17;
        const x=-140+10.6*col+(row%2)*4;
        const y=-68+9.2*row+(seed%3)*.65;
        const rx=3.4+seed*.147,ry=2.3+(seed%5)*.51;
        drawing.push(`<ellipse cx="${format(x)}" cy="${format(y)}" rx="${format(rx)}" ry="${format(ry)}" fill="#faf5bc"
          fill-opacity="${format(.08+(seed%5)*.075)}" stroke="#748f44" stroke-opacity="${format(.07+(seed%4)*.06)}" stroke-width=".6"/>`);
      }
    }
    return drawing.join('');
  }

  function macro(key,x,tissue){
    const color=colors[key];
    const spots=bundles.map(([cx,cy],i)=>`
      <g transform="translate(${cx} ${cy}) rotate(${(i-5)*11})">
        <ellipse rx="${i%3===0?10:9.1}" ry="${i%4===0?8.5:7.1}" fill="#b6c666" stroke="#859842" stroke-width="1.4"/>
        <ellipse cx="-1" cy="-1.5" rx="5.4" ry="4.2" fill="#e3e4a0" stroke="#a1af54" stroke-width=".75"/>
        <g class="cel-stain-${key}" opacity="0">
          <ellipse cx="-1" cy="-1.7" rx="7.5" ry="5.6" fill="${color.medium}" opacity=".57"/>
          <path d="M-5 -2q1 -3 3 -1.5t0 3q-2 2-3 -1.5M1 -4q2 -2 4 1q.5 2-1 2.5t-3 -3.5"
            fill="${color.dark}" opacity=".92"/>
          <circle cx="1.1" cy="-1" r="1.1" fill="#fff" opacity=".57"/>
        </g>
      </g>`).join('');
    return `<g transform="translate(${x} 301)">
      <ellipse cx="28" cy="177" rx="175" ry="34" fill="url(#cel-shadow)"/>
      <path d="M115 121l72 68" stroke="#335967" stroke-width="28" stroke-linecap="round"/>
      <path d="M117 119l70 67" stroke="url(#cel-metal)" stroke-width="20" stroke-linecap="round"/>
      <path d="M144 146l50 46" stroke="#2d5363" stroke-width="27" stroke-linecap="round"/>
      <path d="M146 143l49 44" stroke="#537d87" stroke-width="11" stroke-linecap="round"/>
      <circle r="171" fill="url(#cel-lens)" stroke="#416c7a" stroke-width="9"/>
      <circle r="161" fill="none" stroke="#e2f6f6" opacity=".85" stroke-width="2.1"/>
      <g id="cel-core-${key}">
        <path d="M-131 -28C-93 -1 93 -1 134 -28L130 17L104 88Q55 128-8 127Q-74 127-114 95Z"
          fill="url(#cel-petiole-wall)" stroke="#789245" stroke-width="1.6"/>
        <path d="M-111 40l7 54M-79 54l4 59M-41 74l3 47M67 57l-6 60M107 40l-12 58"
          fill="none" stroke="#e3ed9a" stroke-width="4.2" stroke-linecap="round" opacity=".72"/>
        <path d="${section}" fill="url(#cel-petiole)" stroke="#8ea552" stroke-width="3.2"/>
        <g clip-path="url(#cel-section-clip)">${tissue}</g>
        <path d="M-124 -23C-122 -53-101 -61-77 -45Q0 -6 76 -45C101 -61 122 -56 127 -30"
          fill="none" stroke="#faffcb" stroke-width="4" stroke-linecap="round" opacity=".72"/>
        ${spots}
      </g>
      <path d="M-146 -54a155 155 0 0 1 87 -88M94 122a156 156 0 0 0 53 -72"
        fill="none" stroke="#fff" stroke-width="5" stroke-opacity=".77" stroke-linecap="round"/>
      <g id="cel-guide-${key}" visibility="hidden">
        <path d="M62 53L112 112H151" fill="none" stroke="${color.dark}" stroke-width="2.05"/>
        <circle cx="62" cy="53" r="4.1" fill="${color.dark}"/>
        <rect x="72" y="112" width="118" height="31" rx="8" fill="#fafffd" stroke="${color.dark}" stroke-opacity=".6"/>
        ${label(131,133,'Mạch gỗ',15,color.label)}
      </g>
      ${tag(color,0,266)}
    </g>`;
  }

  window.makeCeleryTransportScene=scene=>{
    const leafTones=[
      ['#c1d685','#6b9f52','#365f3d'], ['#accf77','#53934f','#2d6543'],
      ['#acd887','#5e9e60','#31684c'], ['#c7d684','#7ea64b','#47753e']
    ];
    const tissue=cells();
    scene.innerHTML=`
      <defs>
        ${gradient('sky',[[0,'#e4f1f2'],[.46,'#f7faf2'],[1,'#dce8df']],'x2="0" y2="1"')}
        ${gradient('bench',[[0,'#dcebe5'],[.5,'#e8efe4'],[1,'#c2d9ce']],'x2="0" y2="1"')}
        ${gradient('glass-back',[[0,'#89b2b4',.38],[.25,'#eaf8fb',.31],[.61,'#efffff',.2],[1,'#73a6ad',.34]])}
        ${gradient('glass-front',[[0,'#9bd1d8',.35],[.15,'#f4ffff',.44],[.28,'#edfbff',.17],[.66,'#faffff',.04],[1,'#8dc6d2',.35]])}
        ${gradient('stalk',[[0,'#698744'],[.22,'#b1ce65'],[.54,'#d8e88d'],[.69,'#a2c25e'],[1,'#729e4c']])}
        ${gradient('petiole',[[0,'#eaf2ac'],[.3,'#e2eaa0'],[.6,'#cdd879'],[1,'#b0c76a']],'x2="0" y2="1"')}
        ${gradient('petiole-wall',[[0,'#7c994a'],[.31,'#a8c560'],[.58,'#d0df81'],[1,'#8aa764']])}
        ${gradient('lens',[[0,'#e5f7f4'],[.49,'#f8fffa'],[1,'#bdd9de']],'x2="0" y2="1"')}
        ${gradient('metal',[[0,'#557c83'],[.3,'#e3f5f3'],[.45,'#99bac1'],[1,'#688d99']])}
        ${Object.entries(colors).map(([k,c])=>gradient('water-'+k,[[0,c.medium,.62],[.54,c.medium,.44],[1,c.dark,.79]],'x2="0" y2="1"')).join('')}
        ${leafTones.map(([a,b,c],i)=>gradient('leaf-'+i,[[0,a],[.42,b],[1,c]],'x1="0" y1="0" x2=".82" y2="1"')).join('')}
        <radialGradient id="cel-shadow"><stop stop-color="#3b5f56" stop-opacity=".29"/><stop offset="1" stop-color="#3b5f56" stop-opacity="0"/></radialGradient>
        <radialGradient id="cel-diffuse"><stop stop-color="#fffdf0" stop-opacity=".76"/><stop offset="1" stop-color="#fffdf0" stop-opacity="0"/></radialGradient>
        <clipPath id="cel-section-clip"><path d="${section}"/></clipPath>
      </defs>
      <rect width="1040" height="646" fill="url(#cel-sky)"/>
      <ellipse cx="420" cy="149" rx="624" ry="319" fill="url(#cel-diffuse)"/>
      <path d="M0 483H1040V646H0Z" fill="url(#cel-bench)" stroke="#d0e3d9" stroke-width="1.5"/>
      <path d="M0 571H1040M520 484V561" fill="none" stroke="#edf6ee" stroke-opacity=".65"/>
      <g id="cel-jars">${jar('a',281)}${jar('b',759)}</g>
      <g id="cel-lenses" display="none">${macro('a',281,tissue)}${macro('b',759,tissue)}</g>
      <rect x="381" y="24" width="278" height="56" rx="14" fill="#f9fffa" stroke="#b7d1ca" stroke-width="1.2"/>
      <text id="cel-title" x="520" y="49" text-anchor="middle" fill="#234d55" font-family="system-ui,sans-serif"
        font-size="17" font-weight="750"></text>
      <text id="cel-time" x="520" y="68" text-anchor="middle" fill="#461e36" font-family="system-ui,sans-serif"
        font-size="14" font-weight="670"></text>
    `;
    const $=id=>scene.querySelector('#cel-'+id);
    const dye=[...scene.querySelectorAll('[data-cel-start]')].map(node=>({
      node,start:Number(node.dataset.celStart),end:Number(node.dataset.celEnd),last:-1
    }));
    const stains=[...scene.querySelectorAll('.cel-stain-a,.cel-stain-b')];
    const cores=[$('core-a'),$('core-b')], guides=[$('guide-a'),$('guide-b')];
    const leaders=guides.map(node=>[node.querySelector('path'),node.querySelector('circle')]);
    const titleNode=$('title'),timeNode=$('time'),jars=$('jars'),lenses=$('lenses');
    let previousLens, previousFront, previousStain, previousZoom;
    const visible=(node,show)=>node.setAttribute('visibility',show?'visible':'hidden');
    return ({lens,cut,front,staining,clock})=>{
      if(lens!==previousLens){
        previousLens=lens;
        jars.setAttribute('display',lens?'none':'inline');
        lenses.setAttribute('display',lens?'inline':'none');
      }
      if(!lens&&front!==previousFront){
        previousFront=front;
        for(const strand of dye){
          const progress=Math.max(0,Math.min(1,(front-strand.start)/(strand.end-strand.start)));
          if(progress===strand.last)continue;
          strand.last=progress;
          strand.node.setAttribute('visibility',progress?'visible':'hidden');
          strand.node.setAttribute('stroke-dasharray',`${progress} 2`);
        }
      }
      if(lens&&staining!==previousStain){
        previousStain=staining;
        for(const node of stains)node.setAttribute('opacity',staining);
        for(const node of guides)visible(node,staining>.15);
      }
      if(lens&&cut.scale!==previousZoom){
        previousZoom=cut.scale;
        for(const node of cores)node.setAttribute('transform',`scale(${cut.scale})`);
        const x=format(62*cut.scale),y=format(53*cut.scale);
        for(const [line,point] of leaders){
          line.setAttribute('d',`M${x} ${y}L112 112H151`);
          point.setAttribute('cx',x);
          point.setAttribute('cy',y);
        }
      }
      const title=lens?'Lát cắt · '+cut.name:'Theo dõi nước màu';
      if(titleNode.textContent!==title)titleNode.textContent=title;
      if(timeNode.textContent!==clock)timeNode.textContent=clock;
    };
  };
})();
