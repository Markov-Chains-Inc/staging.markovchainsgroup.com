// The building is in metres. Z is up. Every view uses this one survey grid.
(() => {
  'use strict';
  const step = 3.08, level = n => n === 0 ? 0 : 4.3 + (n - 1) * step;
  const roof = level(11);
  const parts = {
    riser: [7.15, 7.25, level(6)+1.2], pump: [7.15,3.6,1.1],
    lift: [1.25,0,level(8)+1.4], panel: [-7.2,3.5,level(2)+1.25],
    slab: [-4.8,8.6,level(10)+.12]
  };
  const labels={riser:'R-06',pump:'P-01',lift:'L-08',panel:'E-02',slab:'S-10'};
  const titles={riser:'Water riser',pump:'Booster pump',lift:'Lift doors',panel:'Lighting panel',slab:'Balcony slab'};
  const systems = ['all','structure','water','electrical','lifts','cooling','parking','shared'];
  const defaults = {angle:-32, spread:94, floor:11, layer:'all', system:'all', part:'',
    alert:true, focus:false, pitch:19, hour:12, zoom:1};
  const views = {
    hero:{}, workspace:{spread:0,part:'riser',system:'water',hour:2},
    leak:{angle:-42,spread:16,system:'water',part:'riser',floor:6,focus:true,hour:2,pitch:29},
    repaired:{angle:-18,part:'riser',spread:0,alert:false},
    systems:{angle:-47,layer:'twin',pitch:27,spread:0,alert:false,part:'slab',system:'structure'},
    maintenance:{angle:-19,system:'water',part:'riser',spread:0,floor:6,pitch:31},
    decisions:{angle:31,spread:42,layer:'twin',part:'riser',system:'water',pitch:22},
    money:{angle:-54,pitch:44,floor:6,spread:0,alert:false},
    month:{angle:-28,spread:30,part:'riser',system:'water',hour:2},
    people:{angle:-51,floor:6,spread:6,part:'riser',system:'water',alert:false},
    about:{angle:-42,spread:100,alert:false}
  };
  // One set of buffers for the shaded building, sample points, sections,
  // structural model, services and discrepancy. No external meshes.
  function geometry(){
    const arrays = {ground:[],solid:[],points:[],traces:[],sheets:[],wire:[],services:[],fault:[]};
    const {solid,points,traces,sheets,wire,services,fault}=arrays;
    const colors = {};
    function color(hex){
      if(!colors[hex]) colors[hex]=[hex>>16,(hex>>8)&255,hex&255].map(n=>n/255);
      return colors[hex];
    }
    const vertex=(a,p,c,f,m,g)=>a.push(...p,...color(c),f,m,g);
    const corners=(x,y,z,w,d,h)=>[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],
      [x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]];
    const faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
    function box(x,y,z,w,d,h,c,m=0,a=solid,g=1){
      const v=corners(x,y,z,w,d,h);
      faces.forEach(([i,j,k,l],f)=>{
        for (const id of [i,j,k,i,k,l]) vertex(a,v[id],c,f,m,g);
      });
    }
    function edge(a,start,end,c=0x134dce,g=1){
      vertex(a,start,c,0,0,g);vertex(a,end,c,0,0,g);
    }
    function frame(x,y,z,w,d,h,c=0x1955cb,g=1,a=wire){
      const v=corners(x,y,z,w,d,h);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        edge(a,v[i],v[j],c,g);
        if(h){edge(a,v[i+4],v[j+4],c,g);edge(a,v[i],v[i+4],c,g)}
      }
    }
    let seed=77;
    function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
    function scan(x,y,z,dx,dy,dz,spacing=.16){
      const count=Math.ceil(Math.hypot(dx,dy,dz)/spacing);
      for(let i=0;i<count;i++){
        const t=(i+random()*.32)/count;
        vertex(points,[x+dx*t,y+dy*t,z+dz*t+random()*.04],random()>.7?0x143c87:0x477bc5,0,random(),1);
      }
    }
    const shell=0xeff1ee, concrete=0xd4d8d9, sill=0xf8f9f6, metal=0x303d49, rail=0x50606e;
    const pane=[0x678198,0x91a0a8,0x44596e,0x8296a3,0x485966,0xb2b9be,0x314758];
    const slab=(x,y,z,w,d,h,c=shell)=>{
      box(x,y,z,w,d,h,c);
      frame(x,y,z,w,d,h);
      box(x,y,z,w,d,h,0x6296ee,0,sheets);
      frame(x,y,z,w,d,0,0x4578b1,1,traces);
      for(const t of [0,h*.5,h]) {
        scan(x,y,z+t,w,0,0); scan(x,y+d,z+t,w,0,0);
        scan(x,y,z+t,0,d,0); scan(x+w,y,z+t,0,d,0);
      }
    };
    const column=(x,y,z,w,d,h,c)=>{
      box(x,y,z,w,d,h,c);frame(x,y,z,w,d,h,0x3974d8);
      scan(x,y,z,0,0,h);scan(x+w,y+d,z,0,0,h);
    };
    const service=(x,y,z,w,d,h,g,c)=>{
      box(x,y,z,w,d,h,c,0,services,g);
      frame(x,y,z,w,d,h,c,g);
    };
    box(-85,-85,-.32,170,170,.1,0,0,arrays.ground);
    // Plaza, plinth, recessed lobby and glazed entrance.
    slab(-14,-10,-.18,28,20,.23,0xdadfe2);
    for(let i=0;i<3;i++) box(-4.5,8.5+i*.45,-.18,9,.45,.32-i*.09,concrete);
    box(-11.5,-7,.04,23,14,4.27,0x415265);
    for(let i=0;i<4;i++){
      const across=i%2===0,sign=i<2?1:-1, n=across?18:10, span=across?23:14;
      for(let j=0;j<n;j++){
        const q=-span/2+j*span/n;
        box(across?q:sign*11.54-.04,across?sign*7.04-.04:q,.18,
          across?span/n-.085:.08,across?.08:span/n-.085,3.84,0x425362,1);
      }
    }
    for(const x of [-12,-6,5.5,11.5])for(const y of [-8.2,7.65])column(x,y,.04,.55,.55,4.27,shell);
    box(-3.7,7,3,7.4,2.65,.18,metal);
    for(const x of [-2,0,2])box(x,7,.08,.13,.18,2.94,sill);
    for(const x of [-1,1])box(x,7.15,1,.05,.08,.85,sill);
    for(let i=0;i<16;i++)box(-11+i*.21,7.06,.1,.09,.37,4.19,rail);
    // Gasketed window walls behind projecting terraces. A pair of recessed
    // penthouses changes the footprint for the top two residential levels.
    for(let l=1;l<=10;l++){
      const z=level(l), top=l>8, w=top?11.25:13, d=top?7.1:8.65;
      const W=w-1.5,D=d-1.8;
      if(l===9){
        slab(-13,-8.65,z,26,17.3,.24);
        frame(-12.93,-8.58,z+1.29,25.86,17.16,0);
        for(const sign of [-1,1]){
          box(-12.94,8.54*sign,z+.24,25.88,.085,1.05,rail,2);
          box(-12.94,8.54*sign,z+1.24,25.88,.085,.06,rail);
          box(sign*12.9,-8.58,z+.24,.085,17.16,1.05,rail,2);
          box(sign*12.9,-8.58,z+1.24,.085,17.16,.06,rail);
        }
      } else slab(-w,-d,z,w*2,d*2,.24);
      // An enclosed core, access corridor and four apartments per level.
      box(-W,-D,z+.24,2*W,2*D,.035,0xc0c9d5);
      for(const sign of [-1,1]){
        box(-W,sign*D,z+.25,2*W,.028,2.82,metal);
        box(sign*W,-D,z+.25,.028,2*D,2.82,metal);
        for(const x of [-W,2.5])box(x,sign*1.36,z+.24,W-2.5,.15,2.26,sill);
        box(-.1,sign>0?1.36:-D,z+.24,.2,D-1.36,2.26,sill);
        for(const x of [-6,6]){
          box(x-.09,sign>0?1.42:-D,z+.24,.18,D-2.64,2.26,shell);
          box(x-1.55,sign*3.84,z+.24,1.66,.13,2.26,shell);
        }
      }
      box(-2.38,-1.22,z+.24,4.76,2.44,2.3,concrete);
      for(let k=0;k<2;k++)box(-2.2+2.33*k,-1.04,z+2.54,2.07,2.08,.02,metal);
      for(let side=0;side<4;side++){
        const across=side%2===0, sign=side<2?1:-1;
        const half=across?W:D, inset=across?D:W, rim=across?d:w, run=across?w:d;
        function wall(q,r,b,span,tall,thick,c,m=0,struct=false){
          const a=[across?q:sign*r-thick*.5,across?sign*r-thick*.5:q,z+b,
            across?span:thick,across?thick:span,tall,c];
          if(struct) column(...a);else box(...a,m);
        }
        let n=across?16:10, bay=2*half/n;
        for(let j=0;j<n;j++){
          const q=-half+j*bay;
          const c=pane[Math.floor(random()*pane.length)];
          wall(q+.043,inset+.018,.32,bay-.086,2.54,.042,c,1);
          if(random()<.28)wall(q+.08,inset+.05,.37,.14+random()*.45,2.42,.024,0xc3c1bb,4);
          wall(q,inset+.08,.24,.062,2.84,.13,metal);
          if(j%4===0)wall(q,inset+.19,.24,.18,2.84,.29,concrete);
          const x=across?q:sign*inset,y=across?sign*inset:q;
          edge(wire,[x,y,z+.24],[x,y,z+step],0x4585ee);
          for(let b=0;b<5;b++){
            const u=b*bay/5;
            scan(x+(across?u:0),y+(across?0:u),z+.3,0,0,2.7,.19+random()*.14);
          }
        }
        wall(-half,inset+.09,2.8,2*half,.26,.19,0x404c56);
        wall(-half,rim-.1,.24,2*half,.065,.11,metal);
        // Fine balustrade posts, cap rails and shaded glass skirts.
        const m=across?18:12;
        for(let j=0;j<m;j++){
          const q=-run+.12+j*(2*run-.24)/m;
          wall(q,rim-.115,.24,.044,1.02,.046,rail);
          wall(q+.046,rim-.1,.31,(2*run-.24)/m-.055,.87,.024,0xa4bdd2,2);
          const x=across?q:sign*(rim-.1),y=across?sign*(rim-.1):q;
          if(j%2===0)edge(wire,[x,y,z+.24],[x,y,z+1.26],0x5b94e6);
          scan(x,y,z+.24,0,0,1.06,.24);
        }
        wall(-run+.07,rim-.11,1.245,2*run-.14,.053,.075,rail);
        wall(-run+.07,rim-.11,.28,2*run-.14,.065,.075,rail);
        // Full-height precast blades shelter private bays. Pattern repeats
        // across pairs of levels, continuous piers stiffen the ends.
        const bayShift=(Math.floor((l-1)/2)%2)*1.5;
        if(across){
          for(const q of [-w+.18,-w*.5+bayShift, w*.47,w-.54])
            wall(q,(rim+inset)/2,.24,.34,step-.24,rim-inset+.08,shell,0,true);
          wall(-1.98,rim-.33,.24,3.96,step-.24,.36,concrete,0,true);
          for(let j=0;j<13;j++)wall(-1.91+j*.305,rim-.08,.24,.125,step-.24,.37,j%3===0?sill:shell);
          wall(-w*.5+bayShift,rim-.1,.24,1.5,step-.24,.23,shell);
        }else{
          wall(-2.9,rim-.21,.24,4.7,step-.24,.42,shell,0,true);
          for(let j=0;j<7;j++)wall(1.9+j*.22,rim-.23,.24,.085,step-.24,.43,rail);
          for(const q of [-d+.3,d-1.9])wall(q,(rim+inset)/2,.24,1.49,step-.24,.38,concrete);
          wall(-2.82,rim+.01,1.02,.075,1.55,.02,metal);
        }
      }
      frame(-w+.1,-d+.1,z+1.26,2*w-.2,2*d-.2,0,0x3664cd);
      frame(-w+.1,-d+.1,z+1.26,2*w-.2,2*d-.2,0,0x4879a3,1,traces);
      for(const x of [-W,W-.38,-4.6,4.2])for(const y of [-D,0,D-.38])
        frame(x,y,z,.38,.38,step,0x2054be);
      // Floor partitions, paired lift shafts, landings and return stairs.
      for(const y of [-1.15,1.15])frame(-W,y,z+.24,W*2,.12,2.84,0x649ae8);
      for(const x of [-2.4,2.4])frame(x,-D,z+.24,.14,2*D,2.84,0x4079c8);
      for(let i=0;i<18;i++){
        const x=(i<9?i:17-i)*.26-4.9, y=i<9?0:-.94;
        edge(wire,[x,y,z+.24+i*.17],[x,y+.92,z+.24+i*.17],0x2153b8);
      }
      for(const y of [-5.2,5.2]){
        edge(wire,[7.15,y,z+.5],[-9.3,y,z+.5],0x357bc4,2);
        edge(wire,[-7.2,y,z+2.7],[9,y,z+2.7],0x677cee,3);
      }
      service(6.08,5.2,z+.43,1.18,.14,.14,2,0x1075d5);
      service(-7.65,3.32,z+.6,.92,.38,1.3,3,0x3142bd);
    }
    // The roof and service penthouse are attached to the same structure.
    slab(-11.25,-7.1,roof,22.5,14.2,.3);
    for(const sign of [-1,1]){
      column(-11.25,7*sign-.1,roof+.3,22.5,.2,.59,sill);
      column(sign*11.15-.1,-7.1,roof+.3,.2,14.2,.59,sill);
    }
    column(-4,-2.84,roof+.3,8,5.68,2.96,concrete);
    slab(-4.15,-3,roof+3.26,8.3,6,.18);
    for(let i=0;i<18;i++)box(-3.7+i*.28,2.85,roof+.61,.16,.09,2.21,rail);
    for(let j=0;j<2;j++)for(let i=0;i<6;i++){
      const x=5.1+j*2.49,y=-5.3+i*1.77;
      box(x,y,roof+.65,2.39,1.69,.12,0x425572);
      frame(x,y,roof+.77,2.39,1.69,0);
      for(let k=1;k<4;k++)box(x+k*.6,y,roof+.77,.019,1.69,.018,concrete);
      scan(x,y,roof+.78,2.38,0,0);
    }
    for(let j=0;j<3;j++){
      const y=j*3-4.2;
      column(-9,y,roof+.3,2.65,2.4,1.35,concrete);
      for(let i=0;i<10;i++)box(-8.85,y+.12+i*.22,roof+1.65,2.4,.13,.06,rail);
    }
    for(const x of [-1.25,1.25]){
      frame(x-1.17,-1.2,0,2.34,2.4,roof+2,0x103ab3,4);
      for(const i of [-1,1])service(x+i,-.9,.2,.1,.14,roof,4,0x1249cc);
      service(x-1,-1,level(x>0?8:3)+.28,2,2,2.52,4,0x1249cc);
    }
    for(const x of [7.15,-6.4]){
      service(x,5.2,.3,.23,.24,roof+.15,2,0x0c67d8);
      service(x,-5.2,.3,.2,.21,roof+.15,2,0x0c67d8);
      service(x,-5.2,.48,.2,10.6,.23,2,0x0c67d8);
    }
    for(let i=0;i<3;i++)service(-7.55+i*.27,3.53,.2,.15,.15,roof+.61,3,0x404bc0);
    service(7.15,3.5,.85,.24,1.71,.23,2,0x0c67d8);
    for(let i=0;i<2;i++){
      service(6.5+i*1.5,3,.33,1.2,1.42,1.3,2,0x173e9b);
      service(6.86+i*1.5,3.22,1.62,.46,.97,.3,2,0x2373dc);
    }
    service(7.15,5.2,level(6)+1.12,.18,2.2,.18,2,0x0c67d8);
    service(-5.8,8.37,level(10),2,.29,.26,1,0x103ab3);
    // The divergent section is a reading on the riser, not a second pipe.
    box(7.04,5.15,level(6)+1,.42,2.3,.42,0xff4717,0,fault,2);
    box(7.04,5.12,level(6)+.25,.43,.43,1.18,0xff4717,0,fault,2);
    for(const k in arrays)arrays[k]=new Float32Array(arrays[k]);
    return arrays;
  }

  const vert = `#version 300 es
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 rgb;
    layout(location=2) in vec3 type;
    layout(location=3) in vec3 base;
    layout(location=4) in vec3 extent;
    layout(location=5) in vec3 finish;
    layout(location=6) in vec2 spec;
    uniform int shape;
    uniform float reach;
    uniform vec4 view, frame;
    uniform float density;
    out vec3 p, color, kind;
    void main(){
      p=pos; color=rgb; kind=type;
      if(shape!=0){
        color=finish;kind=vec3(type.x,spec);
        p=base+pos*extent;
        if(spec.x==5.||spec.x==6.)p.z+=(spec.x==5.?pos.x:1.-pos.x)*.62;
        if(shape==2){
          p.xy=base.xy+pos.xy*mix(extent.x,extent.y,pos.z);
          if(spec.x==8.)p=base+(p-base).zxy;
        }
      }
      float depth=dot(view.yx,p.xy);
      vec2 xy=vec2(dot(vec2(view.x,-view.y),p.xy),p.z*view.z-depth*view.w);
      gl_Position=vec4(xy*frame.xy+frame.zw,-(depth*view.z+p.z*view.w)/reach,1.);
      gl_PointSize=density*(.9+type.y*.85);
    }`;
  const frag = `#version 300 es
    precision highp float;
    in vec3 p, color, kind;
    out vec4 outColor;
    uniform int mode, systemId, moving;
    uniform vec4 view, lightView, lightBox;
    uniform float alpha, cut, day, reach, bias;
    uniform vec3 bounds;
    uniform highp sampler2DShadow shadowTex;
    const vec3 normals[6]=vec3[6](vec3(0,0,-1),vec3(0,0,1),vec3(0,-1,0),vec3(1,0,0),vec3(0,1,0),vec3(-1,0,0));
    float grain(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.005837))));}
    float shadow(vec3 normal){
      vec3 q=p+normal*bias;
      float r=dot(q.xy,lightView.yx);
      vec3 t=vec3(q.x*lightView.x-q.y*lightView.y,q.z*lightView.z-r*lightView.w,-(r*lightView.z+q.z*lightView.w)/reach);
      t.xy=t.xy*lightBox.xy+lightBox.zw;
      t=t*.5+.5;
      if(any(greaterThan(abs(t.xy-.5),vec2(.497))))return 1.;
      if(moving==1)return texture(shadowTex,t-vec3(0.,0.,.00028));
      float s=0.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
        s+=texture(shadowTex,t+vec3(vec2(i,j)/vec2(textureSize(shadowTex,0)),-.00028));
      return s/9.;
    }
    void main(){
      if(p.z>cut)discard;
      int material=int(kind.y+.1);
      if(mode==0){if(material==2)discard;outColor=vec4(1.);return;}
      float depth=dot(p.xy,view.yx);
      if(mode==1){
        vec2 d=abs(p.xy)-bounds.xy;
        float dist=length(max(d,0.));
        float spacing=reach>120.?10.:4.;
        vec2 grid=abs(fract(p.xy/spacing+.5)-.5)*spacing/max(fwidth(p.xy),vec2(.01));
        float lines=(1.-smoothstep(.05,.84,min(grid.x,grid.y)))*.23;
        float shade=(1.-shadow(vec3(0,0,1)))*.14+exp(-dist*.55)*.24+exp(-dist*.146)*.14;
        outColor=vec4(.235,.344,.49,alpha*(lines+shade)*(1.-smoothstep(bounds.z*.285714,bounds.z,length(p.xy))));return;
      }
      vec3 n=normals[min(5,int(kind.x+.1))];
      if(kind.x>5.5)n=vec3(cos(kind.x-6.),sin(kind.x-6.),.32);
      if(mode==2||mode==3){
        if((mode==3)!=(material==2))discard;
        float sun=shadow(n);
        float direct=max(dot(n,vec3(lightView.yx*lightView.z,lightView.w)),0.);
        float h=mod(p.z-4.3,3.08);
        vec3 diffuse=mix(vec3(.615,.675,.766),vec3(.99,1.,1.015),sun*min(1.,direct*1.6));
        if(n.z>0.)diffuse+=.043;
        if(n.z<0.)diffuse*=.76;
        if(p.z<35.08&&p.z>4.31&&abs(n.z)<.1)diffuse*=.84+.16*smoothstep(.0,.74,min(3.08-h,h));
        vec3 c=color*diffuse;
        if(material==1){
          float a=(n.x!=0.?p.y:p.x)*sign(n.x+n.y);
          float ref=grain(vec2(floor(a*.36),1.));
          float curtain=smoothstep(.8,.9,ref)*(.8+.2*sin(37.*a));
          float sky=smoothstep(.22,1.,p.z/36.+.09*sin(a*.66+view.y*3.));
          c=mix(c*vec3(.67,.78,.89),vec3(.59,.72,.83),sky*.36+curtain*.35);
          c+=day<.4&&ref>.7?vec3(.16,.126,.064):vec3(0.);
          c*=.73+.27*smoothstep(.0,1.,3.08-h);
        }
        if(material==2)c=vec3(.61,.74,.85)*(.8+.16*sun);
        if(material==4)c*=.9+.1*sin(52.*(p.x+p.y));
        c+=(grain(gl_FragCoord.xy)-.5)*.026;
        c=mix(c*vec3(.79,.86,.97),c,day);
        outColor=vec4(c,alpha*(material==2?.29:1.));return;
      }
      if(mode==8&&reach>120.){
        if(material==8)n=n.zxy;
        float direct=max(0.,dot(n,vec3(-.46,.46,.76)));
        float a=systemId==0||int(kind.z+.1)==systemId?alpha:alpha*.075;
        outColor=vec4(color*(.66+.48*direct),a);
        return;
      }
      bool selected=systemId==0||int(kind.z+.1)==systemId;
      float distanceFade=clamp(.61+.036*depth*120./reach,.16,1.);
      float a=alpha;
      if(mode==4){a*=distanceFade*(1.-smoothstep(.22,.54,length(gl_PointCoord-.5)));}
      if(mode==5||mode==7)a*=distanceFade;
      if(mode==6)a*=.86;
      if(!selected) a*=mode==8?.1:(reach>120.?.23:.40);
      outColor=vec4(color,a);
    }`;
  const rad=Math.PI/180;
  function rotation(angle,pitch){
    return [Math.cos(angle*rad),-Math.sin(angle*rad),Math.cos(pitch*rad),Math.sin(pitch*rad)];
  }
  const sunlight=rotation(43,51);
  let tower;
  // One unit mesh per primitive. Dimensions, position, material and system
  // come from the instance buffer. Rounded volumes use tapered octagonal rings.
  function primitive(round){
    const data=[],push=(p,f)=>data.push(...p,0,0,0,f,0,0);
    const count=round?8:4, ring=z=>Array.from({length:count},(_,i)=>{
      const t=Math.PI*2*i/count;
      return round?[Math.cos(t),Math.sin(t),z]:[+(i===1||i===2),+(i>=2),z];
    });
    const a=ring(0),b=ring(1);
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      const side=round?6+(i+.5)*Math.PI*2/count:i+2;
      for(const v of [a[i],a[j],b[j],a[i],b[j],b[i]]) push(v,side);
      if(i&&j){
        for(const v of [a[0],a[j],a[i]])push(v,0);
        for(const v of [b[0],b[i],b[j]])push(v,1);
      }
    }
    return new Float32Array(data);
  }
  function pipeline(gl,site) {
    const mesh=site?OkaKit(site):(tower ||= geometry());
    const diagonal=site?Math.hypot(site.width,site.depth):0;
    const span=site?Math.max(diagonal,site.height*1.1):0;
    const lightBox=site?[1.95/diagonal,1.95/(diagonal*sunlight[3]+site.height*sunlight[2]),0,
      -site.height*sunlight[2]/(diagonal*sunlight[3]+site.height*sunlight[2])]:[1/26,1/31,0,-.38];
    if(site){mesh.cube=primitive(false);mesh.drum=primitive(true)}
    const program=gl.createProgram();
    for(const [shaderType,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const shader=gl.createShader(shaderType);
      gl.shaderSource(shader,code);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.frontFace(gl.CW);
    const u={};
    for(const k of ['view','frame','density','lightView','lightBox','cut','alpha','mode','systemId','day','reach','shape','bounds','bias','moving'])u[k]=gl.getUniformLocation(program,k);
    const buffers={};
    mesh ||= geometry();
    for(const [key,data] of Object.entries(mesh)){
      const buf=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      buffers[key]=buf;
    }
    for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
    gl.uniform1f(u.reach,site?Math.max(121,span*1.5):120);
    gl.uniform1f(u.bias,site?Math.max(.05,span*.00051):.047);
    gl.uniform3fv(u.bounds,site?[site.width*.49,site.depth*.49,span*.8]:[13.8,9.75,42]);
    gl.uniform4fv(u.lightView,sunlight);gl.uniform4fv(u.lightBox,lightBox);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const mapSize=site&&diagonal>200?Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),3072):1536;
    const texture=gl.createTexture(), fbo=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,mapSize,mapSize);
    for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
        [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])
      gl.texParameteri(gl.TEXTURE_2D,p,v);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texture,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    const empty=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,empty);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1,1);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    function pass(name,mode,alpha=1,primitive=gl.TRIANGLES){
      if(alpha<=0)return;
      gl.uniform1i(u.mode,mode);gl.uniform1f(u.alpha,Math.min(alpha,1));
      const instanced=site&&primitive===gl.TRIANGLES;
      const key=instanced?(name==='round'||name==='fittings'?'drum':'cube'):name;
      gl.uniform1i(u.shape,instanced?(key==='drum'?2:1):0);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[key]);
      for(let i=0;i<3;i++)gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,12*i);
      if(instanced){
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[name]);
        for(let i=0;i<4;i++){
          gl.enableVertexAttribArray(i+3);
          gl.vertexAttribPointer(i+3,i===3?2:3,gl.FLOAT,false,44,i*12);
          gl.vertexAttribDivisor(i+3,1);
        }
        gl.drawArraysInstanced(primitive,0,mesh[key].length/9,mesh[name].length/11);
        for(let i=3;i<7;i++)gl.disableVertexAttribArray(i);
      } else gl.drawArrays(primitive,0,mesh[name].length/9);
    }
    let priorCut;
    function render(s,cam,density){
      const {view,transform,offset,cut}=cam;
      gl.uniform1i(u.moving,s.moving?1:0);gl.uniform1f(u.cut,cut);gl.uniform1f(u.density,density);
      gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
      if(priorCut!==cut){
        gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
        gl.bindTexture(gl.TEXTURE_2D,empty);
        gl.viewport(0,0,mapSize,mapSize);
        gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);
        gl.uniform4fv(u.view,sunlight);gl.uniform4fv(u.frame,lightBox);
        pass('solid',0);if(site)pass('round',0);
        priorCut=cut;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);
      gl.uniform4fv(u.view,view);
      gl.uniform1i(u.systemId,systems.indexOf(s.system));
      gl.uniform1f(u.day,Math.max(.05,Math.sin(Math.PI*(s.hour-5)/14)));
      const place=i=>gl.uniform4fv(u.frame,transform(i));
      const all=s.layer==='all', one=s.system!=='all', physical=all||s.layer==='building';
      const split=Math.min(1,offset/(site?cam.span*.32:12));
      const xray=one&&all;
      place(-1);
      pass('ground',1,physical?.95:.38);
      if(physical){
        const opacity=xray?Math.min(1,(site?(s.focus===true?.67:.29):.165)+.67*split):1;
        pass('solid',2,opacity);
        if(site){
          pass('round',2,opacity);
          if(cam.scale*density>(s.moving?8:3.2))pass('fine',2,opacity);
          pass('glass',3,opacity);
        }else pass('solid',3);
      }
      gl.disable(gl.DEPTH_TEST);
      if(all||s.layer==='shadow'){
        place(0);
        pass('points',4,all?(site?.055+.70*split:.11+.85*split):1,gl.POINTS);
        pass('traces',5,all?.048+.36*split:.7,gl.LINES);
      }
      if(all||s.layer==='twin'){
        place(1);
        const a=all&&!one?(site?.09+.84*split:.22+.78*split):1;
        pass('sheets',6,(one?.059:.148)*a);
        pass('wire',7,(one?.66:.85)*a,gl.LINES);
        gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
        pass('services',8,(one?.98:.66)*a);
        if(site&&mesh.fittings.length)pass('fittings',8,a);
        gl.disable(gl.DEPTH_TEST);
      }
      if(!site&&s.alert&&(!s.part||s.part==='riser')&&s.layer!=='building'&&s.floor>=6){
        place(0);pass('fault',9);
      }
    }
    render.dispose=()=>{
      for(const buf of Object.values(buffers))gl.deleteBuffer(buf);
      gl.deleteTexture(texture);gl.deleteTexture(empty);gl.deleteFramebuffer(fbo);
      gl.deleteProgram(program);
    };
    return render;
  }

  // A property retains its survey coordinates at all three distances. Portrait
  // displays separate vertically, leaving the full width for each exposure.
  function siteCamera(s,w,h,site){
    const {width,depth,height,level,roof,parts,buildings}=site;
    const full=s.floor>=roof;
    const cut=full?height+3:level(s.floor+1)-.25;
    const high=Math.min(height,cut);
    const target=s.focus&&parts[s.part], block=s.focus==='building'&&(buildings?.[s.part]||[0,0,high*.48,Math.max(height*1.22,width)]);
    const portrait=w/h<1.32, low=width>height*2;
    const previous=s.fromCamera;
    const blend=(start,end)=>previous?start+(end-start)*s.progress:end;
    const toPitch=target?(block?34:s.part==='irrigation'?26:39):s.pitch+(full?0:9)+(low&&portrait?10:0);
    const pitch=blend(previous?.pitch,toPitch);
    const view=rotation(s.angle,pitch),[c,b,cp,sp]=view;
    const project=([x,y,z])=>[c*x-b*y,z*cp-(b*x+c*y)*sp];
    const wide=Math.abs(c)*width+Math.abs(b)*depth;
    const deep=Math.abs(b)*width+Math.abs(c)*depth;
    const span=block?block[3]:target?(site.partSpan?.[s.part]||18):wide;
    const tall=block?span*.75:target?span*.82:high*cp+deep*sp;
    const stack=portrait&&low&&!target;
    const offset=(s.layer==='all'?s.spread:0)*(site.separation||.0045)*(stack?tall:span);
    const dx=stack?offset*.075:offset,dy=stack?offset:offset*.115;
    // Zoom in metres, keeping the target on the same projected line from
    // the full survey to the arcade, landing or equipment room.
    const fitted=Math.min(w/(span*1.055+2*dx),h/(tall*1.085+2*dy))*s.zoom;
    const scale=previous?1/blend(1/previous.scale,1/fitted):fitted;
    const center=(block||target||[0,0,high*.48]).slice(0,3).map((n,i)=>blend(previous?.center[i],n));
    const [x,y]=project(center);
    const transform=i=>[2*scale/w,2*scale/h,2*(i*dx-x)*scale/w,2*(i*dy-y)*scale/h];
    function screen(id,i=1){
      const [u,v]=project(parts[id]);
      return [w*.5+(u-x+i*dx)*scale,h*.5-(v-y+i*dy)*scale];
    }
    return {view,transform,screen,offset,cut,scale,span,pitch,center};
  }
  function camera(s,w,h,site){
    if(s.printScale){
      const view=rotation(-25,30),k=s.printScale,center=(site?.height||37.2)*.43;
      return {view,transform:()=>[2*k/w,2*k/h,0,-2*center*k/h],scale:k,offset:0,cut:200,span:w/k};
    }
    if(site)return siteCamera(s,w,h,site);
    const cut=s.floor<11?level(s.floor+1)-.43:42;
    const offset=(s.layer==='all'?s.spread:0)*.185;
    const view=rotation(s.angle,s.pitch+(s.floor<11?9:0));
    const [c,b,cp,sp]=view;
    const project=([x,y,z])=>[c*x-b*y,z*cp-(b*x+c*y)*sp];
    const high=s.floor===11?37.2:cut;
    const width=34+2*offset, height=high*cp+sp*31+1+offset*.23;
    const scale=Math.min(w/width,h/(height+3.5))*s.zoom;
    const target=s.focus&&parts[s.part];
    let [x,y]=target?project(target):[0,high*cp*.5-1.2];
    const k=target?Math.min(w/(26+offset*1.6),h/21)*s.zoom:scale;
    const transform=i=>[2*k/w,2*k/h,2*(i*offset-x)*k/w,2*(i*offset*.115-y)*k/h];
    function screen(part,i=1){
      const a=project(parts[part]), t=transform(i);
      return [(1+a[0]*t[0]+t[2])*w/2,(1-a[1]*t[1]-t[3])*h/2];
    }
    return {view,transform,screen,offset,cut,scale:k};
  }
  const towerConfig={parts,labels,titles,roof:11};
  const assets=new URL('.',document.currentScript.src);
  const instances=new WeakMap(), motion=matchMedia('(prefers-reduced-motion: reduce)');
  class Model {
    constructor(el){
      this.el=el;
      const name=this.name=el.dataset.scene;
      this.state={...defaults,...views[name]};
      this.slug='sao-paulo';

      this.canvas=document.createElement('canvas');
      this.canvas.setAttribute('aria-hidden','true');
      this.pin=document.createElement('span');
      this.pin.className='locator';
      this.pin.setAttribute('aria-hidden','true');
      if(name==='hero'){
        const signal=document.createElement('a');
        signal.href='#mismatch';signal.className='flag';
        signal.innerHTML='<span>R-06 <b>+6 L/min</b></span>';
        signal.setAttribute('aria-label','Inspect the riser discrepancy of 6 litres per minute');
        signal.hidden=true;el.append(signal);this.signal=signal;
      }
      this.pin.hidden=true;
      this.description=document.createElement('span');
      this.description.className='sr-only';
      this.description.setAttribute('role','status');
      el.append(this.canvas,this.pin,this.description);
      this.targetsFor(towerConfig);
      if(el.dataset.property)this.property(el.dataset.property);
      const fallback=()=>{this.pin.hidden=true;this.targets?.forEach(b=>b.hidden=true);el.classList.remove('rendered');if(this.signal)this.signal.hidden=true};
      this.canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();this.draw=null;this.lost=true;fallback();
      });
      this.canvas.addEventListener('webglcontextrestored',()=>{
        this.lost=false;this.request();
      });
      new ResizeObserver(()=>this.request()).observe(el);
      new IntersectionObserver(entries=>{
        this.visible=entries[0].isIntersecting;this.request();
      }).observe(el);
      document.addEventListener('visibilitychange',()=>this.request());
      motion.addEventListener('change',()=>{if(motion.matches&&!this.changed)fallback();else this.request()});
      this.fallback=fallback;
      if(!['leak','repaired','about'].includes(name))this.bind();
    }
    targetsFor({parts,titles,labels}){
      const el=this.el;
      this.targets?.forEach(b=>b.remove());
      if(this.name==='workspace'){
        this.targets=Object.keys(parts).map(key=>{
          const button=document.createElement('button');
          button.type='button';button.className='part-target';button.hidden=true;
          button.title='Inspect '+titles[key].toLowerCase()+' '+labels[key];
          button.setAttribute('aria-label',button.title);
          button.dataset.key=key;
          button.onclick=()=>{
            el.dispatchEvent(new CustomEvent('pick',{detail:{part:key}}));
            document.querySelector('.ops-name h2').focus({preventScroll:true});
          };
          el.append(button);
          return button;
        });
      }
    }
    property(slug){
      const site=window.OkaSites?.[slug];
      if(!site&&slug!=='sao-paulo')return;
      if(this.slug!==slug){
        this.draw?.dispose();
        this.draw=null;
        this.site=site;
        this.slug=slug;
        this.el.dataset.property=slug;
        this.targetsFor(site||towerConfig);
        const img=this.el.querySelector('img');
        if(img){
          const [file,text]={
            'sao-paulo':['workspace.webp','São Paulo condominium with projecting balconies above a recessed lobby.'],
            california:['california.webp','California courtyards and townhouses across an avenue from an open-air shopping centre.'],
            'new-york':['new-york.webp','New York street wall, stepped masonry apartments and a water tank on the roof.'],
            seoul:['seoul.webp','Parallel rows of apartment towers above landscaped grounds in the Seoul example.'],
            singapore:['singapore.webp','Singapore condominium with planted sky terraces and a pool deck.'],
            australia:['australia.webp','Australian apartments and townhouses around a shaded courtyard.']
          }[slug];
          img.src=new URL(file,assets);
          img.alt=text;
        }
      }
      this.frame=this.move=this.lastCamera=null;
      this.state={...defaults,alert:false,spread:0,angle:site?.angle??-32,pitch:site?.pitch??19,floor:site?.roof??11};
      this.request();
    }
    bind(){
      let start=null,drag=false;
      const el=this.el;
      el.classList.add('rotatable');
      el.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0||e.target.closest('button,a'))return;
        start=[e.clientX,e.clientY,this.state.angle];
        drag=false;el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove',e=>{
        if(!start||!e.isPrimary)return;
        const dx=e.clientX-start[0];
        if(Math.abs(dx)>4||drag){
          drag=true;this.dragging=!!this.site;this.set({angle:start[2]-dx*.42});
        }
      });
      el.addEventListener('lostpointercapture',()=>{
        start=null;
        if(this.dragging){this.dragging=false;this.request()}
      });
      el.addEventListener('pointerup',e=>{
        if(!start||!e.isPrimary)return;
        start=null;
        if(!drag&&this.name==='workspace'){
          const rect=el.getBoundingClientRect();
          const {parts}=this.site||towerConfig;
          const cam=camera(this.state,rect.width,rect.height,this.site);
          let dist=Infinity,part;
          for(const key in parts){
            if(parts[key][2]>cam.cut) continue;
            for(const layer of [-1,0,1]){
              const [x,y]=cam.screen(key,layer);
              const d=Math.hypot(x+rect.left-e.clientX,y+rect.top-e.clientY);
              if(d<dist){dist=d;part=key}
            }
          }
          if(part&&dist<Math.max(26,Math.min(rect.height,rect.width)*.083))el.dispatchEvent(new CustomEvent('pick',{detail:{part}}));
        }
      });
    }
    set(change,smooth=false){
      const different=Object.keys(change).some(k=>this.state[k]!==change[k]);
      if(!different)return;
      this.changed=true;
      // Ease explicit align and turn commands. Dragging follows the pointer.
      const zoom=this.site&&change.focus!==undefined&&change.focus!==this.state.focus&&this.lastCamera;
      this.move=smooth&&this.visible&&this.draw&&!motion.matches?
        {from:{...(this.frame||this.state)},camera:zoom,start:performance.now()}:null;
      Object.assign(this.state,change);
      this.request();
    }
    turn(delta){this.set({angle:this.state.angle+delta},true)}
    request(){
      if(!this.visible||document.hidden||this.lost||this.pending||this.unavailable||motion.matches&&!this.changed)return;
      this.pending=requestAnimationFrame(()=>{
        this.pending=null;
        if(this.visible&&!document.hidden&&!this.lost)this.render();
      });
    }
    render(){
      const {el,canvas,pin}=this;
      const {parts,titles,labels,roof}=this.site||towerConfig;
      const s=this.frame={...this.state};
      if(this.move){
        const t=(performance.now()-this.move.start)/360;
        if(t>=1||motion.matches)this.move=null;
        else{
          for(const key of ['angle','spread'])s[key]+=(this.move.from[key]-s[key])*(1-t)**3;
          if(this.move.camera){
            s.fromCamera=this.move.camera;
            s.progress=1-(1-t)**3;
          }
          this.request();
        }
      }
      const w=el.clientWidth,h=el.clientHeight;
      if(!(w&&h))return;
      s.moving=!!(this.site&&(this.move||this.dragging));
      const d=s.moving?Math.min(1.35,1280/Math.max(w,h)):Math.min(2.5,Math.max(1.5,devicePixelRatio),2400/Math.max(w,h));
      const W=Math.round(w*d),H=Math.round(h*d);
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
      try {
        if(!this.draw){
          const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
          if(!gl){this.unavailable=true;this.el.classList.add('no-webgl');this.fallback();return}
          this.draw=pipeline(gl,this.site);
        }
        const cam=this.lastCamera=camera(s,w,h,this.site);
        this.draw(s,cam,d);
        if(s.printScale)return;
        el.classList.add('rendered');
        const key=s.part||(s.alert&&!this.site?'riser':'');
        pin.hidden=!parts[key]||parts[key][2]>cam.cut||s.layer==='building'&&!s.part;
        if(this.signal)this.signal.hidden=pin.hidden;
        if(!pin.hidden){
          const fault=s.alert&&s.layer!=='building';
          const [x,y]=cam.screen(key,fault?0:1);
          pin.classList.toggle('fault',fault);
          pin.style.left=x+'px';pin.style.top=y+'px';
          if(this.signal){
            this.signal.style.left=x+'px';this.signal.style.top=y+'px';
          }
          pin.dataset.id=labels[key];
        }
        const occupied=[];
        if(!pin.hidden)occupied.push([parseFloat(pin.style.left),parseFloat(pin.style.top)]);
        this.targets?.forEach(button=>{
          const id=button.dataset.key;
          const [x,y]=cam.screen(id);
          button.hidden=s.focus||id===key||parts[id][2]>cam.cut||s.layer==='building'||s.layer==='shadow'||
            x<14||x>w-14||y<14||y>h-14||occupied.some(([u,v])=>Math.abs(u-x)<34&&Math.abs(v-y)<44);
          if(button.hidden)return;
          occupied.push([x,y]);
          button.style.left=x+'px';button.style.top=y+'px';
        });
        if(!this.move){
          const layer={all:'Building, digital shadow and digital twin',building:'Building',shadow:'Digital shadow',twin:'Digital twin'}[s.layer];
          const registered=s.layer==='all'?(s.spread?' · '+s.spread+'% separated':' · Aligned'):'';
          const status=layer+registered+' · '+(s.floor===roof?'Full height':'Section at level '+s.floor)+
            (pin.hidden?'':' · '+titles[key]+' '+labels[key]+(s.alert?' · Reading differs from expected':''))+
            ' · View angle '+Math.round(s.angle%360)+' degrees.';
          if(this.description.textContent!==status)this.description.textContent=status;
        }
      } catch(error){this.unavailable=true;this.el.classList.add('no-webgl');this.fallback();console.error(error)}
    }
  }
  document.querySelectorAll('[data-scene]').forEach(el=>instances.set(el,new Model(el)));
  window.OkaModel={for:el=>instances.get(el)};
})();
