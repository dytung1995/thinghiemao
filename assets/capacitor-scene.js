(() => {
  'use strict';

  window.makeCapacitorView = canvas => {
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)return ()=>{};
    const positive='#ee8673', negative='#9fb5c7', midpoint='#e6b273';
    function gradient(x,y,x2,y2,colors) {
      const fill=ctx.createLinearGradient(x,y,x2,y2);
      colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
      return fill;
    }
    function box(x,y,w,h,r,fill,edge) {
      ctx.beginPath();
      ctx.roundRect(x,y,w,h,r);
      ctx.fillStyle=fill;
      ctx.fill();
      if(edge) {ctx.strokeStyle=edge;ctx.lineWidth=1.5;ctx.stroke();}
    }
    function path(points,stroke,width=1) {
      ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.strokeStyle=stroke;
      ctx.lineWidth=width;
      ctx.stroke();
    }
    function shape(points,fill) {
      ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.closePath();
      ctx.fillStyle=fill;
      ctx.fill();
    }
    function oval(x,y,a,b,fill) {
      ctx.beginPath();
      ctx.ellipse(x,y,a,b,0,0,Math.PI*2);
      ctx.fillStyle=fill;
      ctx.fill();
    }
    function label(x,y,text,size=19,color='#dcedf5') {
      ctx.font=`700 ${size}px Arial`;
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillStyle=color;
      ctx.fillText(text,x,y);
    }
    function wire(points,color) {
      path(points,'#142c40',10);
      path(points,color,6);
      path(points,color+'9a',2);
    }
    function terminal(x,y,color) {
      oval(x,y+2,10,8,'#12293b');
      oval(x,y,8,8,color);
      oval(x-2,y-3,2.8,2.8,'#f1f9ff9a');
    }
    function shell(x,y,w,h,colors) {
      shape([[x,y],[x+13,y-9],[x+w+13,y-9],[x+w,y]],colors[1]);
      shape([[x+w,y],[x+w+13,y-9],[x+w+13,y+h-9],[x+w,y+h]],colors[2]);
      box(x,y,w,h,5,colors[0],'#385b74');
    }
    function capacitor(x,top,bottom,name,value,voltage,scale=1) {
      const center=(top+bottom)/2, height=46*scale,w=46*scale;
      wire([[x,top],[x,bottom]],'#a6b6bc');
      box(x-w/2,center-height/2,w,height,3,gradient(x-w/2,0,x+w/2,0,['#214d64','#477e96','#1b4258']));
      oval(x,center-height/2,w/2,8*scale,gradient(x-w/2,0,x+w/2,0,['#638697','#c9d5d9','#6a8e9e']));
      oval(x,center+height/2,w/2,7*scale,'#294d61');
      box(x+w*.22,center-height/2+7,w*.13,height-8,2,'#75a6bba5');
      label(x-2,center+1,name,17*scale,'#e6f4fc');
      terminal(x,top,positive);
      terminal(x,bottom,negative);
      label(x+55,center-9,value,16*scale,'#e0ebf3');
      label(x+55,center+12,voltage,16*scale,'#9debdc');
    }
    const deck=['#3b5d78','#738fa3','#284760'];
    return ({mode,stage,capacity1,capacity2,resistance,voltage1,voltage2})=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const dpr=Math.min(devicePixelRatio||1,2);
      const bw=Math.round(w*dpr),bh=Math.round(h*dpr);
      if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.lineCap=ctx.lineJoin='round';
      ctx.fillStyle=gradient(0,0,0,h,['#102539','#1c4157']);
      ctx.fillRect(0,0,w,h);
      const scale=Math.min(w/1000,h/370);
      ctx.translate((w-1000*scale)/2,(h-370*scale)/2);
      ctx.scale(scale,scale);
      oval(501,335,454,24,'#0b203383');
      box(39,66,913,258,16,gradient(40,65,950,324,['#476981','#304b65','#354f67']),'#829dac');
      path([[56,325],[930,325]],'#18374e',6);
      for(const x of [62,930])for(const y of [86,305]) {
        oval(x,y,6,6,'#a7bdc8');
        path([[x-3,y+3],[x+3,y-3]],'#4a667a',1.5);
      }
      shell(75,111,130,140,deck);
      shell(292,98,123,137,deck);
      shell(466,110,143,123,deck);

      // Both switch positions share the same resistor. The discharge contact goes to the return rail.
      wire([[183,218],[245,218],[245,125],[312,125]],positive);
      wire([[125,231],[125,302],[895,302]],negative);
      wire([[312,208],[270,208],[270,302]],negative);
      wire([[395,166],[469,166]],stage==='charge'?positive:stage==='discharge'?midpoint:'#b6c6ce');
      wire([[605,166],[666,166],[666,137],[765,137]],stage==='discharge'?midpoint:positive);

      label(139,134,'NGUỒN DC',16);
      box(91,159,98,37,5,'#102637','#7293a6');
      label(140,177,'6,00 V',23,'#9ff1ba');
      terminal(183,218,positive);
      terminal(125,231,negative);
      label(162,217,'+',14,'#ffb8ab');
      label(142,231,'−',15);

      terminal(312,125,positive);
      terminal(312,208,negative);
      terminal(395,166,midpoint);
      const switchTip=stage==='charge'?[312,125]:stage==='discharge'?[312,208]:[326,166];
      path([[395,166],switchTip],'#253f55',13);
      path([[395,164],switchTip],'#e2bc77',8);
      terminal(395,166,'#e9c47c');
      label(343,109,'NẠP',13,'#ffc3aa');
      label(346,225,'XẢ',13);
      label(354,264,'Công tắc',17);

      label(536,129,'ĐIỆN TRỞ R',16);
      path([[477,166],[596,166]],'#cbd9d9',4);
      box(492,150,90,32,9,gradient(0,150,0,182,['#f0cc8d','#b59156','#8c713e']));
      for(const [x,c] of [[505,'#5c3d35'],[520,'#c56648'],[532,'#925338'],[568,'#edce84']])
        box(x,152,5,28,1,c);
      terminal(469,166,positive);
      terminal(605,166,positive);
      label(537,207,resistance,19,'#e3f5ff');

      label(812,101,mode==='single'?'MỘT TỤ':mode==='parallel'?'SONG SONG':'NỐI TIẾP',18);
      if(mode==='single'){
        wire([[765,137],[765,160]],positive);
        wire([[765,253],[765,302]],negative);
        capacitor(765,160,253,'C₁',capacity1,voltage1);
      } else if(mode==='parallel'){
        wire([[765,137],[865,137],[865,160]],positive);
        wire([[765,137],[765,160]],positive);
        wire([[765,253],[765,302]],negative);
        wire([[865,253],[865,302]],negative);
        capacitor(765,160,253,'C₁',capacity1,voltage1,.84);
        capacitor(865,160,253,'C₂',capacity2,voltage2,.84);
      } else {
        wire([[765,137],[790,137],[790,145]],positive);
        wire([[790,206],[790,221]],midpoint);
        wire([[790,282],[790,302]],negative);
        capacitor(790,145,206,'C₁',capacity1,voltage1,.76);
        capacitor(790,221,282,'C₂',capacity2,voltage2,.76);
      }
      label(570,344,'Mạch RC',17,'#cde3f0');
    };
  };
})();
