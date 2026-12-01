(() => {
  'use strict';

  const SOURCE_TYPES = new Set(['dc','ac']);
  const JUNCTION_TYPES = new Set(['diode','led','npn']);
  const VOLTAGE_DROP = {diode:.7,led:1.85,npn:.7};
  const FORWARD_RESISTANCE = {diode:2,led:10,npn:25};

  function linkNets(wires,netOf) {
    const roots = new Map();
    function root(pin) {
      const node=netOf(pin);
      if (!roots.has(node)) roots.set(node,node);
      let key=node;
      while (roots.get(key)!==key) key=roots.get(key);
      roots.set(node,key);
      return key;
    }
    for (const [a,b] of wires) roots.set(root(a),root(b));
    return root;
  }

  function makeNetwork(parts,wires,netOf) {
    const root=linkNets(wires,netOf);
    const sources=parts.filter(p=>SOURCE_TYPES.has(p.type));
    if (!sources.length) throw Error('Lắp nguồn DC hoặc AC trước khi chạy thử.');
    const ground=root(sources[0].pins[1]);
    const nodes=new Map([[ground,-1]]);
    for (const p of sources) {
      if (root(p.pins[0])===root(p.pins[1])) throw Error('Ngắn mạch nguồn. Tách hai cực nguồn khỏi cùng một đường dẫn.');
    }
    for (const item of parts) {
      for (const pin of item.pins) {
        const n=root(pin);
        if (!nodes.has(n)) nodes.set(n,nodes.size-1);
      }
    }
    return {nodes,pinIndex:pin=>nodes.get(root(pin)),sources};
  }

  function linearSolve(matrix,rhs) {
    const n=rhs.length;
    for (let col=0;col<n;col++) {
      let pivot=col;
      for (let row=col+1;row<n;row++) {
        if (Math.abs(matrix[row][col])>Math.abs(matrix[pivot][col])) pivot=row;
      }
      if (Math.abs(matrix[pivot][col])<1e-13) {
        throw Error('Không xác định được mạch. Kiểm tra hai nguồn mắc trùng hoặc mắc đối đầu.');
      }
      if (pivot!==col) {
        [matrix[pivot],matrix[col]]=[matrix[col],matrix[pivot]];
        [rhs[pivot],rhs[col]]=[rhs[col],rhs[pivot]];
      }
      for (let row=col+1;row<n;row++) {
        const scale=matrix[row][col]/matrix[col][col];
        if (!scale) continue;
        for (let j=col+1;j<n;j++) matrix[row][j]-=matrix[col][j]*scale;
        rhs[row]-=rhs[col]*scale;
      }
    }
    const answer=new Float64Array(n);
    for (let i=n-1;i>=0;i--) {
      let value=rhs[i];
      for (let j=i+1;j<n;j++) value-=matrix[i][j]*answer[j];
      answer[i]=value/matrix[i][i];
    }
    return answer;
  }

  function create(parts,wires,netOf) {
    const network=makeNetwork(parts,wires,netOf);
    const {pinIndex,sources}=network;
    const nodeCount=network.nodes.size-1;
    const size=nodeCount+sources.length;
    const sourceIndex=new Map(sources.map((p,i)=>[p.id,nodeCount+i]));
    const components=parts.map(p=>({...p,nodes:p.pins.map(pinIndex)}));
    const capacitors=new Map();
    const junctions=new Map();
    const transistorModes=new Map();

    function step(time,dt) {
      let solution;
      let voltage;
      for (let pass=0;pass<24;pass++) {
        const m=Array.from({length:size},()=>new Float64Array(size));
        const rhs=new Float64Array(size);
        // A small reference conductance makes isolated groups solvable.
        for (let n=0;n<nodeCount;n++) m[n][n]=1e-10;
        function add(i,j,k) { if (i>=0 && j>=0) m[i][j]+=k; }
        function inject(i,j,current) {
          if (i>=0) rhs[i]-=current;
          if (j>=0) rhs[j]+=current;
        }
        function control(i,j,pos,neg,g,offset=0) {
          add(i,pos,g); add(i,neg,-g);
          add(j,pos,-g); add(j,neg,g);
          inject(i,j,offset);
        }
        const branch=(a,b,g,offset)=>control(a,b,a,b,g,offset);

        for (const p of components) {
          const [a,b,e]=p.nodes;
          const {type,id,value}=p;
          if (SOURCE_TYPES.has(type)) {
            const index=sourceIndex.get(id);
            const v=type==='dc'?value:Math.SQRT2*value*Math.sin(2*Math.PI*p.frequency*time);
            add(a,index,1); add(b,index,-1); add(index,a,1); add(index,b,-1);
            rhs[index]=v;
          } else if (type==='resistor') {
            branch(a,b,1/value,0);
          } else if (type==='switch' && p.closed) {
            branch(a,b,20,0);
          } else if (type==='capacitor') {
            const g=value*1e-6/dt;
            branch(a,b,g,-g*(capacitors.get(id)??0));
          } else if (JUNCTION_TYPES.has(type) && junctions.get(id)) {
            const g=1/FORWARD_RESISTANCE[type];
            const negative=type==='npn'?e:b;
            branch(a,negative,g,-VOLTAGE_DROP[type]*g);
            if (type==='npn') {
              const mode=transistorModes.get(id);
              if (mode==='saturated') branch(b,e,1,-.18);
              if (mode==='active') control(b,e,a,e,p.value*g,-.7*p.value*g);
            }
          }
        }

        solution=linearSolve(m,rhs);
        voltage=node=>node>=0?solution[node]:0;
        let changed=false;
        for (const p of components) {
          if (!JUNCTION_TYPES.has(p.type)) continue;
          const [a,b,e]=p.nodes;
          const type=p.type,id=p.id;
          const junctionVoltage=voltage(a)-voltage(type==='npn'?e:b);
          const wasOn=Boolean(junctions.get(id));
          const on=junctionVoltage>=VOLTAGE_DROP[type]+(wasOn?-1e-6:1e-6);
          junctions.set(id,on);
          changed=changed || on!==wasOn;
          if (type==='npn') {
            const collector=voltage(b)-voltage(e);
            const limit=p.value*Math.max(0,(junctionVoltage-.7)/25);
            const last=transistorModes.get(id)??'off';
            let next='off';
            if (on) {
              if (last==='active') next=collector<.18?'saturated':'active';
              else if (last==='saturated') {
                if (collector<.16) next='blocked';
                else next=collector-.18>limit+1e-7?'active':'saturated';
              } else next=collector<-.01?'blocked':'active';
            }
            transistorModes.set(id,next);
            changed=changed || last!==next;
          }
        }
        if (!changed) break;
        if (pass===23) throw Error('Mô hình chưa ổn định. Kiểm tra chiều linh kiện và thêm điện trở hạn dòng.');
      }

      const readings=new Map();
      for (const p of components) {
        const [a,b,e]=p.nodes;
        const {id,type,value}=p;
        const volts=voltage(type==='npn'?b:a)-voltage(type==='npn'?e:b);
        let amps=0;
        let baseCurrent;
        if (SOURCE_TYPES.has(type)) amps=-solution[sourceIndex.get(id)];
        if (type==='resistor') amps=volts/value;
        if (type==='switch' && p.closed) amps=20*volts;
        if (type==='capacitor') {
          amps=value*1e-6/dt*(volts-(capacitors.get(id)??0));
          capacitors.set(id,volts);
        }
        if (JUNCTION_TYPES.has(type) && type!=='npn' && junctions.get(id)) {
          amps=Math.max(0,(volts-VOLTAGE_DROP[type])/FORWARD_RESISTANCE[type]);
        }
        if (type==='npn') {
          baseCurrent=Math.max(0,(voltage(a)-voltage(e)-.7)/25);
          const mode=transistorModes.get(id);
          if (mode==='active') amps=value*baseCurrent;
          if (mode==='saturated') amps=Math.max(0,volts-.18);
        }
        readings.set(id,{volts,amps,baseCurrent});
      }
      return {readings, probe(a,b) {
        const from=pinIndex(a),to=pinIndex(b);
        return from===undefined || to===undefined ? null : voltage(from)-voltage(to);
      }};
    }

    const highestFrequency=Math.max(0,...sources.filter(p=>p.type==='ac').map(p=>p.frequency));
    return {step,dt:highestFrequency?1/(highestFrequency*48):.002};
  }

  window.circuitSolver={create,linkNets};
})();
