(() => {
  'use strict';

  const geometry = {
    x:470, crankY:482, radius:62, rod:222, crownOffset:26,
    roof:141, left:387, right:553, exhaustTop:248, transferTop:275
  };
  const fresh = '#6de1ff', hot = '#ffc475', burnt = '#cdd4e2';

  function makePainter(canvas) {
    const ctx = canvas.getContext('2d',{alpha:false});
    if (!ctx) return () => {};

    function gradient(x,y,x2,y2,colors) {
      const fill = ctx.createLinearGradient(x,y,x2,y2);
      colors.forEach((color,i) => fill.addColorStop(i/(colors.length-1),color));
      return fill;
    }

    function path(points,color,width=1,dash=[]) {
      ctx.beginPath();
      points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    function slab(x,y,w,h,r,fill,edge) {
      ctx.beginPath();
      ctx.roundRect(x,y,w,h,r);
      ctx.fillStyle = fill;
      ctx.fill();
      if (edge) {
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    function circle(x,y,r,fill) {
      ctx.beginPath();
      ctx.arc(x,y,r,0,2*Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
    }

    function text(x,y,label,color,align='center',size=16) {
      ctx.font = `700 ${size}px Arial`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(label,x,y);
    }

    function annotation(x,y,label,toX,toY,align='left') {
      const start = align==='left'? x-9 : x+9;
      path([[start,y],[start+(align==='left'?-19:19),y],[toX,toY]],'#7499b0',1.3);
      circle(toX,toY,3.4,'#a8cfdd');
      text(x,y,label,'#b8d7e8',align);
    }

    function channel(points,color,on,angle) {
      path(points,'#173344',34);
      path(points,'#95b0c0',27);
      path(points,'#293e55',21);
      if (!on) return;
      path(points,color+'87',16);
      ctx.lineDashOffset = -angle*.65;
      path(points,color,4,[8,11]);
      ctx.lineDashOffset = 0;
      const [x,y] = points.at(-1), [sx,sy] = points.at(-2);
      const length = Math.hypot(x-sx,y-sy);
      const vx = (x-sx)*5/length, vy = (y-sy)*5/length;
      path([[x-vx-vy,y-vy+vx],[x,y],[x-vx+vy,y-vy-vx]],color,3);
    }

    return state => {
      const w=canvas.clientWidth, h=canvas.clientHeight;
      if (!w || !h) return;
      const dpr=Math.min(devicePixelRatio || 1,2);
      const bw=Math.round(w*dpr), bh=Math.round(h*dpr);
      if (canvas.width!==bw || canvas.height!==bh) {
        canvas.width=bw;
        canvas.height=bh;
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.lineCap=ctx.lineJoin='round';
      ctx.fillStyle=gradient(0,0,0,h,['#112437','#213e52','#112a3e']);
      ctx.fillRect(0,0,w,h);

      const scale = Math.min(w/940,h/588);
      ctx.translate((w-940*scale)/2,(h-588*scale)/2);
      ctx.scale(scale,scale);
      const {x,crankY,roof,left,right,exhaustTop,transferTop} = geometry;
      const {mode,crown,pinY,shaftX,shaftY,radians,angle,intake,exhaust,transfer,spark,gas,down,dead,
        intakeLift,exhaustLift} = state;
      const four = mode===4, annotations=w>520;
      for(let px=80;px<920;px+=39) path([[px,35],[px,548]],'#aec8db12');
      for(let py=37;py<546;py+=39) path([[75,py],[865,py]],'#aec8db12');

      ctx.beginPath();
      ctx.ellipse(x,562,234,18,0,0,Math.PI*2);
      ctx.fillStyle='#091b2b80';
      ctx.fill();
      slab(303,545,334,17,6,gradient(0,545,0,562,['#849dac','#2b475e']),'#6a8b9c');
      slab(330,322,280,228,64,gradient(330,0,610,0,['#567083','#a2b8c1','#415e74']),'#b4c8ce');
      const crankFill = !four ?
        gradient(340,0,598,0,['#15445c','#236984','#15364d']) :
        gradient(346,0,598,0,['#253e54','#112637','#293f54']);
      slab(351,344,238,184,55,crankFill,'#122737');

      const metal=gradient(332,0,613,0,['#456076','#94afbd','#4f7288']);
      slab(334,125,272,254,12,metal,'#a8c0cb');
      for(let y=166;y<=361;y+=24) {
        slab(311,y,49,11,3,gradient(0,y,0,y+11,['#a2b8c3','#456278']));
        slab(579,y,50,11,3,gradient(0,y,0,y+11,['#a2b8c3','#456278']));
      }
      slab(left-9,roof-3,right-left+18,237,3,'#18374a','#769aa9');
      slab(left,roof,right-left,236,2,'#122e43');
      const fills = {
        fresh:['#4989b9','#65dafa','#317aa9'],
        compressed:['#1b527f','#3889bc','#205378'],
        hot:['#fff0ac','#f18c49','#a84137'],
        spent:['#7890a1','#adbbc8','#617887'],
        sweep:['#58cbec','#81b3c7','#a7adbb']
      };
      slab(left,roof,right-left,crown-roof,1,gradient(left,roof,right,crown,fills[gas]));
      for (let i=0;i<23;i++) {
        const height=crown-roof-12;
        const px=left+7+(i*47%150);
        const cy=roof+6+(((i*71+angle*.48)%113)/113)*height;
        circle(px,cy,1.7,i%3===0?'#ffffff68':'#ccecff45');
      }

      if (four) {
        channel([[231,105],[336,105],[397,135]],fresh,intake,angle);
        channel([[542,135],[608,105],[716,105]],burnt,exhaust,angle);
        slab(332,62,276,77,10,gradient(331,0,608,0,['#627e90','#b3cbd1','#58778c']),'#b6ced8');
        for (const [vx,lift] of [[397,intakeLift],[542,exhaustLift]]) {
          slab(vx-13,82,26,55,5,'#263e54','#648498');
          const vy = roof+lift;
          path([[vx,84+lift],[vx,vy]],'#d5e8e9',6);
          path([[vx-13,vy],[vx+13,vy]],'#19364b',8);
          path([[vx-12,vy-1],[vx+12,vy-1]],'#bfe0ec',3);
        }
      } else {
        slab(333,89,273,50,9,gradient(331,0,608,0,['#647e91','#a7beca','#57758c']),'#b6ced8');
        channel([[402,448],[310,448],[293,410],[293,306],[320,transferTop+7],[384,transferTop+7]],
          fresh,transfer,angle);
        channel([[554,exhaustTop+7],[634,exhaustTop+7],[674,exhaustTop+22],[725,exhaustTop+22]],
          burnt,exhaust,angle);
        channel([[229,423],[267,423],[301,464],[351,464]],fresh,intake,angle);
        path([[342,456],[351,intake?476:467]],'#bfe8dc',4);
        slab(left-4,transferTop,7,15,1,transfer?'#7de7ff':'#648492');
        slab(right-2,exhaustTop,8,16,1,exhaust?'#dae6ec':'#74929e');
      }

      const sparkTop=four?56:73;
      slab(x-9,sparkTop,18,70,4,gradient(x-8,0,x+10,0,['#8ba4b6','#f3f4e7','#9bb7c5']),'#a8c1d0');
      for(let yy=sparkTop+11;yy<sparkTop+43;yy+=8) path([[x-12,yy],[x+12,yy]],'#c5e0e4',3);
      path([[x,sparkTop+57],[x,roof+7],[x+7,roof+7]],'#e3ecec',3);

      circle(x,crankY,66,'#112637');
      circle(x,crankY,61,gradient(x-62,crankY-57,x+57,crankY+58,['#849ca7','#465f75','#8da5a8']));
      ctx.save();
      ctx.translate(x,crankY);
      ctx.rotate(radians);
      slab(-31,-57,62,115,24,gradient(-30,0,30,0,['#374f61','#adbdc2','#647d8d']),'#c0d2d5');
      circle(0,33,16,'#31495d');
      ctx.restore();
      circle(x,crankY,14,'#203c51');
      circle(x,crankY,8,'#8ba9bd');

      path([[shaftX,shaftY],[x,pinY]],'#122c41',23);
      path([[shaftX,shaftY],[x,pinY]],'#668598',17);
      path([[shaftX+2,shaftY],[x+2,pinY]],'#b4c9cc',6);
      circle(shaftX,shaftY,17,'#274359');
      circle(shaftX,shaftY,11,'#d4d9c9');
      circle(shaftX,shaftY,5,'#56778a');

      const pistonHeight = four ? 65 : 126;
      slab(left+2,crown,right-left-4,pistonHeight,7,gradient(left,0,right,0,['#5a7487','#ccdae0','#a1b5c0','#55758a']),'#d6e4e5');
      slab(left+1,crown,right-left-2,10,3,gradient(0,crown,0,crown+10,['#e4f3f3','#7fa3b5']));
      for(let yy=crown+15;yy<=crown+25;yy+=6) path([[left+5,yy],[right-5,yy]],'#304b61',2.4);
      slab(left+15,crown+33,right-left-30,pistonHeight-39,7,'#95aab55a');
      circle(x,pinY,17,'#526d80');
      circle(x,pinY,11,'#c5dbde');

      if (spark) {
        const glow=ctx.createRadialGradient(x,roof+9,1,x,roof+11,43);
        glow.addColorStop(0,'#fff0be');
        glow.addColorStop(.28,'#fda455bc');
        glow.addColorStop(1,'#fa804500');
        circle(x,roof+12,40,glow);
        for (const [dx,dy] of [[-23,13],[-14,28],[9,27],[27,10]]) {
          path([[x,roof+8],[x+dx*.45,roof+dy*.31],[x+dx,roof+dy]],'#ffe1a4',2.6);
        }
      }
      if (annotations) {
        if (four) annotation(277,392,'Thanh truyền',x-16,(shaftY+pinY)/2,'right');
        else annotation(665,406,'Thanh truyền',x+15,(shaftY+pinY)/2);
        annotation(650,471,'Trục khuỷu',x+41,crankY);
        annotation(653,crown+29,'Pít-tông',right-17,crown+26);
        annotation(576,49,'Bugi',x+7,sparkTop+6);
        if (four) {
          text(265,78,'Đường nạp','#a7e9ff');
          text(696,78,'Đường xả','#d4dce9');
        } else {
          text(231,399,'Van nạp','#a7e9ff');
          text(708,exhaustTop-18,'Cửa xả','#d4dce9');
          text(253,transferTop-14,'Cửa quét','#a7e9ff');
          annotation(273,516,'Cácte',385,507,'right');
        }
      }
      if (!dead) {
        const y=crown+6, sign=down?1:-1;
        path([[583,y-sign*19],[583,y+sign*13]],'#ecf6fb',2);
        path([[578,y+sign*7],[583,y+sign*13],[588,y+sign*7]],'#ecf6fb',2);
      }
    };
  }

  window.engineScene = {geometry,makePainter};
})();
