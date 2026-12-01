(() => {
  'use strict';

  const gradient=(id,stops,attrs='')=>`<linearGradient id="trp-${id}" ${attrs}>${stops.map(([offset,color,opacity=1])=>
    `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
  const label=(x,y,text,size,color='#325763',anchor='middle')=>
    `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-family="system-ui,sans-serif"
      font-size="${size}" font-weight="720">${text}</text>`;
  const format=n=>Number(n.toFixed(2));
  const jar='M-25 252H25V290Q25 305 34 320L89 415Q100 435 74 440H-74Q-100 435-89 415L-34 320Q-25 304-25 290Z';

  function leaf(x,y,angle,size,hue){
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
      <path d="M0 0C-24 -10-38 -36-62 -62C-23 -68 22 -53 16 -22Q14 -10 0 0Z"
        fill="#193c2d" opacity=".14" transform="translate(2 3)"/>
      <path d="M0 0C-24 -10-38 -36-62 -62C-23 -68 22 -53 16 -22Q14 -10 0 0Z"
        fill="url(#trp-leaf-${hue})" stroke="#588344" stroke-width="1"/>
      <path d="M0 0Q-16 -30-62 -62" fill="none" stroke="#d8e8a1" opacity=".92" stroke-width="2"/>
      <path d="M-10 -15Q-14 -29-11 -45M-22 -25Q-30 -26-40 -36M-32 -37Q-34 -47-29 -52M-42 -45L-55 -51"
        fill="none" stroke="#dbe9a8" opacity=".61" stroke-width="1.14" stroke-linecap="round"/>
      <path d="M-47 -57Q-25 -56-14 -45" fill="none" stroke="#f4f6ba" opacity=".39" stroke-width="2.65" stroke-linecap="round"/>
    </g>`;
  }

  function foliage(key){
    const leaves=[
      [-7,221,-16,1.03,1],[-8,204,90,.94,2],[-11,187,-19,1.12,3],[-10,168,92,1.16,1],
      [-9,147,-5,1.05,0],[-1,125,101,1.13,0],[5,113,22,.91,3],[7,101,69,.65,2]
    ];
    return `<g id="trp-leaves-${key}">
      <path d="M-7 221Q-28 206-51 187M-8 204Q25 186 44 173M-11 187Q-28 163-55 151M-10 168Q26 152 60 132M-9 147Q-34 132-53 111M-1 125Q28 105 61 92"
        fill="none" stroke="#6c9345" stroke-linecap="round" stroke-width="4"/>
      ${leaves.map((args,i)=>leaf(args[0],args[1],args[2]+(key==='b'?((i%3)-1)*7:0),args[3],args[4])).join('')}
    </g>`;
  }

  function sample(key,x){
    const letter=key.toUpperCase();
    return `<g id="trp-pan-${key}" transform="translate(${x} 0)">
      <ellipse cx="1" cy="459" rx="127" ry="13" fill="url(#trp-shadow)"/>
      <rect x="-11" y="451" width="22" height="65" rx="4" fill="url(#trp-chrome)" stroke="#527083" stroke-width="1.6"/>
      <ellipse cy="513" rx="24" ry="6.5" fill="#8da5af" stroke="#526f7d" stroke-width="1.5"/>
      <path d="M-137 435H137Q133 453 105 458Q0 468-105 458Q-132 453-137 435Z"
        fill="url(#trp-pan-metal)" stroke="#587989" stroke-width="2"/>
      <ellipse cy="435" rx="137" ry="18.5" fill="url(#trp-pan-top)" stroke="#6e919e" stroke-width="2"/>
      <path d="M-129 438q129 27 258 0M-110 449q110 20 220 0" fill="none" stroke="#f6ffff" opacity=".7" stroke-width="2"/>
      <ellipse cy="438" rx="83" ry="15" fill="url(#trp-shadow)"/>
      <path d="${jar}" fill="url(#trp-glass-back)" stroke="#7fa2ac" stroke-width="1.65"/>
      <g clip-path="url(#trp-flask)">
        <path id="trp-water-${key}" fill="url(#trp-water-body)"/>
        <ellipse id="trp-rim-${key}" cy="365" rx="70" ry="12" fill="#b5f1ec" stroke="#55a8ae" stroke-width="1.2"/>
        <g fill="none" stroke-linecap="round">
          <path d="M3 281Q-1 320 4 344T0 398Q-1 414-15 427" stroke="#70874a" stroke-width="7"/>
          <path d="M3 340Q-12 357-29 378Q-36 390-36 413M6 358Q22 373 27 391L37 420M4 371Q17 391 12 427M1 377Q-18 387-22 415"
            stroke="#c0a87b" stroke-width="3.8"/>
          <path d="M-24 372Q-44 387-48 401M-28 390L-45 417M16 373L36 383Q47 393 47 410M26 393L43 419M13 398L19 423M-13 405L-3 422"
            stroke="#e3c99b" stroke-width="2.1"/>
        </g>
        <path id="trp-front-water-${key}" fill="#59bcbd" opacity=".23"/>
        <g id="trp-oil-${key}">
          <path id="trp-oil-band-${key}" fill="url(#trp-oil-side)" stroke="#bd8d33" stroke-opacity=".57"/>
          <ellipse id="trp-oil-top-${key}" rx="69" ry="10" fill="url(#trp-oil-top)" stroke="#d0a749" stroke-width="1.25"/>
        </g>
      </g>
      <path d="${jar}" fill="url(#trp-glass-front)" stroke="#79a1ae" stroke-width="1.8"/>
      <path d="M-18 263V294Q-18 308-23 319L-75 411Q-80 421-70 428M23 267V292Q22 309 34 329L76 407"
        stroke="#f9ffff" stroke-width="5.2" stroke-opacity=".88" fill="none" stroke-linecap="round"/>
      <path d="M-69 431Q0 452 69 431" fill="none" stroke="#f1fcfa" stroke-width="2.9"/>
      <ellipse cy="253" rx="28" ry="8.8" fill="#6da5ac" fill-opacity=".22" stroke="#6d9aa7" stroke-width="1.8"/>
      <path d="M-29 252a29 9 0 0 0 58 0" fill="none" stroke="#e8faff" stroke-width="3.1"/>
      <path d="M4 291Q-4 258-7 224Q-7 173-10 152Q-8 124 8 96"
        fill="none" stroke="#5e843d" stroke-width="8.5" stroke-linecap="round"/>
      <path d="M3 289Q-6 258-9 224Q-9 173-12 151Q-10 124 7 96"
        fill="none" stroke="url(#trp-stem)" stroke-width="4.9" stroke-linecap="round"/>
      <path d="M-8 221l-7 -4M-9 187l-7 -4M-9 167l7 -6M-10 147l-6 -6M0 125l6 -7"
        fill="none" stroke="#668844" stroke-width="3.1" stroke-linecap="round"/>
      ${foliage(key)}
      <rect x="-28" y="393" width="56" height="26" rx="7" fill="#f7fcf6" stroke="#aac6be"/>
      ${label(0,412,letter,18,'#2b565b')}
      ${key==='b'?`<g id="trp-counterweight">
        <ellipse cx="103" cy="436" rx="25" ry="6.5" fill="#3f555c" opacity=".29"/>
        <path d="M82 425v9Q85 443 103 442Q121 442 123 434v-9Z" fill="url(#trp-slated)" stroke="#2c454f" stroke-width="1.3"/>
        <ellipse cx="102.5" cy="425" rx="20.5" ry="7" fill="#8297a1" stroke="#395666" stroke-width="1.5"/>
        <path d="M90 417v8q12 8 25 0v-8Z" fill="url(#trp-slated)" stroke="#3e5866" stroke-width="1.1"/>
        <ellipse cx="102.5" cy="417" rx="12.5" ry="5" fill="#a1b8bd" stroke="#496671" stroke-width="1.25"/>
        <path d="M98 415v-5h10v5" fill="none" stroke="#405c67" stroke-width="3.1"/>
      </g>`:`
      <g id="trp-oil-callout">
        <path id="trp-oil-leader" fill="none" stroke="#ad843a" stroke-width="1.6"/>
        <circle id="trp-oil-point" cx="-49" r="3.3" fill="#bd892e"/>
        ${label(-127,345,'Lớp dầu',16,'#836426','end')}
      </g>
      <path d="M-119 397H-78L-65 390" fill="none" stroke="#43838d" stroke-width="1.5"/>
      ${label(-127,402,'Nước',16,'#396c74','end')}`}
    </g>`;
  }

  function card(key,x){
    const color=key==='a'?'#dff5e9':'#f5ebd9',dark=key==='a'?'#165c58':'#78582c';
    return `<g transform="translate(${x} 627)">
      <rect x="-156" y="-20" width="312" height="43" rx="10" fill="#fbfffd" stroke="#acc8ca" stroke-width="1.1"/>
      <rect x="-147" y="-13" width="81" height="29" rx="8" fill="${color}"/>
      ${label(-107,8,'Bình '+key.toUpperCase(),17,dark)}
      <text id="trp-caption-${key}" x="-54" y="7" fill="#284752" font-family="system-ui,sans-serif" font-size="16" font-weight="690"></text>
    </g>`;
  }

  function face(){
    const tick=Array.from({length:17},(_,i)=>{
      const a=(-130+5*i)*Math.PI/180;
      const radius=i%4===0?99:105;
      const A=[format(550+radius*Math.cos(a)),format(397+radius*Math.sin(a))];
      const B=[format(550+113*Math.cos(a)),format(397+113*Math.sin(a))];
      return `<path d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}" stroke="#2b4f59" stroke-width="${i%4===0?2.2:1.15}"/>`;
    }).join('');
    return `
      <path d="M421 265Q433 232 479 215Q550 188 621 215Q667 232 679 265L655 557H445Z"
        fill="url(#trp-casing)" stroke="#3e6175" stroke-width="2.8"/>
      <path d="M426 267Q439 235 483 221Q550 195 618 221Q663 235 674 267L650 548H452Z"
        fill="none" stroke="#edf6f3" opacity=".63" stroke-width="2.4"/>
      <path d="M440 268Q550 188 660 268L644 409H456Z" fill="#243e52" stroke="#365667" stroke-width="2.2"/>
      <path d="M448 271Q550 198 652 271L637 403H462Z" fill="url(#trp-dial)" stroke="#87a8af" stroke-width="1.7"/>
      <path d="M478 309a113 113 0 0 1 144 0" fill="none" stroke="#1d5162" stroke-width="1.6"/>
      ${tick}
      ${label(469,323,'A',17,'#365d65')}
      ${label(630,323,'B',17,'#365d65')}
      ${label(550,271,'0',20,'#244f59')}
      <g id="trp-needle" transform="rotate(0 550 397)">
        <path d="M544 401L550 292L556 401Z" fill="#b64340" stroke="#852e32" stroke-width="1.1"/>
        <path d="M549 380l1 -79" stroke="#f78074" stroke-width="1.5"/>
      </g>
      <circle cx="550" cy="397" r="9.2" fill="url(#trp-chrome)" stroke="#435e68" stroke-width="1.7"/>
      <rect x="466" y="444" width="168" height="79" rx="11" fill="#33546a" stroke="#688694" stroke-width="1.6"/>
      <rect x="475" y="454" width="150" height="49" rx="7" fill="#102d39" stroke="#6f9a9e" stroke-width="1.45"/>
      <text id="trp-meter" x="550" y="486" text-anchor="middle" fill="#b9ffde" font-family="ui-monospace,monospace"
        font-size="30" font-weight="750"></text>
      ${label(550,517,'CHÊNH LỆCH B − A',11,'#edf8f9')}
    `;
  }

  window.makeLeafTranspirationScene=scene=>{
    const leaves=[['#d1e291','#91b259','#547940'],['#b9d789','#6fa254','#3c704a'],
      ['#c4d983','#84ac56','#4d7a42'],['#b0d571','#73a74e','#3d7446']];
    scene.innerHTML=`
      <defs>
        ${gradient('background',[[0,'#e2f1f1'],[.46,'#f4faf4'],[1,'#d1e7e2']],'x2="0" y2="1"')}
        ${gradient('desk',[[0,'#e4ede5'],[.42,'#e6efea'],[1,'#bbd5ce']],'x2="0" y2="1"')}
        ${gradient('chrome',[[0,'#678c9b'],[.29,'#e8f4f4'],[.56,'#a1c1c9'],[1,'#677e90']])}
        ${gradient('pan-metal',[[0,'#d4e7e7'],[.54,'#a2bbc3'],[1,'#6892a5']],'x2="0" y2="1"')}
        ${gradient('pan-top',[[0,'#c6dfe2'],[.4,'#f5fafa'],[1,'#a8c6d0']],'x2=".7" y2="1"')}
        ${gradient('slated',[[0,'#374e59'],[.44,'#697d86'],[1,'#334d59']])}
        ${gradient('casing',[[0,'#819da8'],[.17,'#aac1c6'],[.56,'#d4e2de'],[1,'#859daa']])}
        ${gradient('dial',[[0,'#fffdf3'],[.54,'#f9fbef'],[1,'#e4eee9']],'x2="0" y2="1"')}
        ${gradient('base-top',[[0,'#698b9a'],[.48,'#b0c7ca'],[1,'#87a9b2']],'x2="0" y2="1"')}
        ${gradient('base-front',[[0,'#456676'],[.55,'#637f89'],[1,'#36546c']],'x2=".58" y2="1"')}
        ${gradient('glass-back',[[0,'#8cbcc6',.28],[.2,'#e7f9fc',.33],[.6,'#f4fffe',.16],[1,'#85b5c0',.26]])}
        ${gradient('glass-front',[[0,'#8fc2cb',.31],[.13,'#f8ffff',.51],[.31,'#e5fdff',.05],[.65,'#e5faff',.12],[1,'#75a8b7',.33]])}
        ${gradient('water-body',[[0,'#96e2db',.6],[.43,'#58c5c6',.49],[1,'#349ab3',.62]],'x2="0" y2="1"')}
        ${gradient('oil-side',[[0,'#ffe294',.92],[1,'#deb251',.75]],'x2="0" y2="1"')}
        ${gradient('oil-top',[[0,'#fff0ac',.85],[1,'#edc06e',.72]],'x2="0" y2="1"')}
        ${gradient('stem',[[0,'#719144'],[.48,'#c5dc7a'],[1,'#8aaf54']])}
        ${leaves.map(([a,b,c],i)=>gradient('leaf-'+i,[[0,a],[.46,b],[1,c]],'x2=".82" y2="1"')).join('')}
        <radialGradient id="trp-shadow"><stop stop-color="#335561" stop-opacity=".34"/><stop offset="1" stop-color="#335561" stop-opacity="0"/></radialGradient>
        <radialGradient id="trp-light"><stop stop-color="#fffdf0" stop-opacity=".82"/><stop offset="1" stop-color="#fffdf0" stop-opacity="0"/></radialGradient>
        <clipPath id="trp-flask"><path d="${jar}"/></clipPath>
      </defs>
      <rect y="-24" width="1100" height="694" fill="url(#trp-background)"/>
      <ellipse cx="345" cy="156" rx="650" ry="378" fill="url(#trp-light)"/>
      <path d="M0 526H1100V670H0Z" fill="url(#trp-desk)" stroke="#d3e4df" stroke-width="1.2"/>
      <ellipse cx="550" cy="601" rx="502" ry="55" fill="url(#trp-shadow)"/>
      <path d="M99 557H1001L1040 582H60Z" fill="url(#trp-base-top)" stroke="#4f7181" stroke-width="2"/>
      <path d="M60 582H1040L1025 608H75Z" fill="url(#trp-base-front)" stroke="#314e61" stroke-width="2"/>
      <path d="M76 605L68 615H138L148 605M951 605L941 615H1032L1022 605" fill="#3b5965"/>
      <path d="M75 585H1025M122 560H979" fill="none" stroke="#d9edf0" stroke-width="2.5" opacity=".7"/>
      <path id="trp-beam" fill="none" stroke="#496a77" stroke-width="17" stroke-linecap="round"/>
      <path id="trp-beam-shine" fill="none" stroke="#bcd5d9" stroke-width="4" stroke-linecap="round"/>
      ${sample('a',247)}${sample('b',853)}
      ${face()}
      <g>
        <rect x="417" y="75" width="266" height="67" rx="13" fill="#fafffb" stroke="#aeced0" stroke-width="1.4"/>
        <text id="trp-stage" x="550" y="100" text-anchor="middle" fill="#244e57" font-family="system-ui,sans-serif"
          font-size="17" font-weight="750"></text>
        <text id="trp-clock" x="550" y="122" text-anchor="middle" fill="#45717b" font-family="system-ui,sans-serif"
          font-size="16" font-weight="660"></text>
      </g>
      ${card('a',247)}${card('b',853)}
    `;
    const nodes=new Map([...scene.querySelectorAll('[id]')].map(node=>[node.id,node]));
    const el=id=>nodes.get('trp-'+id);
    const attr=(id,key,value)=>el(id).setAttribute(key,value);
    const content=(id,text)=>{if(el(id).textContent!==text)el(id).textContent=text;};

    function flask(key,loss,oil){
      const y=format(365+loss*2);
      const width=format(57+(y-365)*.58);
      const surface=`M${-width} ${y}Q0 ${y+12} ${width} ${y}L117 462H-117Z`;
      attr('water-'+key,'d',`M-123 ${y}H123V462H-123Z`);
      attr('rim-'+key,'cy',y);
      attr('rim-'+key,'rx',width);
      attr('front-water-'+key,'d',surface);
      const top=format(y-6.1*oil);
      const oilBand=`M${-width} ${top}Q0 ${top+12} ${width} ${top}V${y+1}Q0 ${y+18} ${-width} ${y+1}Z`;
      attr('oil-'+key,'visibility',oil>0?'visible':'hidden');
      attr('oil-'+key,'opacity',Math.min(1,oil*1.42));
      attr('oil-band-'+key,'d',oilBand);
      attr('oil-top-'+key,'cy',top);
      attr('oil-top-'+key,'rx',width);
      return top;
    }

    return ({trimmed,oil,tared,reading,lossA,lossB,stage,clock})=>{
      const delta=format(Math.max(-36,Math.min(36,reading*11.5)));
      attr('pan-a','transform',`translate(247 ${-delta})`);
      attr('pan-b','transform',`translate(853 ${delta})`);
      const beam=`M247 ${513-delta}L853 ${513+delta}`;
      attr('beam','d',beam);
      attr('beam-shine','d',beam);
      attr('needle','transform',`rotate(${format(reading*10)} 550 397)`);
      attr('leaves-b','display',trimmed?'none':'inline');
      attr('counterweight','display',tared?'inline':'none');
      const oilLevel=flask('a',lossA,oil);
      flask('b',lossB,oil);
      attr('oil-callout','visibility',oil>0?'visible':'hidden');
      attr('oil-point','cy',oilLevel);
      attr('oil-leader','d',`M-119 340H-85L-49 ${oilLevel}`);
      content('caption-a','Cây còn lá');
      content('caption-b',trimmed?'Cây đã bỏ lá':'Cây còn lá');
      const num=Math.abs(reading).toFixed(2).replace('.',',');
      content('meter',(reading<0?'−':reading>0?'+':'')+num+' g');
      content('stage',stage);
      content('clock',clock);
    };
  };
})();
