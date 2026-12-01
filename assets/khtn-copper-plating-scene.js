(() => {
  'use strict';

  const gradient=(name,stops,vertical=false)=>`<linearGradient id="cp-${name}" x2="${vertical?0:1}" y2="${vertical?1:0}">
    ${stops.map(([offset,color,opacity=1])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}
  </linearGradient>`;
  const cable=(d,edge,body,light)=>`<path d="${d}" stroke="#233b4e" transform="translate(1 3)" stroke-width="9" opacity=".17"/>
    <path d="${d}" stroke="${edge}" stroke-width="7"/><path d="${d}" stroke="${body}" stroke-width="4.5"/>
    <path d="${d}" stroke="${light}" stroke-width="1.1" transform="translate(-.6 -1)" opacity=".81"/>`;
  const terminal=(x,y,color,top)=>`<g transform="translate(${x} ${y})">
    <ellipse cx="1" cy="2" rx="13" ry="5" fill="#263d50" opacity=".31"/>
    <path d="M-10 1V-16H10V1Q0 9-10 1Z" fill="${color}" stroke="#273f52" stroke-width="1.4"/>
    <ellipse cy="-16" rx="10" ry="4.8" fill="${top}" stroke="#f4faff" stroke-opacity=".5"/>
    <ellipse cy="-16" rx="4.4" ry="2" fill="#192838"/>
    <path d="M-6 -11V1" stroke="#fff" opacity=".45" stroke-width="1.5"/>
  </g>`;
  const label=(x,y,value,size=16,color='#234958',anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}"
    font-size="${size}" font-weight="700" fill="${color}">${value}</text>`;
  const cylinder='M613 183L632 403C635 429 682 447 751 447C820 447 866 429 870 403L889 183Z';
  const stainless='M777 183L774 365Q790 374 807 366L817 183Z';

  function battery(x){
    return `<g transform="translate(${x} 0)">
      <ellipse cx="92" cy="496" rx="99" ry="23" fill="url(#cp-shadow)"/>
      <path d="M12 455Q2 454 2 477Q2 496 13 498H156Q166 494 166 476Q166 459 157 455Z"
        fill="url(#cp-battery)" stroke="#26394a" stroke-width="1.6"/>
      <path d="M12 455H42V498H12Q2 496 2 477Q2 459 12 455Z" fill="url(#cp-copper)"/>
      <path d="M155 456Q170 455 170 477Q170 497 155 498" fill="url(#cp-steel)" stroke="#648190" stroke-width="1.3"/>
      <path d="M10 461Q71 462 151 461" fill="none" stroke="#ecffff" stroke-opacity=".42" stroke-width="2" stroke-linecap="round"/>
      ${label(23,482,'+',18,'#fff2d5')}${label(139,482,'−',18,'#e6f8fd')}${label(84,483,'1,5 V',16,'#e0f3f4')}
    </g>`;
  }

  window.makeCopperPlatingScene=scene=>{
    scene.innerHTML=`<defs>
      ${gradient('wall',[[0,'#f7fbfa'],[1,'#dcecf0']],true)}
      ${gradient('desk',[[0,'#d2e5e9'],[1,'#b4cdd8']],true)}
      ${gradient('body-top',[[0,'#526f7a'],[1,'#263b50']],true)}
      ${gradient('body-front',[[0,'#344d61'],[1,'#1b2d40']],true)}
      ${gradient('battery',[[0,'#305065'],[.24,'#44758b'],[.55,'#294d63'],[1,'#152d40']],true)}
      ${gradient('steellid',[[0,'#a8bcc6'],[.27,'#dfecf0'],[.53,'#f5faf8'],[.77,'#bacfd6'],[1,'#829da9']])}
      ${gradient('steel',[[0,'#5e778a'],[.18,'#8fabb9'],[.44,'#e7f3f5'],[.64,'#bacdd3'],[1,'#597688']])}
      ${gradient('copper',[[0,'#8e3928'],[.22,'#b85738'],[.49,'#fbba83'],[.68,'#d47848'],[1,'#883823']])}
      ${gradient('coating-fill',[[0,'#ac4d31'],[.26,'#d88256'],[.46,'#f3b083'],[.68,'#d9885c'],[1,'#93422d']])}
      ${gradient('electrolyte',[[0,'#6ec9f4',.68],[.44,'#2398d5',.61],[.84,'#197ec9',.77],[1,'#155f9d',.85]],true)}
      ${gradient('glass',[[0,'#508299',.47],[.04,'#f6feff',.83],[.1,'#e1f7ff',.34],[.32,'#fff',.04],[.72,'#fff',.075],
        [.88,'#effcff',.29],[.94,'#ebfcff',.67],[1,'#477a98',.52]])}
      ${gradient('pcb',[[0,'#476271'],[.4,'#334d63'],[1,'#1d3146']],true)}
      <radialGradient id="cp-shadow"><stop stop-color="#315975" stop-opacity=".56"/><stop offset="1" stop-color="#315975" stop-opacity="0"/></radialGradient>
      <radialGradient id="cp-glow"><stop stop-color="#fff" stop-opacity=".92"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <pattern id="cp-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#bdd5dc" opacity=".47"/></pattern>
      <pattern id="cp-metal" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 1H3M3 5H6" stroke="#f9ffff" opacity=".32" stroke-width=".65"/></pattern>
      <pattern id="cp-grain" width="9" height="11" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#ffe1b7" opacity=".84"/>
        <circle cx="7" cy="6" r=".8" fill="#753720" opacity=".80"/><circle cx="4" cy="8" r=".7" fill="#f5bf94"/></pattern>
      <clipPath id="cp-beaker"><path d="${cylinder}"/></clipPath>
      <clipPath id="cp-stainless"><path d="${stainless}"/></clipPath>
    </defs>
    <g font-family="system-ui,sans-serif">
      <rect width="1020" height="590" fill="url(#cp-wall)"/>
      <rect width="1020" height="420" fill="url(#cp-grid)"/>
      <ellipse cx="458" cy="191" rx="529" ry="245" fill="url(#cp-glow)"/>
      <path d="M0 405H1020V590H0Z" fill="url(#cp-desk)"/><path d="M0 405H1020" stroke="#a7c5d2" stroke-width="1.5" opacity=".7"/>
      <ellipse cx="509" cy="511" rx="398" ry="72" fill="url(#cp-shadow)" opacity=".42"/>
      <ellipse cx="750" cy="447" rx="174" ry="31" fill="url(#cp-shadow)"/>
      <ellipse cx="427" cy="530" rx="222" ry="25" fill="url(#cp-shadow)"/>
      <ellipse cx="281" cy="287" rx="145" ry="22" fill="url(#cp-shadow)" opacity=".66"/>

      <path d="M263 423H602L640 452V514Q637 530 621 530H265Q246 527 246 515V459Z" fill="url(#cp-body-front)" stroke="#254058" stroke-width="1.7"/>
      <path d="M263 423H602L638 452Q640 462 628 465H256Q244 462 248 454Z" fill="url(#cp-body-top)" stroke="#76919d" stroke-width="1.6"/>
      <path d="M264 452H617V511H264Q256 511 257 501V460Q258 454 264 452Z" fill="#182839" stroke="#253c4b"/>
      <path d="M272 462H617V506H272Z" fill="#314b5e"/>
      ${battery(263)}${battery(448)}
      <path d="M437 451H453V515H437Z" fill="#1b3145" stroke="#506c7c" stroke-width="1.4"/>
      <path d="M254 512H628" stroke="#a2c2cf" stroke-opacity=".35" stroke-width="2"/>
      ${label(443,550,'Hai pin mắc nối tiếp · 3 V',18,'#244c61')}

      <path d="M214 233H370L399 250V281Q399 287 388 287H209Q193 286 192 277V257Z" fill="url(#cp-body-front)" stroke="#344e63" stroke-width="1.6"/>
      <path d="M214 233H370L399 250L380 258H193Z" fill="url(#cp-pcb)" stroke="#7493a0" stroke-width="1.4"/>
      <path d="M204 274H386" stroke="#b1cdda" stroke-opacity=".35" stroke-width="1.6"/>
      <path d="M249 236H273L280 244H239Z" fill="#9b683e" stroke="#644c40" stroke-width="1.4"/>
      <path d="M321 235H358V245H321Z" fill="url(#cp-copper)" stroke="#693f33" stroke-width="1.4"/>
      <path d="M327 224H355V238H327Z" fill="url(#cp-copper)" stroke="#7b5337" stroke-width="1.4"/>
      <path id="cp-switch-shadow" d="M264 242H344" stroke="#182333" stroke-width="8" opacity=".39"/>
      <g id="cp-lever">
        <path d="M259 233H341" stroke="#70452e" stroke-width="11" stroke-linecap="round"/>
        <path d="M259 231H341" stroke="url(#cp-copper)" stroke-width="7" stroke-linecap="round"/>
        <path d="M269 229H321" stroke="#fff0a4" stroke-opacity=".68" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M330 226H356Q362 226 362 233Q362 240 356 240H331Z" fill="url(#cp-body-top)" stroke="#132736" stroke-width="1.7"/>
        <path d="M334 229H355" stroke="#aac6ce" opacity=".57" stroke-width="1.45"/>
      </g>
      <circle cx="259" cy="233" r="7.5" fill="url(#cp-steel)" stroke="#485d64" stroke-width="1.6"/>

      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${cable('M272 430C174 409 157 357 171 314C184 277 214 265 222 226','#7e2a2d','#c94d4d','#ff9a88')}
        ${cable('M370 224C447 203 480 197 534 155C574 125 605 91 645 91C668 90 680 105 692 120','#7e2a2d','#c94d4d','#ff9a88')}
        ${cable('M816 121C852 76 923 98 937 144C954 196 951 295 941 345C928 410 893 444 824 453C736 465 669 430 606 430','#123c61','#236797','#79bbdb')}
      </g>
      ${terminal(272,448,'#b74336','#ee8367')}${terminal(606,448,'#274f6d','#71a6c4')}
      ${label(251,441,'+',19,'#ffe9ec')}${label(630,440,'−',21,'#d9f2fa')}
      ${terminal(222,241,'#b74336','#ee8367')}${terminal(370,241,'#b74336','#ee8367')}
      <g id="cp-switch-target">
        <title>Đóng hoặc mở công tắc</title>
        <rect class="cp-switch-area" x="196" y="127" width="201" height="185" fill="transparent"/>
        ${label(297,315,'Công tắc',17)}
      </g>

      <path d="${cylinder}" fill="#edfbff" fill-opacity=".27"/>
      <g clip-path="url(#cp-beaker)">
        <path d="M607 268H894V462H607Z" fill="url(#cp-electrolyte)"/>
        <ellipse cx="751" cy="268" rx="129" ry="24" fill="#a3e1fa" fill-opacity=".70" stroke="#69add1" stroke-width="1.7"/>
        <path d="M687 183H718L713 272L716 358Q706 367 689 360L686 271Z" fill="url(#cp-copper)" stroke="#805040" stroke-width="1.4"/>
        <path id="cp-anode" d="M686 273H714V358Q705 367 689 359Z" fill="url(#cp-grain)" opacity="0"/>
        <path d="${stainless}" fill="url(#cp-steel)" stroke="#5c8497" stroke-width="1.3"/>
        <path d="${stainless}" fill="url(#cp-metal)" opacity=".61"/>
        <g clip-path="url(#cp-stainless)">
          <path id="cp-coating" d="M767 270Q790 278 820 274V378H767Z" fill="url(#cp-coating-fill)" opacity="0"/>
          <path id="cp-cathode-grain" d="M767 272Q790 278 820 274V381H767Z" fill="url(#cp-grain)" opacity="0"/>
        </g>
        <path d="M621 271Q647 286 681 288Q753 299 823 290Q865 286 882 269V450H621Z" fill="#5999ba" opacity=".12"/>
        <path d="M625 276Q751 309 876 276" fill="none" stroke="#ddf8ff" stroke-opacity=".76" stroke-width="2.2"/>
        <path d="M643 399Q750 454 858 399" fill="none" stroke="#c9edff" stroke-opacity=".33" stroke-width="5"/>
      </g>
      <path d="${cylinder}" fill="url(#cp-glass)" stroke="#79a2b6" stroke-width="2.7"/>
      <path d="M630 210L646 394Q649 415 669 419M861 221L853 315M853 332L849 361" fill="none" stroke="#f5ffff" stroke-opacity=".78" stroke-width="5" stroke-linecap="round"/>
      <path d="M846 303h13M842 321h15M843 339h12M838 357h15" stroke="#e2f9ff" stroke-opacity=".78" stroke-width="1.9"/>
      <ellipse cx="750.5" cy="419" rx="106" ry="24" fill="none" stroke="#b6e9ff" stroke-opacity=".67" stroke-width="1.6"/>
      <path d="M611 175V183Q615 210 751 215Q886 210 890 183V175" fill="url(#cp-steellid)" stroke="#88aab9" stroke-width="1.85"/>
      <ellipse cx="751" cy="173" rx="140" ry="33" fill="url(#cp-steellid)" stroke="#afc4cb" stroke-width="2.2"/>
      <ellipse cx="751" cy="174" rx="130" ry="27" fill="none" stroke="#f9ffff" stroke-opacity=".7" stroke-width="1.65"/>
      ${terminal(698,169,'#b74336','#ee8367')}${terminal(811,169,'#294d6a','#71a6c4')}
      <path d="M690 154V119Q698 113 706 119V151Z" fill="#b74d3e" stroke="#7e2f34" stroke-width="1.5"/>
      <path d="M804 154V121Q811 115 819 121V152Z" fill="#356d95" stroke="#1d476b" stroke-width="1.5"/>
      <path d="M694 127V148M808 125V148" stroke="#fff" opacity=".4" stroke-width="1.8"/>
      <rect x="661" y="45" width="75" height="32" rx="11" fill="#fff4ec" stroke="#d0a07e"/>
      <rect x="775" y="45" width="72" height="32" rx="11" fill="#edf7fc" stroke="#a0bccc"/>
      ${label(698,66,'Đồng (+)',16,'#813b29')}${label(811,66,'Inox (−)',16,'#225a7b')}
      <rect x="685" y="379" width="133" height="37" rx="9" fill="#e9f8ff" fill-opacity=".91" stroke="#bdddee"/>
      ${label(751,404,'Dung dịch CuSO₄',15,'#245778')}
    </g>`;

    const parts=Object.fromEntries(['lever','switch-shadow','anode','coating','cathode-grain'].map(name=>[name,scene.querySelector('#cp-'+name)]));
    const attr=(name,key,value)=>parts[name].setAttribute(key,value);
    return ({closed,elapsed})=>{
      const buildup=Math.min(1,elapsed/150);
      const coating=Math.min(1,Math.max(0,(elapsed-5)/85));
      attr('lever','transform',`rotate(${closed?0:-43} 259 233)`);
      attr('switch-shadow','opacity',closed?.39:.13);
      attr('coating','opacity',coating.toFixed(3));
      attr('cathode-grain','opacity',Math.min(.76,coating*1.6).toFixed(3));
      attr('anode','opacity',(buildup*.64).toFixed(3));
    };
  };
})();
