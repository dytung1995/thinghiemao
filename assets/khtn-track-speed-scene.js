(() => {
  'use strict';

  window.makeTrackSpeedScene = host => {
    const T = parent.THREE;
    if (!T) return null;

    const doc = host.ownerDocument;
    const canvas = doc.createElement('canvas');
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label','Mô hình 3D xe lăn, máng nghiêng, hai cổng quang điện và đồng hồ hiện số');
    const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-8,8,4.4,-4.4,.1,85);
    camera.position.set(2.45,10.5,25);
    camera.lookAt(0,1.84,0);
    scene.add(new T.HemisphereLight(0xffffff,0x8c98a4,1.95));
    const key = new T.DirectionalLight(0xfff3df,2.0);
    key.position.set(-5,11,6);
    key.castShadow=true;
    key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.5,far:25});
    key.shadow.normalBias=.04;
    key.shadow.radius=3;
    scene.add(key);
    const fill = new T.DirectionalLight(0xc8e5ff,.83);
    fill.position.set(4,6,-6);
    scene.add(fill);

    const material = (color,metalness=0,roughness=.48) =>
      new T.MeshStandardMaterial({color,metalness,roughness});
    const silver=material(0xbccddb,.56,.32);
    const trim=material(0xe5eff9,.31,.32);
    const railColor=material(0x466680,.40,.32);
    const dark=material(0x213950,.18,.42);
    const rubber=material(0x17202c,0,.81);
    const amber=material(0xd96421,.24,.30);
    const orange=material(0xffa951,.16,.32);
    const sources=[material(0x087b9d,.20,.39),material(0xb66020,.17,.40)];
    const cords=[material(0x125f7f,.12,.53),material(0xa35426,.13,.54)];
    const sensorGlass=new T.MeshBasicMaterial({color:0xa1e7ff});
    const detectedGlass=new T.MeshBasicMaterial({color:0x48edac});
    const beamMat = new T.MeshBasicMaterial({color:0xff6c49,transparent:true,opacity:.64});
    const beamGlow = new T.MeshBasicMaterial({color:0xff5c4a,transparent:true,opacity:.18,depthWrite:false});

    function mesh(root,geometry,paint,x,y,z) {
      const piece=new T.Mesh(geometry,paint);
      piece.position.set(x,y,z);
      piece.castShadow=piece.receiveShadow=true;
      root.add(piece);
      return piece;
    }
    function box(root,w,h,d,paint,x,y,z) {
      return mesh(root,new T.BoxGeometry(w,h,d),paint,x,y,z);
    }
    function cylinder(root,r,h,paint,x,y,z) {
      return mesh(root,new T.CylinderGeometry(r,r,h,24),paint,x,y,z);
    }
    function bevel(root,w,h,d,edge,paint,x,y,z) {
      const outline=new T.Shape();
      outline.moveTo(-w/2+edge,-h/2+edge);
      outline.lineTo(w/2-edge,-h/2+edge);
      outline.lineTo(w/2-edge,h/2-edge);
      outline.lineTo(-w/2+edge,h/2-edge);
      outline.closePath();
      const geometry=new T.ExtrudeGeometry(outline,{
        depth:d-2*edge,bevelEnabled:true,bevelSize:edge,bevelThickness:edge,bevelSegments:2
      });
      geometry.center();
      return mesh(root,geometry,paint,x,y,z);
    }
    function decal(root,w,h,x,y,z,pixelWidth,pixelHeight,paint) {
      const sheet=doc.createElement('canvas');
      sheet.width=pixelWidth;
      sheet.height=pixelHeight;
      const ctx=sheet.getContext('2d');
      const texture=new T.CanvasTexture(sheet);
      texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
      const plane=mesh(root,new T.PlaneGeometry(w,h),
        new T.MeshBasicMaterial({map:texture,transparent:true,toneMapped:false}),x,y,z);
      plane.castShadow=plane.receiveShadow=false;
      const write=data=>{
        ctx.clearRect(0,0,pixelWidth,pixelHeight);
        paint(ctx,data,pixelWidth,pixelHeight);
        texture.needsUpdate=true;
      };
      return {plane,write};
    }

    const ground=mesh(scene,new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.13}),0,-.18,0);
    ground.rotation.x=-Math.PI/2;
    ground.castShadow=false;
    bevel(scene,10.10,.30,3.36,.11,dark,0,.02,.24);
    bevel(scene,10.06,.14,3.31,.045,railColor,0,.20,.24);
    bevel(scene,9.93,.11,3.18,.038,material(0x8aabc3,.28,.42),0,.265,.24);
    for(const x of [-4.79,4.79]){
      for(const z of [-1.10,1.59]){
        cylinder(scene,.10,.04,silver,x,.34,z);
        box(scene,.092,.012,.015,dark,x,.365,z);
      }
    }

    const ramp=new T.Group();
    ramp.position.set(4.2,.79,.35);
    scene.add(ramp);
    const at=cm=>(cm-140)*.06;
    box(ramp,8.46,.12,.72,silver,-4.2,-.06,0);
    box(ramp,8.47,.18,.88,railColor,-4.2,-.19,0);
    for(const z of [-.38,.38]){
      box(ramp,8.48,.09,.075,trim,-4.2,.045,z);
      box(ramp,8.48,.075,.04,dark,-4.2,-.30,z);
    }
    for(const x of [-8.39,-.01]) bevel(ramp,.10,.22,.83,.04,dark,x,.115,0);

    const ruler=decal(ramp,8.45,.195,-4.2,-.18,.442,2048,66,(ctx,_,w,h)=>{
      ctx.fillStyle='#233f58';
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#f1f9ff';
      ctx.font='bold 27px sans-serif';
      ctx.textAlign='center';
      for(let cm=0;cm<=140;cm+=2){
        const x=12+cm/140*(w-24);
        const major=cm%20===0;
        ctx.fillRect(x,0,major?3:2,major?29:cm%10===0?20:12);
        if(major) ctx.fillText(cm,x+(cm===0?16:cm===140?-21:0),h-6);
      }
    });
    ruler.write();

    const supports=[7,133].flatMap(cm=>[-.27,.27].map(z=>{
      const foot=cylinder(scene,.16,.095,dark,0,.35,0);
      const sleeve=cylinder(scene,.10,1,railColor,0,0,0);
      const rod=cylinder(scene,.06,1,silver,0,0,0);
      return {cm,z,foot,sleeve,rod};
    }));

    const cart=new T.Group();
    ramp.add(cart);
    bevel(cart,.98,.21,.60,.055,amber,-.29,.287,0);
    bevel(cart,.90,.082,.55,.03,orange,-.29,.413,0);
    bevel(cart,.37,.032,.37,.012,dark,-.20,.464,0);
    box(cart,.262,.47,.054,dark,-.131,.696,0);
    box(cart,.028,.435,.057,trim,-.014,.698,0);
    const wheels=[-.31,.31].flatMap(z=>[-.58,.01].map(x=>{
      const wheel=new T.Group(), outer=Math.sign(z);
      wheel.position.set(x,.146,z);
      cart.add(wheel);
      cylinder(wheel,.132,.13,rubber,0,0,0).rotation.x=Math.PI/2;
      cylinder(wheel,.083,.018,silver,0,0,outer*.071).rotation.x=Math.PI/2;
      cylinder(wheel,.026,.023,railColor,0,0,outer*.081).rotation.x=Math.PI/2;
      for(let i=0;i<5;i++){
        const angle=i*Math.PI*2/5;
        cylinder(wheel,.013,.012,dark,
          .054*Math.cos(angle),.054*Math.sin(angle),outer*.081).rotation.x=Math.PI/2;
      }
      return wheel;
    }));
    const cartBadge=decal(cart,.38,.104,-.29,.299,.305,256,64,(ctx,_,w,h)=>{
      ctx.fillStyle='#fff3dd';
      ctx.font='bold 40px sans-serif';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillText('XE LĂN',w/2,h/2);
    });
    cartBadge.write();

    const gates=sources.map((color,index)=>{
      const root=new T.Group();
      ramp.add(root);
      const receivers=[-.55,.55].map(z=>{
        box(root,.42,.10,.32,railColor,0,-.105,z);
        bevel(root,.23,.62,.21,.030,dark,0,.235,z);
        bevel(root,.38,.27,.275,.040,color,0,.70,z);
        box(root,.30,.034,.21,trim,0,.841,z);
        const glass=cylinder(root,.061,.035,sensorGlass,0,.70,z*.73);
        glass.rotation.x=Math.PI/2;
        return glass;
      });
      const tag=decal(root,.22,.152,0,.704,.693,128,88,(ctx,_,w,h)=>{
        ctx.fillStyle='#ffffff';
        ctx.font='bold 69px sans-serif';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        ctx.fillText(index===0?'A':'B',w/2,h/2+3);
      });
      tag.write();
      const beams=[beamMat,beamGlow].map((paint,i)=>
        [-1,1].map(sign=>{
          const beam=cylinder(root,i===0?.015:.043,.43,paint,0,.70,sign*.219);
          beam.rotation.x=Math.PI/2;
          beam.castShadow=beam.receiveShadow=false;
          return beam;
        }));
      return {root,receivers,beams};
    });

    const timer=new T.Group();
    timer.position.set(2.64,2.41,-.83);
    scene.add(timer);
    bevel(scene,1.06,.11,.60,.042,dark,3.11,.38,-.83);
    bevel(scene,.19,1.35,.24,.047,railColor,3.11,1.08,-.83);
    bevel(timer,3.45,1.45,.49,.11,dark,0,0,0);
    bevel(timer,3.22,1.24,.09,.035,railColor,0,.045,.24);
    const digits=decal(timer,3.09,1.17,0,.06,.29,1024,388,(ctx,data,w)=>{
      ctx.textAlign='center';
      ctx.fillStyle='#ecf6ff';
      ctx.font='700 37px sans-serif';
      ctx.fillText('ĐỒNG HỒ ĐO THỜI GIAN',w/2,53);
      ctx.fillStyle='#08222c';
      ctx.beginPath();
      ctx.roundRect(29,79,w-58,202,24);
      ctx.fill();
      ctx.strokeStyle='#577e90';
      ctx.lineWidth=3;
      ctx.stroke();
      ctx.fillStyle='#a0ffd7';
      ctx.font='bold 117px monospace';
      ctx.shadowColor='#41eeb9';
      ctx.shadowBlur=15;
      ctx.fillText(data,w/2,221);
      ctx.shadowBlur=0;
      ctx.font='bold 31px sans-serif';
      ctx.fillStyle='#e8f7ff';
      ctx.fillText('A',177,350);
      ctx.fillText('A  →  B',w/2,350);
      ctx.fillText('B',w-177,350);
    });
    const sockets=[-.77,.77].map((x,i)=>{
      const socket=cylinder(timer,.080,.098,cords[i],x,-.445,.317);
      socket.rotation.x=Math.PI/2;
      return socket;
    });
    let cables=[], clock='', ratio=[0,0], lastView='';
    const heading=doc.createElement('div');
    heading.className='track-stage-angle';
    const footer=doc.createElement('div');
    footer.className='track-stage-status';
    host.append(canvas,heading,footer);
    let disposed=false;

    function configure({angle,positions,gap}) {
      if(disposed)return;
      heading.textContent='Máng nghiêng '+angle+'°';
      ramp.rotation.z=-angle*Math.PI/180;
      gates.forEach(({root},i)=>{root.position.x=at(positions[i]);});
      scene.updateMatrixWorld(true);
      for(const {cm,z,foot,sleeve,rod} of supports){
        const top=ramp.localToWorld(new T.Vector3(at(cm),-.29,z));
        foot.position.x=top.x;
        foot.position.z=top.z;
        const height=Math.max(.10,top.y-.34);
        sleeve.scale.y=Math.min(.53,height);
        sleeve.position.set(top.x,.355+sleeve.scale.y/2,top.z);
        rod.scale.y=height;
        rod.position.set(top.x,.33+height/2,top.z);
      }
      for(const cable of cables){
        scene.remove(cable);
        cable.geometry.dispose();
      }
      cables=gates.map(({root},i)=>{
        const start=root.localToWorld(new T.Vector3(.025,.50,-.665));
        const end=sockets[i].getWorldPosition(new T.Vector3());
        end.z+=.07;
        const lead=new T.CatmullRomCurve3([
          start,new T.Vector3(start.x+.36,start.y+.03,-.50),
          new T.Vector3(end.x-.45,start.y*.44+end.y*.56,-.40),
          new T.Vector3(end.x-.10,end.y-.32,end.z),end
        ]);
        return mesh(scene,new T.TubeGeometry(lead,52,.028,8),cords[i],0,0,0);
      });
      footer.dataset.distance='AB '+gap+' cm';
      lastView='';
    }

    function draw(state) {
      if(disposed)return;
      const width=host.clientWidth,height=host.clientHeight;
      if(!width || !height)return;
      if(width!==ratio[0]||height!==ratio[1]){
        const aspect=width/height,halfHeight=Math.max(2.68,5.48/aspect);
        camera.left=-halfHeight*aspect;
        camera.right=halfHeight*aspect;
        camera.top=halfHeight;
        camera.bottom=-halfHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(width,height,false);
        ratio=[width,height];
      }
      const signature=[width,height,state.mark,state.clock,state.phase,...state.triggered].join('|');
      if(signature===lastView)return;
      lastView=signature;
      if(clock!==state.clock){
        clock=state.clock;
        digits.write(clock);
      }
      footer.textContent=state.phase;
      cart.position.x=at(state.mark);
      for(const wheel of wheels)wheel.rotation.z=(at(16)-cart.position.x)/.132;
      gates.forEach(({root,receivers,beams},i)=>{
        const offset=root.position.x-cart.position.x;
        const blocked=offset<=.001 && offset>-.264;
        for(const receiver of receivers) receiver.material=state.triggered[i]?detectedGlass:sensorGlass;
        for(const pair of beams){
          pair.forEach((beam,j)=>{
            beam.scale.y=blocked?.86:1.01;
            beam.position.z=(j===0?-1:1)*(blocked?.244:.218);
          });
        }
      });
      renderer.render(scene,camera);
    }

    function dispose() {
      if(disposed)return;
      disposed=true;
      const materials=new Set([sensorGlass,detectedGlass]);
      scene.traverse(node=>{
        if(node.isMesh){node.geometry.dispose();materials.add(node.material);}
      });
      for(const paint of materials){
        paint.map?.dispose();
        paint.dispose();
      }
      key.shadow.dispose();
      renderer.dispose();
      canvas.remove();
      heading.remove();
      footer.remove();
    }

    canvas.addEventListener('webglcontextlost',()=>{
      dispose();
      host.classList.remove('track-stage-3d');
    },{once:true});
    return {configure,draw,dispose};
  };
})();
