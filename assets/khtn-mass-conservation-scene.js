(() => {
  'use strict';

  const gradient=(id,x2,y2,stops)=>`<linearGradient id="mass-${id}" x2="${x2}" y2="${y2}">${stops.map(([offset,color,opacity=1])=>
    `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
  const horizontal=(id,stops)=>gradient(id,1,0,stops);
  const vertical=(id,stops)=>gradient(id,0,1,stops);
  const glass='M449 168H501V217Q501 237 516 257L592 382Q618 426 542 431H408Q332 426 358 382L434 257Q449 237 449 217Z';
  const innerGlass='M455 170H495V218Q496 241 511 263L586 385Q608 418 542 425H408Q342 418 364 385L439 263Q454 241 455 218Z';
  const bulb='M468 137L466 119Q459 102 458 87C456 61 464 50 475 50C487 50 494 61 492 87Q491 104 484 119L482 137Z';
  const positions=Array.from({length:52},(_,i)=>({
    x:380+(i*53%191), phase:(i*19%51)/51, radius:1+(i*7%25)/20
  }));

  function annotation({x,y,cx,cy,title,detail,width,side='left'}){
    const farSide=side==='left'?x+width:x;
    const bend=side==='left'?farSide+28:farSide-28;
    return `<g class="mass-annotation">
      <path d="M${farSide} ${y+28}H${bend}L${cx} ${cy}" fill="none" stroke="#87a6ad" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="3.3" fill="#268e92" stroke="#e7fcfb" stroke-width="1.5"/>
      <rect x="${x}" y="${y}" width="${width}" height="58" rx="11" fill="#f5fcfc" stroke="#c8dcdf"/>
      <text x="${x+14}" y="${y+23}" font-size="19" font-weight="750" fill="#18475a">${title}</text>
      <text x="${x+14}" y="${y+45}" font-size="15" font-weight="600" fill="#466b7c">${detail}</text>
    </g>`;
  }

  window.makeMassConservationScene=scene=>{
    scene.innerHTML=`
      <defs>
        ${vertical('wall',[[0,'#f7fcfa'],[.75,'#e6f0f2'],[1,'#d7e8eb']])}
        ${vertical('bench',[[0,'#dcebed'],[1,'#bbd2dc']])}
        ${horizontal('glass',[[0,'#548899',.5],[.065,'#e1fcff',.9],[.14,'#c0e6ee',.25],[.33,'#f7fffd',.045],
          [.69,'#f6ffff',.08],[.88,'#def6fa',.5],[.94,'#fbffff',.86],[1,'#598d9e',.49]])}
        ${horizontal('glass-edge',[[0,'#80aabb'],[.18,'#e4f9ff'],[.37,'#769eae'],[.72,'#93b8c4'],[.9,'#efffff'],[1,'#7099ab']])}
        ${vertical('solution',[[0,'#c6e4eb',.67],[.6,'#9dc9d6',.87],[1,'#6d9eaf',.94]])}
        ${horizontal('rubber',[[0,'#661d38'],[.18,'#9e293e'],[.41,'#e65963'],[.57,'#ee7380'],[.81,'#ad3049'],[1,'#5a2138']])}
        ${horizontal('stopper',[[0,'#766142'],[.26,'#c7b693'],[.53,'#f0e3ba'],[.81,'#b8a079'],[1,'#796647']])}
        ${vertical('body',[[0,'#557380'],[.24,'#344e5c'],[.72,'#1d3043'],[1,'#142031']])}
        ${vertical('top',[[0,'#495f6d'],[.48,'#365160'],[1,'#263e4a']])}
        ${vertical('rim',[[0,'#dae4e8'],[.26,'#9eb3be'],[.68,'#6c8796'],[1,'#bdcbd2']])}
        ${horizontal('steel',[[0,'#b2bec2'],[.31,'#e9eff0'],[.6,'#c9d7db'],[1,'#929fa7']])}
        ${vertical('panel',[[0,'#8dcfe1'],[.55,'#528da7'],[1,'#376e8c']])}
        ${vertical('lcd',[[0,'#213e36'],[.18,'#425b39'],[1,'#709150']])}
        ${vertical('sediment-fill',[[0,'#fffffa'],[.48,'#f6faf6'],[1,'#c6dfe4']])}
        <pattern id="mass-grid" width="29" height="29" patternUnits="userSpaceOnUse">
          <path d="M0 29V0H29" fill="none" stroke="#c5dade" stroke-opacity=".55"/>
        </pattern>
        <pattern id="mass-ticks" width="24" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 2H24" stroke="#f1fcff" stroke-opacity=".24"/>
        </pattern>
        <radialGradient id="mass-shadow"><stop stop-color="#284d64" stop-opacity=".43"/><stop offset="1" stop-color="#284d64" stop-opacity="0"/></radialGradient>
        <radialGradient id="mass-light"><stop stop-color="#fff" stop-opacity=".86"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <radialGradient id="mass-cloud"><stop stop-color="#fff" stop-opacity=".99"/><stop offset=".6" stop-color="#f8fffe" stop-opacity=".76"/><stop offset="1" stop-color="#dff6f3" stop-opacity="0"/></radialGradient>
        <clipPath id="mass-inner-glass"><path d="${innerGlass}"/></clipPath>
        <clipPath id="mass-tube"><path d="M471 150H479V296Q479 307 476 316H474Q471 307 471 296Z"/></clipPath>
      </defs>
      <g font-family="system-ui, sans-serif">
        <rect width="960" height="620" fill="url(#mass-wall)"/>
        <rect width="960" height="478" fill="url(#mass-grid)"/>
        <ellipse cx="340" cy="186" rx="365" ry="224" fill="url(#mass-light)"/>
        <path d="M0 475H960V620H0Z" fill="url(#mass-bench)"/>
        <path d="M0 475H960" stroke="#b7cdd4" stroke-width="1.6"/>
        <ellipse cx="475" cy="565" rx="257" ry="36" fill="url(#mass-shadow)"/>
        <ellipse cx="475" cy="565" rx="210" ry="19" fill="url(#mass-shadow)"/>
        <path d="M306 555V570Q305 576 320 578H345Q354 577 354 562M594 560V570Q596 578 608 578H636Q644 575 644 561" fill="#132438"/>
        <path d="M322 430Q322 412 347 411H602Q626 414 630 434L676 536Q681 554 660 564Q654 567 613 568H326Q275 566 277 544Q277 542 280 528Z"
          fill="url(#mass-body)" stroke="#2b4756" stroke-width="2"/>
        <path d="M323 428Q326 411 350 409H600Q624 411 629 427L653 482Q655 497 620 500H330Q296 499 296 483Z"
          fill="url(#mass-top)" stroke="#64818b" stroke-width="1.6"/>
        <path d="M306 488Q315 499 341 499H613Q636 499 646 490" fill="none" stroke="#6c8b97" stroke-opacity=".74" stroke-width="2"/>
        <path d="M319 512Q319 501 331 500H621Q633 500 633 514L640 543Q642 555 628 557H325Q310 556 312 544Z"
          fill="url(#mass-panel)" stroke="#9bc3d0" stroke-width="1.5"/>
        <path d="M353 505H602Q610 505 610 513L615 541Q616 548 607 548H347Q338 548 339 541L344 514Q345 505 353 505Z" fill="#213d4b"/>
        <rect x="350" y="510" width="250" height="33" rx="5" fill="url(#mass-lcd)" stroke="#152d2c" stroke-width="1.5"/>
        <rect x="352" y="511" width="246" height="31" rx="4" fill="url(#mass-ticks)" opacity=".19"/>
        <circle cx="325" cy="527" r="6" fill="#96d8de" stroke="#27677a" stroke-width="1.5"/>
        <circle cx="626" cy="527" r="6" fill="#dba867" stroke="#805e49" stroke-width="1.5"/>
        <text id="mass-display" x="562" y="536" text-anchor="end" fill="#e7f8b5" font-family="ui-monospace,monospace" font-size="32" font-weight="800"></text>
        <text x="582" y="533" text-anchor="middle" fill="#e2f7ab" font-size="17" font-weight="700">g</text>
        <path d="M332 555H617" stroke="#b4e3ec" stroke-opacity=".52" stroke-width="1.7" stroke-linecap="round"/>

        <path d="M340 429V442C340 458 401 473 475 473S610 458 610 442V429Z" fill="url(#mass-rim)" stroke="#62818d" stroke-width="1.7"/>
        <ellipse cx="475" cy="427" rx="135" ry="30" fill="url(#mass-steel)" stroke="#a6bac3" stroke-width="2.4"/>
        <ellipse cx="475" cy="426" rx="123" ry="24" fill="none" stroke="#edf8fc" stroke-opacity=".72" stroke-width="1.3"/>
        <ellipse cx="475" cy="430" rx="101" ry="19" fill="url(#mass-shadow)"/>
        <path d="${glass}" fill="#e8f7f8" fill-opacity=".25"/>
        <g clip-path="url(#mass-inner-glass)">
          <path id="mass-liquid" fill="url(#mass-solution)"/>
          <ellipse id="mass-meniscus" cx="475" ry="11" fill="#daeff1" fill-opacity=".77" stroke="#76acb9" stroke-width="1.3"/>
          <g id="mass-haze" opacity="0">
            <ellipse cx="473" cy="402" rx="111" ry="40" fill="url(#mass-cloud)"/>
            <ellipse cx="493" cy="391" rx="88" ry="27" fill="url(#mass-cloud)"/>
          </g>
          <g id="mass-grains" opacity="0">
            ${positions.map(({x,radius})=>`<circle cx="${x}" r="${radius}" fill="#fbfffc"/>`).join('')}
          </g>
          <path id="mass-sediment" d="M358 415Q373 417 393 412T433 414T467 408T501 412T545 412T591 414V434H358Z"
            fill="url(#mass-sediment-fill)" stroke="#f9ffff" stroke-width="1.3" opacity="0"/>
        </g>
        <path d="M468 137H482V296Q482 311 477 319H473Q468 310 468 296Z" fill="#eefcfc" fill-opacity=".57" stroke="#91acb7" stroke-width="1.4"/>
        <rect id="mass-dropper-liquid" x="471" width="8" height="180" fill="#8bbdd2" opacity=".8" clip-path="url(#mass-tube)"/>
        <path d="M472 162V286" stroke="#fff" stroke-opacity=".66" stroke-width="1.25" stroke-linecap="round"/>
        <g id="mass-drops" fill="#c9e8f0" stroke="#639aaa" stroke-width="1" opacity="0">
          ${[-1,0,1].map(x=>`<path d="M${475+x*1.6} 0q-5 7-4 10q4 5 8 0q1-3-4-10Z"/>`).join('')}
        </g>
        <path d="${glass}" fill="url(#mass-glass)" stroke="url(#mass-glass-edge)" stroke-width="3.2"/>
        <ellipse cx="475" cy="418" rx="110" ry="15" fill="none" stroke="#d5f0f5" stroke-opacity=".74" stroke-width="2.7"/>
        <path d="M453 193V219Q453 238 439 262L378 363M504 246L540 304M371 379L363 396Q360 405 373 412" fill="none"
          stroke="#f8ffff" stroke-width="4" stroke-opacity=".82" stroke-linecap="round"/>
        <path d="M437 324H450M426 342H450M414 360H450M404 378H450M399 396H450" fill="none" stroke="#608f9d" stroke-opacity=".66" stroke-width="1.4"/>
        <text x="494" y="341" font-size="15" font-weight="640" fill="#587f8a" fill-opacity=".89">100 mL</text>
        <path d="M445 161H505L501 183Q475 192 449 184Z" fill="url(#mass-stopper)" stroke="#948268" stroke-width="1.4"/>
        <ellipse cx="475" cy="160" rx="30" ry="7" fill="#dacba5" stroke="#a49273" stroke-width="1.25"/>
        <path d="M465 132H485V150Q483 158 485 160Q476 164 465 160Q467 155 465 150Z" fill="url(#mass-rubber)" stroke="#8b3048" stroke-width="1.5"/>
        <g id="mass-bulb">
          <path d="${bulb}" fill="url(#mass-rubber)" stroke="#852941" stroke-width="1.5"/>
          <path d="M466 62Q461 70 464 89M467 98L471 111" fill="none" stroke="#ffacaa" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
        </g>
        <g id="mass-reagents">
          ${annotation({x:588,y:93,cx:480,cy:206,title:'Na₂SO₄',detail:'Dung dịch trong ống nhỏ giọt',width:235,side:'right'})}
          ${annotation({x:66,y:324,cx:374,cy:393,title:'BaCl₂',detail:'10 mL dung dịch ban đầu',width:211})}
        </g>
        <g id="mass-product" opacity="0">
          ${annotation({x:687,y:327,cx:573,cy:409,title:'BaSO₄',detail:'Kết tủa trắng',width:174,side:'right'})}
        </g>
      </g>`;

    const get=id=>scene.querySelector('#mass-'+id);
    const liquid=get('liquid'), meniscus=get('meniscus'), dropper=get('dropper-liquid'), bulbArt=get('bulb');
    const drops=get('drops'), haze=get('haze'), grains=get('grains'), sediment=get('sediment');
    const reagents=get('reagents'), product=get('product'), display=get('display');
    const fallingDrops=[...drops.children];
    const particles=[...grains.children];
    return ({transfer,cloud,settling,squeeze,reading})=>{
      const y=384-5*transfer;
      liquid.setAttribute('d',`M343 ${y}H608V436H343Z`);
      meniscus.setAttribute('cy',y);
      meniscus.setAttribute('rx',110+transfer*3);
      dropper.setAttribute('y',172+146*transfer);
      bulbArt.setAttribute('transform',`translate(475 135) scale(${1-.32*squeeze} ${1+.07*squeeze}) translate(-475 -135)`);
      drops.setAttribute('opacity',squeeze>0&&transfer<.98?Math.min(1,squeeze*4):0);
      fallingDrops.forEach((drop,i)=>drop.setAttribute('transform',`translate(0 ${319+((transfer*5+i/3)%1)*58})`));
      haze.setAttribute('opacity',cloud);
      haze.setAttribute('transform',`translate(${(1-settling)*22*Math.sin(5*transfer)} ${-6*(1-settling)})`);
      grains.setAttribute('opacity',Math.max(cloud*.75,settling*.63));
      particles.forEach((particle,i)=>{
        const {phase,x}=positions[i];
        particle.setAttribute('cx',x+Math.sin(phase*19+transfer*8)*6*(1-settling));
        particle.setAttribute('cy',y+4+phase*30+(1-phase)*24*settling);
      });
      sediment.setAttribute('opacity',settling);
      reagents.setAttribute('opacity',1-transfer);
      product.setAttribute('opacity',Math.max(cloud,settling));
      if(display.textContent!==reading)display.textContent=reading;
    };
  };
})();
