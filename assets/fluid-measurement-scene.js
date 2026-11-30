(() => {
  'use strict';

  window.makeFluidMeasurementPainter=canvas=>{
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx) return ()=>{};
    function gradient(x,y,x2,y2,colors) {
      const fill=ctx.createLinearGradient(x,y,x2,y2);
      colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
      return fill;
    }
    function block(x,y,w,h,r,color,edge) {
      ctx.beginPath();
      ctx.roundRect(x,y,w,h,r);
      ctx.fillStyle=color;
      ctx.fill();
      if(edge) {ctx.strokeStyle=edge;ctx.lineWidth=1.8;ctx.stroke();}
    }
    function line(points,color,width=1,dashes=[]) {
      ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.setLineDash(dashes);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function oval(x,y,rx,ry,color) {
      ctx.beginPath();
      ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      ctx.fillStyle=color;
      ctx.fill();
    }
    function label(x,y,text,align='center',color='#d8eef9',size=18) {
      ctx.fillStyle=color;
      ctx.font=`700 ${size}px Arial`;
      ctx.textAlign=align;
      ctx.textBaseline='middle';
      ctx.fillText(text,x,y);
    }
    const W=930,H=580;
    function bench() {
      for(let x=85;x<860;x+=40)line([[x,37],[x,526]],'#95bfd818');
      for(let y=37;y<526;y+=40)line([[73,y],[857,y]],'#95bfd818');
      oval(465,537,318,24,'#071f3280');
      block(199,510,541,24,8,gradient(0,510,0,534,['#8ba9b9','#41617a','#2b465d']),'#7c97ac');
    }
    function surface({progress,force,diameter}) {
      const x=468, surfaceY=303;
      const y=progress<.25?244+59*progress/.25:303-59*Math.min(1,(progress-.25)/.75);
      const radius=69*(diameter/50);
      const tension=progress>.25&&progress<.77;
      block(246,78,21,428,5,gradient(246,0,267,0,['#6f8fa3','#c1d5d9','#597b91']),'#8baabe');
      block(249,75,231,15,5,gradient(0,75,0,90,['#b4cbd3','#627e97']));
      block(445,88,46,25,5,'#486b82','#a0bbcb');
      block(390,107,156,88,13,gradient(390,107,546,195,['#7c9db4','#3c5b76','#253e56']),'#aac5d5');
      block(401,130,134,46,6,'#092430','#85aaba');
      label(x,151,force.toFixed(2).replace('.',',')+' mN','center','#a7f3de',23);
      label(x,119,'LỰC KẾ','center','#f0f4f7',13);
      line([[x,196],[x,y-32]],'#d6e7ec',2.6);
      line([[x,y-32],[x-radius*.62,y-6]],'#cfdee5',2.2);
      line([[x,y-32],[x+radius*.62,y-6]],'#cfdee5',2.2);
      block(322,281,292,222,11,gradient(322,281,614,503,['#c0e7ef3b','#bae4ff46','#94c3ee38']),'#a8c9da');
      oval(x,282,146,18,'#a3d7ef52');
      block(327,surfaceY,282,185,5,gradient(0,surfaceY,0,489,['#54c7edb4','#3e8bc3aa','#305b90bb']));
      oval(x,487,141,13,'#5396c4af');
      oval(x,surfaceY,141,17,gradient(0,surfaceY-17,0,surfaceY+17,['#96e4f3','#59c5e2','#5caada']));
      for(let i=0;i<6;i++) {
        line([[341,332+i*24],[359,332+i*24]],'#bcdfec99',1.6);
        line([[591,332+i*24],[603,332+i*24]],'#bde5ea80');
      }
      if(tension) {
        ctx.beginPath();
        ctx.moveTo(x-radius,y+6);
        ctx.bezierCurveTo(x-radius*1.15,y+29,x-radius*1.05,surfaceY+8,x-radius*1.42,surfaceY+1);
        ctx.lineTo(x+radius*1.42,surfaceY+1);
        ctx.bezierCurveTo(x+radius*1.05,surfaceY+8,x+radius*1.10,y+29,x+radius,y+6);
        ctx.closePath();
        ctx.fillStyle=gradient(0,y,0,surfaceY+5,['#b5fcf0ce','#73cfeacc','#79b9e65f']);
        ctx.fill();
        line([[x-radius*1.35,surfaceY],[x-radius,surfaceY+6],[x+radius,surfaceY+6],[x+radius*1.35,surfaceY]],'#a1edfaad',1.5);
      }
      ctx.beginPath();
      ctx.ellipse(x,y,radius,12,0,0,Math.PI*2);
      ctx.strokeStyle='#343f50';
      ctx.lineWidth=7;
      ctx.stroke();
      ctx.strokeStyle='#e3e5e6';
      ctx.lineWidth=3.5;
      ctx.stroke();
      label(633,y-17,'Vòng kim loại','left');
      line([[x+radius+7,y],[616,y],[628,y-13]],'#9cc6dc');
      label(637,420,'Nước 20 °C','left');
      line([[609,419],[629,419]],'#a9d4e3');
      line([[333,314],[333,469],[341,486]],'#d5f3fb9c',3);
    }
    function viscosity({distance,gateA,gateB,fluid,phase}) {
      const x=468, top=115, bottom=489;
      const y=d=>top+(bottom-top)*d/.25;
      block(390,81,156,411,13,gradient(390,0,546,0,['#8bb7c996','#d1edec34','#86b6da7a']),'#c2dfec');
      block(397,top,142,bottom-top-4,7,gradient(397,0,539,0,fluid.colors));
      oval(x,top,71,13,fluid.surface);
      oval(x,82,78,16,'#93b8ce');
      oval(x,81,67,10,'#14374c');
      oval(x,bottom-3,70,9,'#a8c9d24f');
      line([[407,126],[407,465]],'#cce9ee85',3);
      block(364,484,208,27,8,gradient(0,485,0,510,['#758eac','#39556e']));
      for(let i=0;i<=25;i++) {
        const yy=y(i/100);
        line([[376,yy],[i%5===0?354:367,yy]],'#b3d1e0',i%5===0?2:1);
        if(i%5===0)label(344,yy,String(i),'right','#d9eef8',16);
      }
      label(353,93,'cm','center','#d9eef8',15);
      for(const [index,amount] of [gateA,gateB].entries()) {
        const yy=y(amount);
        const crossed=phase>index;
        const tint=crossed?'#9eedd3':'#e2bd7d';
        block(370,yy-13,28,26,5,'#5c718b',tint);
        block(538,yy-13,28,26,5,'#5c718b',tint);
        line([[397,yy],[538,yy]],tint,1.8,[6,4]);
        oval(390,yy,5,5,tint);
        oval(545,yy,5,5,tint);
        line([[568,yy],[590,yy]],'#9cbfd0');
        label(603,yy,'Mốc '+(index+1),'left',tint);
      }
      const ballY=y(distance);
      const gleam=ctx.createRadialGradient(x-3,ballY-4,1,x,ballY,11);
      gleam.addColorStop(0,'#eefaff');
      gleam.addColorStop(.36,'#a7bfd2');
      gleam.addColorStop(1,'#233d57');
      oval(x+2,ballY+3,11,11,'#14364a74');
      oval(x,ballY,10,10,gleam);
      label(606,142,fluid.name,'left','#d8edf8',17);
      line([[548,143],[589,143]],'#a8c5d2');
    }

    return (type,state)=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const dpr=Math.min(devicePixelRatio||1,2);
      const bw=Math.round(w*dpr),bh=Math.round(h*dpr);
      if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.lineCap=ctx.lineJoin='round';
      ctx.fillStyle=gradient(0,0,0,h,['#102336','#1c4156','#112a3f']);
      ctx.fillRect(0,0,w,h);
      const scale=Math.min(w/W,h/H);
      ctx.translate((w-W*scale)/2,(h-H*scale)/2);
      ctx.scale(scale,scale);
      bench();
      if(type==='surface-tension')surface(state);
      else viscosity(state);
    };
  };
})();
