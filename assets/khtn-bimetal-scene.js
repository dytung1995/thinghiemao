(() => {
  'use strict';

  const gradient=(id,stops,vertical=false)=>`<linearGradient id="bb-${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">
    ${stops.map(([offset,color,opacity=1])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}
  </linearGradient>`;
  const label=(x,y,value,size=17,fill='#294e60',anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}"
    font-size="${size}" font-weight="700" fill="${fill}">${value}</text>`;
  const cable=(d,color,shine)=>`<path d="${d}" stroke="#294558" stroke-width="9" opacity=".19" transform="translate(1 3)"/>
    <path d="${d}" stroke="#263a4b" stroke-width="6.8"/><path d="${d}" stroke="${color}" stroke-width="4.8"/>
    <path d="${d}" stroke="${shine}" stroke-width="1.4" transform="translate(-.7 -1)" opacity=".63"/>`;

  function terminal(x,y,color){
    return `<g transform="translate(${x} ${y})"><ellipse cy="2" rx="12" ry="5.5" fill="#192d3b" opacity=".35"/>
      <path d="M-8 0V-12H8V0Q0 5-8 0Z" fill="${color}" stroke="#39515f" stroke-width="1.2"/>
      <ellipse cy="-12" rx="8" ry="4" fill="${color}" stroke="#bdd0d3" stroke-width="1.1"/>
      <ellipse cy="-12" rx="3.8" ry="2.2" fill="#142b37"/></g>`;
  }

  function burner(id,x,y){
    return `<g transform="translate(${x} ${y})">
      <ellipse cy="28" rx="80" ry="17" fill="url(#bb-shadow)"/>
      <path d="M-28-10H28L54 17Q58 32 0 33Q-58 32-54 17Z" fill="url(#bb-burner)" stroke="#3e806d" stroke-width="2"/>
      <ellipse cy="16" rx="47" ry="10.5" fill="#b2d9c2" fill-opacity=".46"/>
      <ellipse cy="-10" rx="28" ry="7" fill="#b7dcca" stroke="#649a83" stroke-width="1.5"/>
      <path d="M-10-10V-21Q0-26 10-21V-10Q0-4-10-10Z" fill="url(#bb-steel)" stroke="#6d8c94" stroke-width="1.5"/>
      <path d="M0-20V-36" stroke="#283945" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M-40 15Q-27 25-6 25" fill="none" stroke="#e9fff3" stroke-width="2.2" opacity=".65"/>
      <g id="bb-flame-${id}" opacity="0">
        <ellipse cy="-61" rx="50" ry="65" fill="url(#bb-warm-glow)"/>
        <g class="bb-flame-body">
          <path d="M0-27C-25-29-20-47-13-59C-6-70-5-88 3-104C3-80 22-72 24-50C25-35 13-25 0-27Z"
            fill="url(#bb-flame-fill)" stroke="#d77835" stroke-width="1.25"/>
          <path d="M1-29C-10-31-9-42-3-53Q3-65 2-69C7-55 14-50 12-40Q10-30 1-29Z" fill="#fff6b1"/>
          <path d="M-7-30Q0-37 7-30L0-27Z" fill="#80b4fc" opacity=".83"/>
        </g>
      </g>
      ${label(0,55,'Đèn cồn',16,'#355f60')}
    </g>`;
  }

  function clamp(x,y){
    return `<g transform="translate(${x} ${y})">
      <ellipse cx="-12" cy="42" rx="86" ry="17" fill="url(#bb-shadow)"/>
      <path d="M-70 36L-49 20H28L47 36V46H-70Z" fill="url(#bb-base)" stroke="#435f70" stroke-width="1.45"/>
      <path d="M-45 20V-22Q-45-28-38-28H18Q25-28 25-21V23Z" fill="url(#bb-clamp)" stroke="#426272" stroke-width="1.9"/>
      <path d="M-44-13H24M-44 12H24" stroke="#e6f5fa" stroke-width="1.6" opacity=".47"/>
      <circle cx="-28" cy="-15" r="4.6" fill="url(#bb-steel)" stroke="#3b5967" stroke-width="1.15"/>
      <circle cx="9" cy="-15" r="4.6" fill="url(#bb-steel)" stroke="#3b5967" stroke-width="1.15"/>
      <path d="M-30-15H-26M7-15H11" stroke="#59717c" stroke-width="1.2"/>
    </g>`;
  }

  function strip(id){
    return `<g fill="none" stroke-linecap="round">
      <path id="bb-strip-shadow-${id}" stroke="#466676" stroke-opacity=".29" stroke-width="15" transform="translate(0 3)"/>
      <path id="bb-steel-${id}" stroke="url(#bb-steel)" stroke-width="7" transform="translate(0 3.5)"/>
      <path id="bb-copper-${id}" stroke="url(#bb-copper)" stroke-width="7" transform="translate(0 -3.5)"/>
      <path id="bb-strip-light-${id}" stroke="#ffe4b6" stroke-opacity=".79" stroke-width="1.65" transform="translate(0 -5.5)"/>
    </g>`;
  }

  window.makeBimetalScene=scene=>{
    scene.innerHTML=`<defs>
      ${gradient('wall',[[0,'#f8fcfb'],[1,'#dfecef']],true)}
      ${gradient('bench',[[0,'#d8e8ea'],[1,'#b5cdda']],true)}
      ${gradient('clamp',[[0,'#294451'],[.49,'#6f96a4'],[.69,'#4a7182'],[1,'#35596d']])}
      ${gradient('base',[[0,'#69889a'],[.42,'#435f74'],[1,'#243d54']],true)}
      ${gradient('steel',[[0,'#5a8095'],[.23,'#7ea7bc'],[.47,'#c0dae6'],[.76,'#86afb9'],[1,'#537a8d']])}
      ${gradient('copper',[[0,'#a96b3d'],[.22,'#ce9356'],[.43,'#f2c781'],[.66,'#d89954'],[1,'#a86537']])}
      ${gradient('burner',[[0,'#3c846d'],[.22,'#90c8ab'],[.47,'#a3d2b6'],[.69,'#6faa92'],[1,'#397965']])}
      ${gradient('flame-fill',[[0,'#fff1a0'],[.65,'#ffbc64'],[1,'#e47430']],true)}
      ${gradient('battery',[[0,'#164e74'],[.21,'#2374a0'],[.38,'#57a6cb'],[.57,'#4e9ec3'],[1,'#1b5073']])}
      ${gradient('bulb-glass',[[0,'#627582',.88],[.38,'#e3ecec',.69],[.65,'#cad9da',.55],[1,'#607c87',.69]])}
      <radialGradient id="bb-shadow"><stop stop-color="#33566b" stop-opacity=".53"/><stop offset="1" stop-color="#33566b" stop-opacity="0"/></radialGradient>
      <radialGradient id="bb-light"><stop stop-color="#fff" stop-opacity=".89"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="bb-warm-glow"><stop stop-color="#ffd092" stop-opacity=".72"/><stop offset="1" stop-color="#ffa35a" stop-opacity="0"/></radialGradient>
      <radialGradient id="bb-red-halo"><stop stop-color="#f61739" stop-opacity=".71"/><stop offset="1" stop-color="#ff1740" stop-opacity="0"/></radialGradient>
      <radialGradient id="bb-bulb-red" cx=".43" cy=".38" r=".65"><stop stop-color="#ffaba4"/><stop offset=".5" stop-color="#fb4951"/><stop offset=".94" stop-color="#bc2039"/></radialGradient>
      <pattern id="bb-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#c5dce1" stroke-opacity=".62"/></pattern>
    </defs><g font-family="system-ui,sans-serif">
      <rect width="1000" height="590" fill="url(#bb-wall)"/>
      <rect width="1000" height="515" fill="url(#bb-grid)"/>
      <ellipse cx="436" cy="192" rx="546" ry="262" fill="url(#bb-light)"/>
      <path d="M0 507H1000V590H0Z" fill="url(#bb-bench)"/>
      <ellipse cx="537" cy="530" rx="400" ry="39" fill="url(#bb-shadow)" opacity=".45"/>

      <g id="bb-circuit">
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          ${cable('M148 130C148 49 290 58 395 57H480Q584 58 600 121C619 174 581 193 613 235','#bf4c44','#f38c77')}
          ${cable('M253 130C328 104 359 144 353 198L338 315Q332 352 303 366','#39647e','#8fb8cd')}
          ${cable('M811 235C909 212 925 266 893 306C864 341 801 324 752 353','#39647e','#8fb8cd')}
        </g>
        <ellipse cx="202" cy="301" rx="128" ry="26" fill="url(#bb-shadow)"/>
        <path d="M113 143H286V277Q285 296 268 299H131Q112 298 113 275Z" fill="url(#bb-battery)" stroke="#316886" stroke-width="1.85"/>
        <path d="M113 145Q114 128 139 126H263Q283 127 286 145L270 159H128Z" fill="url(#bb-steel)" stroke="#88a9b4" stroke-width="1.35"/>
        <path d="M126 165V274Q126 285 139 286" fill="none" stroke="#99d2e2" stroke-width="2.75" opacity=".62"/>
        ${terminal(148,143,'#c45147')}${terminal(253,143,'#486f89')}
        ${label(147,180,'+',23,'#ffe9d4')}${label(253,180,'−',23,'#ebf6fd')}
        <rect x="162" y="196" width="75" height="57" rx="10" fill="#deeff5" fill-opacity=".94" stroke="#85b6c7"/>
        ${label(200,223,'Pin',19)}${label(200,244,'3 V',14,'#467185')}

        <ellipse cx="714" cy="258" rx="143" ry="24" fill="url(#bb-shadow)"/>
        <path d="M581 236L599 219H823L847 235V260H582Z" fill="url(#bb-base)" stroke="#3c5e70" stroke-width="1.6"/>
        <path d="M582 236H847" stroke="#90b5c2" stroke-width="1.8" opacity=".54"/>
        <path d="M678 220V194H743V220Q709 230 678 220Z" fill="url(#bb-steel)" stroke="#4d6d77" stroke-width="1.6"/>
        <path d="M684 203H737M684 209H737M684 215H737" stroke="#496f83" stroke-width="1.6" opacity=".74"/>
        <path d="M689 194C686 170 655 157 654 125C653 92 678 71 711 71C742 71 767 92 767 125C767 156 740 169 734 194Z"
          fill="url(#bb-bulb-glass)" stroke="#658695" stroke-width="2.15"/>
        <g id="bb-bulb-on">
          <ellipse cx="710" cy="125" rx="101" ry="99" fill="url(#bb-red-halo)"/>
          <path d="M689 194C686 170 655 157 654 125C653 92 678 71 711 71C742 71 767 92 767 125C767 156 740 169 734 194Z"
            fill="url(#bb-bulb-red)" stroke="#bd5263" stroke-width="1.65"/>
        </g>
        <path d="M697 184L695 139l7-8 5 10 6-10 6 10 7-8-5 51" fill="none" stroke="#ffede5" stroke-opacity=".82" stroke-width="2.45" stroke-linecap="round"/>
        <path d="M671 116Q677 92 702 87M748 110q6 9 6 20" fill="none" stroke="#fff" stroke-opacity=".83" stroke-width="4.25" stroke-linecap="round"/>
        ${terminal(613,248,'#bd514b')}${terminal(811,248,'#466e8a')}
        ${label(713,288,'Đèn báo',17)}

        <path d="M735 371V352Q736 345 744 345H773" fill="none" stroke="#5b8190" stroke-width="8" stroke-linecap="round"/>
        ${terminal(752,365,'#3b677f')}
        <rect x="724" y="372" width="29" height="12" rx="4" fill="url(#bb-copper)" stroke="#8b623e" stroke-width="1.4"/>
        ${label(781,379,'K',21,'#2a5669')}
        ${strip('circuit')}
        <path id="bb-gap" fill="none" stroke="#688b9d" stroke-width="1.8" stroke-dasharray="5 4"/>
        ${clamp(303,391)}${terminal(303,378,'#416d88')}
        ${label(491,374,'Băng kép đồng–thép',16)}
        ${burner('circuit',521,526)}
      </g>

      <g id="bb-observation" visibility="hidden">
        <rect x="265" y="105" width="214" height="42" rx="10" fill="#fff4df" stroke="#d9ae75"/>
        ${label(372,131,'Đồng · nở dài nhiều hơn',16,'#80502d')}
        <path d="M372 147V244L346 278" fill="none" stroke="#bc935e" stroke-width="1.7"/>
        <path id="bb-reference" d="M240 285H858" fill="none" stroke="#849fa8" stroke-width="1.45" stroke-dasharray="6 5" opacity="0"/>
        ${strip('observation')}${clamp(240,285)}
        <path d="M372 360V326L365 292" fill="none" stroke="#75a3b5" stroke-width="1.7"/>
        <rect x="265" y="360" width="214" height="42" rx="10" fill="#eaf5f8" stroke="#9dbfc9"/>
        ${label(372,386,'Thép · nở dài ít hơn',16,'#355e70')}
        <path id="bb-deflection-mark" fill="none" stroke="#648d9a" stroke-width="1.7" stroke-dasharray="5 4"/>
        <path id="bb-tip-arrow" fill="none" stroke="#23667a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        ${burner('observation',521,526)}
      </g>
    </g>`;

    const get=id=>scene.querySelector('#bb-'+id);
    const circuit=get('circuit'), observation=get('observation'), bulb=get('bulb-on'), gap=get('gap');
    const reference=get('reference'), deflectionMark=get('deflection-mark'), arrow=get('tip-arrow');
    const flames=[get('flame-circuit'),get('flame-observation')];
    const bands=['circuit','observation'].map(id=>['strip-shadow','steel','copper','strip-light'].map(band=>get(band+'-'+id)));
    let lastMode, lastHeating, lastClosed;
    return ({application,heating,closed,displacement})=>{
      if(application!==lastMode){
        circuit.setAttribute('visibility',application?'visible':'hidden');
        observation.setAttribute('visibility',application?'hidden':'visible');
        lastMode=application;
      }
      if(heating!==lastHeating){
        flames.forEach(flame=>flame.setAttribute('opacity',heating?1:0));
        lastHeating=heating;
      }
      if(closed!==lastClosed){
        bulb.setAttribute('opacity',closed?1:0);
        lastClosed=closed;
      }
      const bend=displacement*9.6;
      const [x,y,endX,endY]=application?[303,391,738,391+bend]:[240,285,803,285+bend];
      const shape=`M${x} ${y}C${x+135} ${y} ${endX-172} ${y+bend*.15} ${endX} ${endY}`;
      bands[application?0:1].forEach(band=>band.setAttribute('d',shape));
      if(application){
        gap.setAttribute('d',displacement>.25?`M746 387H763V${endY-7}H746`:'');
      }else{
        reference.setAttribute('opacity',displacement>.1?.84:0);
        deflectionMark.setAttribute('d',displacement>.18?`M${endX+4} ${endY}H855`:'');
        arrow.setAttribute('d',displacement>1?`M846 ${y}V${endY}m-5 -6l5 6 5-6`:'');
      }
    };
  };
})();
