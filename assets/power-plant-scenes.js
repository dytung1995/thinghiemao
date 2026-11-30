(() => {
  'use strict';

  const width = 940, height = 480;
  const water = '#6ee0f4', steam = '#ffcf87', primary = '#ff9f80';
  const charge = '#8ed9ff', electric = '#f6db7c';

  window.makePowerPlantPainter = canvas => {
    const ctx = canvas.getContext('2d', {alpha:false});
    if (!ctx) return () => {};
    let labels, selected, time, working, feeding;

    function polygon(points,fill,edge) {
      ctx.beginPath();
      points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (edge) {
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function line(points,color,weight=1,dash=[]) {
      ctx.beginPath();
      points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    function ellipse(x,y,rx,ry,fill) {
      ctx.beginPath();
      ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      ctx.fillStyle = fill;
      ctx.fill();
    }

    function gradient(x,y,x2,y2,colors) {
      const paint = ctx.createLinearGradient(x,y,x2,y2);
      colors.forEach((color,i) => paint.addColorStop(i/(colors.length-1),color));
      return paint;
    }

    function rect(x,y,w,h,fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(x,y,w,h);
    }

    function box(x,y,w,h,depth,colors) {
      const [face,top,side] = colors;
      const dy = depth * .45;
      polygon([[x,y],[x+depth,y-dy],[x+w+depth,y-dy],[x+w,y]],top);
      polygon([[x+w,y],[x+w+depth,y-dy],[x+w+depth,y+h-dy],[x+w,y+h]],side);
      rect(x,y,w,h,face);
      line([[x,y],[x+w,y],[x+w+depth,y-dy]],'#ceecff45');
    }

    function label(x,y,text,index) {
      if (!labels && index !== selected) return;
      ctx.font = labels ? '600 18px Arial' : '600 25px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const w = ctx.measureText(text).width+22;
      ctx.beginPath();
      const h = labels ? 29 : 39;
      ctx.roundRect(x-w/2,y-h/2,w,h,7);
      ctx.fillStyle = index === selected ? '#21626a' : '#102936ed';
      ctx.fill();
      ctx.strokeStyle = index === selected ? '#95fce1' : '#7da8ae83';
      ctx.lineWidth = index === selected ? 2 : 1;
      ctx.stroke();
      ctx.fillStyle = '#effcff';
      ctx.fillText(text,x,y+.5);
    }

    function backdrop(tone,land) {
      rect(0,0,width,height,gradient(0,0,0,height,[tone,'#224b59','#183548']));
      polygon([[0,278],[125,174],[211,214],[326,166],[474,241],[629,169],[750,207],[940,155],[940,396],[0,396]],'#466e76');
      polygon([[0,296],[120,236],[238,257],[422,201],[534,243],[682,220],[814,261],[940,232],[940,412],[0,412]],'#2c5964');
      ellipse(470,414,421,36,'#0b233c65');
      polygon([[32,389],[790,389],[905,326],[905,348],[790,422],[32,420]],'#12303e');
      polygon([[32,389],[790,389],[905,326],[155,304]],land,'#567b82');
      line([[34,392],[790,392],[904,329]],'#87a2a45f',2);
    }

    function tube(points,color,{thick=15,moving=working}={}) {
      line(points,'#192f3e',thick+6);
      line(points,color+'a0',thick);
      line(points,'#edfbff2d',Math.max(thick*.34,2));
      if (moving) {
        ctx.lineDashOffset = -time*55;
        line(points,'#f4ffffd6',Math.max(thick*.25,1.7),[7,14]);
        ctx.lineDashOffset = 0;
      }
    }

    function cable(points,color,moving=working) {
      line(points,'#122635',6);
      line(points,color+'ad',3);
      if (moving) {
        ctx.lineDashOffset = -time*100;
        line(points,'#fff6bd',3,[6,17]);
        ctx.lineDashOffset = 0;
      }
    }

    const steel = ['#567488','#a3bec7','#3d576c'];
    const brass = ['#9e653d','#d9a76d','#674630'];

    function generator(x,y) {
      ellipse(x+8,y+34,59,12,'#122c39a8');
      box(x-45,y+17,88,13,16,steel);
      box(x-38,y-27,71,47,13,['#936344','#e6be78','#684433']);
      for (const dx of [-24,-12,0,12]) line([[x+dx,y-20],[x+dx,y+12]],'#efd09b70',3);
      ellipse(x+24,y-4,21,20,'#122c3f');
      ellipse(x+24,y-4,15,14,working ? '#ffdd8a' : '#97816c');
      line([[x+25,y-13],[x+20,y-3],[x+26,y-3],[x+22,y+5]],'#62462f',2);
    }

    function rotor(x,y,r) {
      ellipse(x,y,r+7,r+7,'#385468');
      ellipse(x,y,r+3,r+3,'#a7c4c9');
      ellipse(x,y,r,r,'#142f43');
      ctx.save();
      ctx.translate(x,y);
      if (working) ctx.rotate(time*4.5);
      for (let blade=0;blade<5;blade++) {
        polygon([[4,-4],[r-3,-6],[r-6,1],[9,7]],'#9cdbf0');
        ctx.rotate(Math.PI*2/5);
      }
      ctx.restore();
      ellipse(x,y,5,5,'#dff8fa');
    }

    function pylon(x,y,h) {
      const top = y-h;
      line([[x-35,y],[x-6,top],[x+6,top],[x+35,y]],'#253e4e',7);
      line([[x-35,y],[x-6,top],[x+6,top],[x+35,y]],'#9bb8c1',3);
      for (let i=1;i<=4;i++) {
        const dy = i*h/5, reach = 6+dy*.22;
        line([[x-reach,top+dy],[x+reach,top+dy+12],[x+reach,top+dy],[x-reach,top+dy+12]],'#789eae',2);
      }
      line([[x-38,top+16],[x+38,top+16]],'#c3d7da',4);
      line([[x-30,top+42],[x+30,top+42]],'#a9c5c9',4);
      for (const dx of [-30,30]) ellipse(x+dx,top+17,4,6,'#e0bc80');
      line([[x+29,top+17],[x+72,top+36],[x+104,top+31]],'#c6d1b586',1.4);
    }

    function vessel(x,y,w,h,colors) {
      rect(x-w/2,y,w,h,gradient(x-w/2,0,x+w/2,0,colors));
      ellipse(x,y,w/2,10,colors[1]);
      ellipse(x,y+h,w/2,10,colors[0]);
      line([[x-w*.28,y+8],[x-w*.28,y+h-7]],'#effaff50',2);
    }

    function coolingTower(x,y) {
      ellipse(x+1,y+6,63,15,'#102b3a88');
      const silhouette = gradient(x-50,0,x+50,0,['#516d83','#ccd5da','#9daebd','#516d83']);
      ctx.beginPath();
      ctx.moveTo(x-42,y);
      ctx.bezierCurveTo(x-18,y-53,x-22,y-78,x-38,y-124);
      ctx.lineTo(x+38,y-124);
      ctx.bezierCurveTo(x+22,y-78,x+18,y-53,x+42,y);
      ctx.closePath();
      ctx.fillStyle = silhouette;
      ctx.fill();
      ellipse(x,y,42,9,'#8ea5b2');
      ellipse(x,y-125,38,9,'#d4e0e4');
      ellipse(x,y-126,31,5,'#334d60');
      if (!working) return;
      for (let i=0;i<4;i++) {
        const rise = (time*.46+i*.25)%1;
        ellipse(x+rise*23,y-142-rise*70,12+rise*20,6+rise*11,`rgba(216,240,247,${(1-rise)*.23})`);
      }
    }

    function hydro() {
      backdrop('#102a44','#476c65');
      polygon([[0,204],[177,191],[304,206],[304,291],[103,317],[0,294]],gradient(0,190,0,320,['#65c4d6','#247899','#20506f']));
      polygon([[385,373],[530,349],[640,345],[729,366],[909,346],[846,398],[605,427],[451,401]],gradient(0,345,0,420,['#56b6cb','#236584']));
      for (let i=0;i<6;i++) {
        const x = 20+i*42+(feeding ? time*24%24 : 0);
        line([[x,241+i%3*14],[x+31,238+i%3*14]],'#c8f6ff92',2);
      }
      polygon([[272,152],[338,158],[328,312],[287,341],[255,320]],gradient(254,0,338,0,['#65818d','#c2c8c4','#78959a']));
      polygon([[254,157],[297,136],[354,145],[338,158],[272,153]],'#b4c4c5');
      line([[277,173],[268,294]],'#dae5de84',4);
      const pipe = [[226,226],[290,222],[332,245],[385,302],[474,302],[502,347],[556,365],[685,368]];
      tube(pipe,water,{thick:19,moving:feeding});
      box(397,249,206,95,25,['#405c70','#85a8ad','#2c4a5f']);
      rect(410,267,190,61,'#294459');
      tube(pipe.slice(4),water,{thick:13,moving:feeding});
      line([[460,302],[530,302]],'#b9ccd5',10);
      rotor(470,302,24);
      generator(550,301);
      cable([[582,278],[666,278],[730,257],[763,238]],electric);
      pylon(763,359,137);
      label(136,181,'Hồ chứa',0);
      label(346,271,'Ống áp lực',1);
      label(454,358,'Tuabin',2);
      label(559,236,'Máy phát',3);
      label(773,200,'Lưới điện',4);
    }

    function coal() {
      backdrop('#202d42','#716d5d');
      box(225,249,105,108,17,['#5a606b','#8d9698','#3e4b59']);
      vessel(249,166,30,104,['#765859','#bb9290','#6d5159']);
      for (let i=0;i<3;i++) rect(235,179+i*24,28,7,'#d1ada2');
      ellipse(249,165,14,5,'#4a4250');
      polygon([[52,346],[88,294],[125,286],[155,307],[184,346]],'#243141','#5c6771');
      for (const [x,y] of [[83,328],[108,316],[130,333],[151,314],[111,338]]) {
        polygon([[x-9,y],[x-4,y-8],[x+6,y-7],[x+12,y+2],[x-1,y+5]],'#495767');
      }
      const belt = [[126,304],[210,287],[303,242]];
      tube(belt,'#aa927e',{thick:13,moving:feeding});
      box(295,216,99,133,16,['#536a7d','#9aaeb5','#425260']);
      rect(311,239,59,80,gradient(312,246,364,312,feeding ? ['#ffce85','#d76641','#65364a'] : ['#6e5d5c','#484758','#36434c']));
      for (let i=0;i<3;i++) line([[316+i*21,229],[316+i*21,325]],'#d7c5aa',2);
      tube([[361,216],[361,176],[502,176],[527,228],[537,258]],steam);
      tube([[547,270],[547,337],[483,345],[355,345],[355,319]],water);
      box(500,314,107,42,15,['#498193','#83b1b9','#326277']);
      for (let i=0;i<6;i++) line([[513+i*14,321],[513+i*14,350]],'#c4e1df75',2);
      line([[550,259],[653,259]],'#aec3c5',9);
      rotor(544,259,27);
      generator(646,259);
      cable([[681,238],[729,238],[778,202],[816,207]],electric);
      pylon(815,360,169);
      label(113,367,'Than',0);
      label(348,145,'Lò hơi',1);
      label(520,211,'Tuabin hơi',2);
      label(651,199,'Máy phát',3);
      label(552,380,'Bình ngưng',4);
      label(824,160,'Lưới điện',5);
    }

    function nuclear() {
      backdrop('#142a46','#5a716d');
      box(94,233,178,123,17,['#748997','#bbcad0','#475f76']);
      ctx.beginPath();
      ctx.ellipse(183,234,89,88,0,Math.PI,Math.PI*2);
      ctx.fillStyle = gradient(94,0,272,0,['#527389','#c3d5d6','#687f97']);
      ctx.fill();
      rect(111,240,142,98,'#253f56');
      vessel(175,218,62,102,['#69596d','#d09783','#665979']);
      rect(151,255,48,44,'#543d57');
      for (const dx of [-13,0,13]) line([[175+dx,253],[175+dx,290]],feeding ? '#ffc786' : '#b29ba2',4);
      vessel(366,194,75,128,['#416c81','#9cc5c7','#577886']);
      tube([[199,237],[295,237],[295,203],[341,203]],primary);
      tube([[342,288],[292,288],[290,310],[198,310]],primary,{thick:12});
      tube([[385,201],[416,166],[501,166],[535,231]],steam);
      tube([[545,264],[545,337],[469,344],[387,344],[385,306]],'#92d6fc',{thick:12});
      box(513,322,101,42,17,['#4c8497','#8ec0c3','#397080']);
      line([[549,249],[642,249]],'#c2d7d7',9);
      rotor(545,249,25);
      generator(638,249);
      tube([[605,349],[690,349],[762,312]],water,{thick:11});
      tube([[761,326],[700,373],[596,364]],water,{thick:9});
      coolingTower(764,330);
      cable([[675,220],[724,185],[785,184],[839,149]],electric);
      pylon(853,303,167);
      label(174,128,'Lò phản ứng',0);
      label(365,366,'Bộ sinh hơi',1);
      label(577,203,'Tuabin · Máy phát',2);
      label(559,398,'Bình ngưng',3);
      label(759,180,'Giải nhiệt',4);
      label(850,107,'Lưới điện',5);
    }

    function solarPanel(x,y) {
      line([[x+8,y+25],[x+8,y+45],[x+91,y+45],[x+91,y+25]],'#6f95a4',5);
      const face = [[x,y+26],[x+28,y-17],[x+132,y-17],[x+104,y+26]];
      polygon(face,gradient(x,y-18,x+129,y+26,['#8abbdc','#2e5b9e','#153d6f']),'#aad9ec');
      for (const offset of [26,52,78]) line([[x+offset,y+26],[x+offset+28,y-17]],'#9ac9eaa0');
      for (const [dx,dy] of [[7,15],[14,4],[21,-7]]) line([[x+dx,y+dy],[x+104+dx,y+dy]],'#a4d3e0a8');
      line([[x,y+27],[x+104,y+27],[x+132,y-16]],'#d1eee9',2);
    }

    function solar() {
      backdrop('#173656','#536e68');
      const halo = ctx.createRadialGradient(160,100,13,160,100,feeding ? 94 : 65);
      halo.addColorStop(0,feeding ? '#ffe3a6aa' : '#becbd980');
      halo.addColorStop(1,'#eac99900');
      ellipse(160,100,94,94,halo);
      ellipse(160,100,31,31,feeding ? '#ffe1a3' : '#a6b1bc');
      if (feeding) {
        for (const dx of [0,49,98]) {
          ctx.lineDashOffset = -time*80;
          line([[181+dx*.12,135+dx*.02],[252+dx*2.8,224]],'#ffdf93be',2,[10,9]);
          ctx.lineDashOffset = 0;
        }
      }
      for (let row=0;row<2;row++) {
        for (let col=0;col<3;col++) {
          const x = 207+col*138-row*33;
          const y = 248+row*73;
          cable([[x+82,y+24],[x+82,y+50],[624,y+50],[661,302]],charge);
          solarPanel(x,y);
        }
      }
      box(644,278,70,73,17,steel);
      rect(658,291,41,20,working ? '#9be2c9' : '#354e65');
      line([[663,302],[671,302],[675,298],[680,306],[686,302],[695,302]],'#234a5c',1.5);
      cable([[716,299],[750,299],[778,264],[811,247]],electric);
      pylon(816,359,133);
      label(164,42,'Ánh sáng',0);
      label(415,202,'Dàn quang điện',1);
      label(674,375,'Biến tần',2);
      label(827,190,'Lưới điện',3);
    }

    function wind(values) {
      backdrop('#163344','#51746b');
      if (feeding) {
        for (let i=0;i<6;i++) {
          const x = (time*57+i*127)%700;
          const y = 102+i%3*31;
          line([[x,y],[x+72,y],[x+94,y+8]],'#b1e9e267',2);
        }
      }
      const layouts = {
        1:[[474,377,1.2]],
        3:[[269,356,.79],[554,342,.88],[413,391,1.13]],
        5:[[235,341,.67],[430,333,.69],[613,338,.72],[324,380,.91],[505,382,.97]]
      };
      const posts = layouts[values.count];
      posts.forEach(([x,y]) => cable([[x,y],[x,y+13],[690,y+13],[728,362]],electric));
      posts.forEach(([x,y,scale]) => {
        const hub = y-160*scale;
        ellipse(x+12,y+2,29*scale,8*scale,'#264955a0');
        polygon([[x-10*scale,y],[x-5*scale,hub],[x+5*scale,hub],[x+10*scale,y]],gradient(x-10,0,x+10,0,['#638a9c','#e5eeeb','#789daf']));
        box(x-6*scale,hub-10*scale,33*scale,15*scale,7*scale,['#c0d1d1','#eaf3ee','#7a99a4']);
        ctx.save();
        ctx.translate(x,hub);
        ctx.scale(scale,scale);
        ctx.rotate(-.12 + (working ? time*Math.min(values.speed/5,2.4) : 0));
        for (let blade=0;blade<3;blade++) {
          polygon([[-5,-7],[-8,-25],[-3,-65],[3,-80],[5,-52],[6,-20],[4,-6]],'#e7f8f6','#a0c3ce');
          ctx.rotate(Math.PI*2/3);
        }
        ctx.restore();
        ellipse(x,hub,8*scale,8*scale,working ? '#bcf4e3' : '#a0bbbf');
      });
      box(712,327,53,34,10,steel);
      cable([[765,344],[784,306],[818,239]],electric);
      pylon(820,365,143);
      label(124,139,'Gió',0);
      label(posts[0][0],posts[0][1]-242*posts[0][2],'Cánh tuabin',1);
      label(posts.at(-1)[0]+66,posts.at(-1)[1]-130*posts.at(-1)[2],'Máy phát',2);
      label(830,195,'Lưới điện',3);
    }

    const scenes = {hydro,coal,nuclear,solar,wind};

    return (key,{values,active,input,output,step,elapsed}) => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1,2);
      const backingWidth = Math.round(w*ratio), backingHeight = Math.round(h*ratio);
      if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
        canvas.width = backingWidth;
        canvas.height = backingHeight;
      }
      ctx.setTransform(ratio,0,0,ratio,0,0);
      rect(0,0,w,h,'#152e3b');
      const scale = Math.min(w/width,h/height);
      ctx.translate((w-width*scale)/2,(h-height*scale)/2);
      ctx.scale(scale,scale);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      labels = w > 510;
      selected = step;
      time = elapsed;
      feeding = active && input > 0;
      working = active && output > 0;
      scenes[key](values);
    };
  };
})();
