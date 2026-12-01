(() => {
  'use strict';

  const gradient=(id,stops,attrs='')=>`<linearGradient id="hyd-${id}" ${attrs}>${stops.map(([at,color,opacity=1])=>
    `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
  const label=(x,y,text,size,color='#31565c',anchor='middle')=>
    `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-family="system-ui,sans-serif"
      font-size="${size}" font-weight="720">${text}</text>`;
  const neat=value=>Number(value.toFixed(2));
  const info={
    a:{x:279,name:'Hộp A',condition:'Mùn cưa tưới đều',accent:'#175e58',chip:'#ddf3e9'},
    b:{x:841,name:'Hộp B',condition:'Nguồn nước ở một bên',accent:'#71532e',chip:'#f7ebd2'}
  };

  function leaflet(x,y,angle,scale,hue){
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
      <path d="M0 0C-26 -3-55 -28-67 -52C-51 -56-46 -68-20 -58C8 -48 21 -20 0 0Z"
        fill="#244931" opacity=".2" transform="translate(2 3)"/>
      <path d="M0 0C-26 -3-55 -28-67 -52C-51 -56-46 -68-20 -58C8 -48 21 -20 0 0Z"
        fill="url(#hyd-leaf-${hue})" stroke="#4c7640" stroke-width="1.1"/>
      <path d="M-2 -2Q-23 -35-64 -52" fill="none" stroke="#dfecac" stroke-width="2.15" opacity=".86"/>
      <path d="M-17 -19Q-18 -34-10 -43M-31 -32Q-48 -34-56 -42M-45 -41q-2 -11 4 -15M-24 -25q-10 -1-23 -12"
        fill="none" stroke="#dcf2b1" stroke-width="1.1" stroke-linecap="round" opacity=".72"/>
      <path d="M-58 -52q20 -7 37 3" fill="none" stroke="#f7f7b6" stroke-width="2.9" stroke-linecap="round" opacity=".46"/>
    </g>`;
  }

  function rootsAndPlant(key){
    return `<g id="hyd-plant-${key}">
      <g id="hyd-shoot-${key}">
        <path d="M-65 353C-69 306-62 266-65 229Q-64 192-53 171"
          fill="none" stroke="#648746" stroke-width="8.7" stroke-linecap="round"/>
        <path d="M-66 352C-71 307-65 266-67 227Q-65 192-54 171"
          fill="none" stroke="url(#hyd-stem)" stroke-width="4.8" stroke-linecap="round"/>
        <path d="M-66 231Q-94 214-112 204M-65 228Q-41 213-3 211M-61 200Q-47 184-36 176"
          fill="none" stroke="#789b45" stroke-width="4" stroke-linecap="round"/>
        ${leaflet(-106,207,-24,.99,0)}
        ${leaflet(-9,215,104,.98,1)}
        ${leaflet(-57,194,21,.59,2)}
        ${leaflet(-37,176,83,.54,0)}
        ${leaflet(-53,171,19,.44,1)}
      </g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path id="hyd-root-shadow-${key}" stroke="#644c37" stroke-opacity=".59" stroke-width="8"/>
        <path id="hyd-root-${key}" stroke="url(#hyd-root-flesh)" stroke-width="5.5"/>
        <path id="hyd-branch-shadow-${key}" stroke="#70563c" stroke-opacity=".61" stroke-width="3.8"/>
        <path id="hyd-branches-${key}" stroke="#f7e3af" stroke-width="2.1"/>
        <path id="hyd-hairs-${key}" stroke="#f8dfab" stroke-opacity=".81" stroke-width=".96"/>
      </g>
    </g>`;
  }

  function cup(){
    return `<g transform="translate(128 0)">
      <ellipse cx="2" cy="531" rx="61" ry="20" fill="url(#hyd-contact)"/>
      <path d="M-47 341L-31 503Q-27 516 0 518Q27 516 31 503L47 341Z"
        fill="url(#hyd-paper)" stroke="#8f816e" stroke-width="2"/>
      <g clip-path="url(#hyd-cup)">
        <path id="hyd-water" fill="url(#hyd-water-fill)"/>
        <ellipse id="hyd-water-rim" rx="40" ry="8" fill="#baf2ec" stroke="#69afb0" stroke-width="1.2"/>
        <path d="M-31 354V501M23 367L17 505" fill="none" stroke="#f6fcf3" opacity=".39" stroke-width="3"/>
      </g>
      <ellipse cy="342" rx="47" ry="11.3" fill="#f2e3c6" fill-opacity=".76" stroke="#a99c86" stroke-width="2"/>
      <path d="M-45 343Q-1 360 45 343M-31 505Q0 519 31 505" fill="none" stroke="#fff5d6" opacity=".91" stroke-width="2.8"/>
      <path d="M-41 354L-28 501M40 356L28 500" fill="none" stroke="#b9a890" opacity=".67" stroke-width="1.75"/>
      <path d="M17 336L42 282H80" fill="none" stroke="#56737a" stroke-width="1.5"/>
      ${label(79,273,'Cốc giấy',16,'#375c64','end')}
      ${label(79,292,'thấm nước',16,'#375c64','end')}
    </g>`;
  }

  function card(key,x){
    const item=info[key];
    return `<g transform="translate(${x} 616)">
      <rect x="-202" y="-24" width="404" height="45" rx="11" fill="#fbfffa" stroke="#b8cfcb" stroke-width="1.2"/>
      <rect x="-190" y="-15" width="80" height="27" rx="8" fill="${item.chip}"/>
      ${label(-150,5,item.name,17,item.accent)}
      ${label(-98,5,item.condition,17,'#3a555a','start')}
    </g>`;
  }

  function perBox(key){
    const item=info[key];
    return `<g transform="translate(${item.x} 0)">
      <ellipse cx="0" cy="552" rx="251" ry="41" fill="url(#hyd-contact)"/>
      <path d="M-223 349L-194 319H244L222 349Z" fill="#dcebe6" stroke="#90ada8" stroke-width="1.75"/>
      <path d="M222 349L244 319V515L222 545Z" fill="url(#hyd-glass-side)" stroke="#86a5a8" stroke-width="1.9"/>
      <rect x="-221" y="349" width="443" height="194" rx="8" fill="url(#hyd-glass-back)" stroke="#7fa4aa" stroke-width="2.1"/>
      <g id="hyd-bedding-${key}">
        <path d="M-217 351L-188 326H237L216 351Z" fill="url(#hyd-surface)" stroke="#99774e" stroke-width="1.45"/>
        <path d="M-211 352H214V528Q212 535 204 535H-204Q-214 535-214 528Z" fill="url(#hyd-sawdust)"/>
        <path d="M-211 352H214V528Q212 535 204 535H-204Q-214 535-214 528Z" fill="url(#hyd-fibre)" opacity=".79"/>
        <path d="M-211 351q62 6 110 0t112 0t106 0t94 0" fill="none" stroke="#f5d79f" opacity=".72" stroke-width="2.1"/>
        <g clip-path="url(#hyd-bed)">
          ${key==='a'?'<rect id="hyd-moist-a" x="-214" y="350" width="428" height="185" fill="url(#hyd-a-water)" opacity="0"/>':
          '<ellipse id="hyd-moist-b" cx="132" cy="434" rx="20" ry="26" fill="url(#hyd-b-water)" opacity="0"/>'}
        </g>
      </g>
      <path d="M-212 360V525Q-212 534-203 534H196M217 363V525L240 509"
        fill="none" stroke="#f5fffb" opacity=".62" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M-221 348H222M-222 356H221" stroke="#ebf8f2" stroke-opacity=".68" stroke-width="2.1"/>
      ${key==='b'?cup():
        `<g id="hyd-sprinkle" fill="none" stroke="#369aba" stroke-width="2.9" stroke-linecap="round" opacity="0">
          ${[-161,-125,-89,-53,-17,19,55,91,127,163].map((x,i)=>`<path d="M${x} ${309+(i%3)*7}l-5 11"/>`).join('')}
        </g>`}
      ${rootsAndPlant(key)}
      <text id="hyd-condition-${key}" x="0" y="575" text-anchor="middle" fill="${item.accent}" font-family="system-ui,sans-serif"
        font-size="16" font-weight="700"></text>
    </g>`;
  }

  function bezierPoint(points,t){
    const [a,b,c,d]=points,s=1-t;
    const pos=i=>s*s*s*a[i]+3*s*s*t*b[i]+3*s*t*t*c[i]+t*t*t*d[i];
    return [pos(0),pos(1)];
  }
  const point=(x,y)=>neat(x)+' '+neat(y);

  window.makeRootHydrotropismScene=scene=>{
    const leaves=[['#c2d589','#7fab58','#507e43'],['#b6d47b','#76a852','#3b7149'],['#ccda8c','#8cb35b','#557f45']];
    scene.innerHTML=`
      <defs>
        ${gradient('ambient',[[0,'#e0f0f0'],[.42,'#f7faf3'],[1,'#d4e7df']],'x2="0" y2="1"')}
        ${gradient('desk',[[0,'#e7f0e8'],[.6,'#d9e8df'],[1,'#b6d1c7']],'x2="0" y2="1"')}
        ${gradient('glass-back',[[0,'#adcac7',.48],[.21,'#f7fffb',.62],[.65,'#c9e0dc',.28],[1,'#78aca8',.42]])}
        ${gradient('glass-side',[[0,'#a2c2bd',.42],[.72,'#d6e9e3',.57],[1,'#84b4b7',.61]])}
        ${gradient('surface',[[0,'#b88e62'],[.4,'#e4c18b'],[1,'#d2ab76']],'x2="0" y2="1"')}
        ${gradient('sawdust',[[0,'#c4a374'],[.43,'#b49166'],[1,'#927552']],'x2="0" y2="1"')}
        ${gradient('a-water',[[0,'#694e3b',.44],[1,'#68503f',.26]],'x2="0" y2="1"')}
        ${gradient('paper',[[0,'#b8aa95'],[.2,'#f6ecd8'],[.61,'#faf4e5'],[1,'#cabea5']])}
        ${gradient('water-fill',[[0,'#c3f9eb',.72],[.52,'#81d0d4',.83],[1,'#568da4',.87]],'x2="0" y2="1"')}
        ${gradient('stem',[[0,'#6d944f'],[.4,'#bed784'],[1,'#8daf51']])}
        ${gradient('root-flesh',[[0,'#ffecc0'],[.47,'#fff1c8'],[1,'#e5b783']],'x2=".4" y2="1"')}
        ${leaves.map(([a,b,c],i)=>gradient('leaf-'+i,[[0,a],[.48,b],[1,c]],'x2=".87" y2="1"')).join('')}
        <pattern id="hyd-fibre" width="34" height="29" patternUnits="userSpaceOnUse">
          <path d="M1 7l7 -3m9 11 9 3m-23 7 9 -4m15 -14 5 -2" fill="none" stroke="#765837" stroke-opacity=".39" stroke-width="1.24"/>
          <path d="M11 3l4 2m3 20 5 2m2 -14 5 -2m-27 4 7 2" fill="none" stroke="#f4d392" stroke-opacity=".61" stroke-width="1.4"/>
          <ellipse cx="12" cy="13" rx="2.3" ry="1.2" fill="#966e46" opacity=".52"/>
        </pattern>
        <radialGradient id="hyd-contact"><stop stop-color="#355f55" stop-opacity=".38"/><stop offset="1" stop-color="#355f55" stop-opacity="0"/></radialGradient>
        <radialGradient id="hyd-light"><stop stop-color="#fffdf0" stop-opacity=".86"/><stop offset="1" stop-color="#fffdf0" stop-opacity="0"/></radialGradient>
        <radialGradient id="hyd-b-water"><stop stop-color="#554736" stop-opacity=".75"/><stop offset=".55" stop-color="#6d543e" stop-opacity=".66"/><stop offset="1" stop-color="#6d543e" stop-opacity="0"/></radialGradient>
        <clipPath id="hyd-bed"><path d="M-214 351H214V535H-214Z"/></clipPath>
        <clipPath id="hyd-cup"><path d="M-43 347L-30 503Q-26 512 0 514Q26 512 30 503L43 347Z"/></clipPath>
      </defs>
      <rect width="1120" height="662" fill="url(#hyd-ambient)"/>
      <ellipse cx="439" cy="140" rx="700" ry="348" fill="url(#hyd-light)"/>
      <path d="M0 509H1120V662H0Z" fill="url(#hyd-desk)" stroke="#d1e3d9"/>
      ${perBox('a')}${perBox('b')}
      <rect x="422" y="24" width="276" height="58" rx="14" fill="#f9fef9" stroke="#b9d1cc" stroke-width="1.3"/>
      <text id="hyd-stage" x="560" y="48" text-anchor="middle" fill="#22505a" font-family="system-ui,sans-serif"
        font-size="17" font-weight="750"></text>
      <text id="hyd-time" x="560" y="68" text-anchor="middle" fill="#486e75" font-family="system-ui,sans-serif"
        font-size="14" font-weight="660"></text>
      ${card('a',279)}${card('b',841)}
    `;
    const nodes=new Map([...scene.querySelectorAll('[id]')].map(node=>[node.id,node]));
    const el=id=>nodes.get('hyd-'+id);
    const attr=(id,key,value)=>el(id).setAttribute(key,value);
    const write=(id,text)=>{if(el(id).textContent!==text)el(id).textContent=text;};
    let lastGrowth,lastLift;

    function rootGeometry(key,g){
      const toward=key==='b'?g**1.55:0;
      const points=key==='a'?
        [[-65,351],[-70,374+34*g],[-64,389+74*g],[-65+3*g,401+111*g]]:
        [[-65,351],[-70,371+37*g],[-70+77*toward,390+78*g],[-65+130*toward,401+78*g]];
      const primary='M'+point(...points[0])+'C'+points.slice(1).map(([x,y])=>point(x,y)).join(' ');
      const branches=[],hairs=[];
      for(const [i,t] of [.23,.32,.43,.53,.66,.76,.85].entries()){
        const [x,y]=bezierPoint(points,t);
        const direction=i%2===0?-1:1;
        const length=(11+(i%4)*3+g*(17-i*.8))*(direction===1&&key==='b'?1+g*.24:1);
        const endX=x+length*direction,endY=y+10+g*12+i%3*4;
        const bendX=x+direction*length*.55,bendY=y+4;
        branches.push(`M${point(x,y)}Q${point(bendX,bendY)} ${point(endX,endY)}`);
        for(const offset of [.39,.62,.83]){
          const s=1-offset;
          const fromX=s*s*x+2*s*offset*bendX+offset*offset*endX;
          const fromY=s*s*y+2*s*offset*bendY+offset*offset*endY;
          hairs.push(`M${point(fromX,fromY)}q${neat(direction*6*(.4+g*.6))} 1 ${neat(direction*(4+g*9))} ${neat(4+g*8)}`);
        }
      }
      for(const id of ['root','root-shadow'])attr(id+'-'+key,'d',primary);
      for(const id of ['branches','branch-shadow'])attr(id+'-'+key,'d',branches.join(''));
      attr('hairs-'+key,'d',hairs.join(''));
      const shootScale=neat(1+.044*g);
      attr('shoot-'+key,'transform',`translate(0 ${neat(351*(1-shootScale))}) scale(1 ${shootScale})`);
    }

    return ({growth,lift,water,moisture,sprinkle,stage,clock,observations})=>{
      if(growth!==lastGrowth){
        lastGrowth=growth;
        rootGeometry('a',growth);
        rootGeometry('b',growth);
      }
      if(lift!==lastLift){
        lastLift=lift;
        for(const key of ['a','b']){
          attr('plant-'+key,'transform',`translate(-65 ${neat(351-153*lift)}) scale(${neat(1-.22*lift)}) translate(65 -351)`);
          attr('bedding-'+key,'opacity',neat(1-.62*lift));
        }
      }
      const waterY=neat(511-water*126);
      attr('water','d',`M-45 ${waterY}H45V523H-45Z`);
      attr('water','opacity',water>0?1:0);
      attr('water-rim','cy',waterY);
      attr('water-rim','opacity',water>0 ? .84 : 0);
      attr('water-rim','rx',neat(31+water*10));
      attr('moist-a','opacity',neat(moisture.ready));
      attr('moist-b','opacity',neat(moisture.ready));
      attr('moist-b','rx',neat(24+moisture.spread*125));
      attr('moist-b','ry',neat(57+moisture.spread*67));
      attr('sprinkle','opacity',sprinkle);
      write('stage',stage);
      write('time',clock);
      write('condition-a',observations[0]);
      write('condition-b',observations[1]);
    };
  };
})();
