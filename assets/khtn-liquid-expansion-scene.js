(() => {
  'use strict';

  const flask='M-32 345H32V375Q32 385 47 410L77 469Q85 488 69 497Q0 514-69 497Q-85 488-77 469L-47 410Q-32 385-32 375Z';
  const zero=303, scale=11;
  const gradient=(name,stops,vertical=false)=>`<linearGradient id="lx-${name}" x2="${vertical?0:1}" y2="${vertical?1:0}">
    ${stops.map(([offset,color,opacity=1])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}
  </linearGradient>`;

  function apparatus(id,x,label,accent){
    return `<g transform="translate(${x} 0)">
      <rect x="24" y="71" width="56" height="249" rx="8" fill="#f5fbfc" stroke="#c7dce3"/>
      ${Array.from({length:21},(_,i)=>`<path d="M27 ${zero-i*scale}h${i%5===0?15:8}" stroke="#638a9c" stroke-width="${i%5===0?1.5:1}"/>
        ${i%5===0?`<text x="48" y="${zero-i*scale+4.5}" fill="#426b80" font-size="13" font-weight="680">${i}</text>`:''}`).join('')}
      <text x="48" y="313" transform="translate(15 0)" fill="#648391" font-size="11">cm</text>
      <path d="M-10 75V348Q0 354 10 348V75Z" fill="url(#lx-tube)" stroke="#9bbdc8" stroke-width="1.5"/>
      <ellipse cx="0" cy="74" rx="10" ry="3.4" fill="#e2f4fa" stroke="#9bbdc8" stroke-width="1.2"/>
      <path d="M-7 81V347" stroke="#f9ffff" stroke-opacity=".8" stroke-width="1.7"/>
      <path id="lx-column-${id}" fill="${accent}" fill-opacity=".82"/>
      <ellipse id="lx-liquid-line-${id}" cx="0" rx="5.5" ry="2" fill="${accent}"/>
      <g class="lx-reference" visibility="hidden"><path d="M-15 ${zero}H22" stroke="#b64247" stroke-dasharray="5 3" stroke-width="2"/>
        <circle cx="-16" cy="${zero}" r="3" fill="#bc4549"/></g>
      <path d="${flask}" fill="url(#lx-${id})" stroke="#7fa5b6" stroke-width="2.2"/>
      <path d="${flask}" fill="url(#lx-glass)"/>
      <path d="M-27 372Q-27 387-42 411L-68 464Q-74 478-64 487M32 391L59 439" fill="none" stroke="#fff" stroke-opacity=".78" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M40 423h12M47 438h13M55 452h12M61 465h10" fill="none" stroke="#f4faff" stroke-opacity=".61" stroke-width="1.8"/>
      <ellipse cx="0" cy="487" rx="64" ry="10" fill="none" stroke="#d6f5fc" stroke-opacity=".54" stroke-width="2"/>
      <path d="M-36 333H36L31 361Q0 371-31 361Z" fill="url(#lx-cork)" stroke="#a18b68" stroke-width="1.5"/>
      <ellipse cx="0" cy="333" rx="36" ry="9" fill="#e8d9b6" stroke="#b29c76" stroke-width="1.6"/>
      <ellipse cx="0" cy="333" rx="11" ry="4" fill="#98835e"/>
      <path d="M-10 317H10V332Q0 339-10 332Z" fill="url(#lx-tube)" stroke="#98bac5" stroke-width="1.3"/>
      <path d="M-5 318H5V332Q0 334-5 332Z" fill="${accent}" fill-opacity=".74"/>
      <rect x="-34" y="395" width="68" height="28" rx="8" fill="#f7fbf9" fill-opacity=".94" stroke="#b4cfd2"/>
      <text x="0" y="414" text-anchor="middle" fill="#294d5a" font-size="16" font-weight="750">${label}</text>
    </g>`;
  }

  window.makeLiquidExpansionScene=scene=>{
    scene.innerHTML=`<defs>
      ${gradient('wall',[[0,'#f6faf9'],[1,'#dcebef']],true)}
      ${gradient('bench',[[0,'#d6e7eb'],[1,'#acc9d6']],true)}
      ${gradient('rim',[[0,'#729eaf'],[.22,'#def6fa'],[.62,'#a1c8d2'],[1,'#739cb1']])}
      ${gradient('glass',[[0,'#628c9c',.32],[.1,'#e9fcff',.62],[.22,'#fff',.05],[.81,'#fff',.07],[.92,'#e9faff',.51],[1,'#608c9f',.42]])}
      ${gradient('tray',[[0,'#edfaff',.4],[.43,'#b6deea',.17],[1,'#b4d9e7',.66]],true)}
      ${gradient('bath',[[0,'#8cdae6',.33],[.5,'#67b8cf',.36],[1,'#5197b6',.59]],true)}
      ${gradient('tube',[[0,'#92b5c6',.3],[.2,'#fff',.82],[.48,'#e2f8fc',.76],[.8,'#dcf5fb',.52],[1,'#779fb3',.46]])}
      ${gradient('cork',[[0,'#937d53'],[.17,'#b9a479'],[.54,'#eee3c1'],[.83,'#c0ac86'],[1,'#877451']])}
      ${gradient('alcohol',[[0,'#b44f62',.72],[.45,'#d97c88',.63],[1,'#9d4257',.83]])}
      ${gradient('water',[[0,'#a3c9d8',.64],[.46,'#e1f5fa',.66],[1,'#8fb5c9',.68]])}
      ${gradient('oil',[[0,'#bf8220',.81],[.46,'#efb345',.67],[1,'#a7661c',.87]])}
      <radialGradient id="lx-shadow"><stop stop-color="#385971" stop-opacity=".43"/><stop offset="1" stop-color="#385971" stop-opacity="0"/></radialGradient>
      <radialGradient id="lx-light"><stop stop-color="#feffff" stop-opacity=".9"/><stop offset="1" stop-color="#feffff" stop-opacity="0"/></radialGradient>
      <pattern id="lx-grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0V27" fill="none" stroke="#c9dde1" stroke-opacity=".55"/></pattern>
    </defs><g font-family="system-ui,sans-serif">
      <rect width="1050" height="590" fill="url(#lx-wall)"/>
      <rect width="1050" height="510" fill="url(#lx-grid)"/>
      <ellipse cx="480" cy="174" rx="470" ry="242" fill="url(#lx-light)"/>
      <path d="M0 503H1050V590H0Z" fill="url(#lx-bench)"/>
      <ellipse cx="525" cy="531" rx="484" ry="44" fill="url(#lx-shadow)"/>
      <path d="M105 436Q106 416 150 407H900Q944 416 945 436L929 523Q915 545 880 548H170Q135 545 122 523Z"
        fill="url(#lx-tray)" stroke="#91b6c6" stroke-width="2.6"/>
      <path d="M112 431Q112 411 150 409H900Q937 411 938 431" stroke="url(#lx-rim)" stroke-width="5" fill="none"/>
      <g id="lx-bath-back" opacity="0">
        <path d="M119 475L134 458Q158 447 190 447H860Q893 447 917 458L931 475L918 517H132Z" fill="url(#lx-bath)"/>
        <path d="M135 459Q164 446 198 448H852Q885 447 916 459" fill="none" stroke="#68b3c5" stroke-width="2"/>
      </g>
      ${apparatus('alcohol',252,'Rượu','#b1455b')}
      ${apparatus('water',525,'Nước','#4786a4')}
      ${apparatus('oil',798,'Dầu','#c87918')}
      <g id="lx-bath-front" opacity="0">
        <path d="M115 473Q138 491 181 492H871Q912 491 936 473L923 518Q909 540 878 541H173Q142 540 128 518Z" fill="url(#lx-bath)"/>
        <path d="M117 473Q142 490 182 491H868Q907 490 934 473" fill="none" stroke="#83cadb" stroke-width="2.5"/>
        <path d="M160 509q59 8 126 0M745 510q64 9 141-3" fill="none" stroke="#dbf8fa" stroke-opacity=".7" stroke-width="2.5"/>
      </g>
      <path d="M105 437Q111 462 166 468H884Q938 462 945 437" fill="none" stroke="url(#lx-rim)" stroke-width="4.2"/>
      <path d="M126 509Q138 538 171 542H879Q912 538 925 509" fill="none" stroke="#e4f8fb" stroke-opacity=".78" stroke-width="2.5"/>
      <g id="lx-pour" opacity="0" transform="translate(145 369)">
        <path d="M-51-12H-23Q-18-7-17-1C-14 22-2 34 5 56H-5C-12 35-30 23-31 7Q-34-3-51-4Z"
          fill="#82c9df" stroke="#6bacbf" fill-opacity=".65" stroke-width="1.5"/>
        <path d="M-100-61L-47-23L-21-13L-53 8L-112-47Z" fill="url(#lx-glass)" stroke="#8fb1c4" stroke-width="2"/>
        <path d="M-102-49L-47-20L-26-13L-54 4L-107-43Z" fill="#91d2e3" fill-opacity=".62"/>
      </g>
      <rect x="403" y="544" width="244" height="32" rx="10" fill="#f1fafb" stroke="#aecbd5"/>
      <text id="lx-bath-label" x="525" y="565" text-anchor="middle" fill="#315c70" font-size="16" font-weight="750"></text>
    </g>`;

    const labels=[...scene.querySelectorAll('.lx-reference')];
    const columns=['alcohol','water','oil'].map(id=>[scene.querySelector('#lx-column-'+id),scene.querySelector('#lx-liquid-line-'+id)]);
    const bathBack=scene.querySelector('#lx-bath-back'), bathFront=scene.querySelector('#lx-bath-front');
    const pour=scene.querySelector('#lx-pour'), bathLabel=scene.querySelector('#lx-bath-label');
    return ({heights,marked,filled,pouring,bath})=>{
      columns.forEach(([column,line],index)=>{
        const y=(zero-heights[index]*scale).toFixed(2);
        column.setAttribute('d',`M-5.5 ${y}H5.5V319H-5.5Z`);
        line.setAttribute('cy',y);
      });
      labels.forEach(mark=>mark.setAttribute('visibility',marked?'visible':'hidden'));
      bathBack.setAttribute('opacity',filled);
      bathFront.setAttribute('opacity',filled);
      pour.setAttribute('opacity',pouring);
      if(bathLabel.textContent!==bath)bathLabel.textContent=bath;
    };
  };
})();
