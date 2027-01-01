// Metres, Z up. Each rectangular component is a single GPU instance, including
// the curtain walls, decks and projecting fins. Scan and frame the same surfaces.
(() => {
  'use strict';
  window.OkaKit = function(site) {
    const geometry={ground:[],solid:[],points:[],traces:[],sheets:[],wire:[],services:[],fittings:[],fine:[],glass:[],round:[],fault:[]};
    const {wire,points,traces}=geometry;
    let seed=131, extras=false;
    function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
    function detail(draw){ const prev=extras;extras=true;draw();extras=prev }
    function shape(a,x,y,z,w,d,h,c,m=0,g=1){
      a.push(x,y,z,w,d,h,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,m,g);
    }
    function box(x,y,z,w,d,h,c,m=0){
      shape(m===2?geometry.glass:extras?geometry.fine:geometry.solid,x,y,z,w,d,h,c,m);
    }
    function drum(x,y,z,r,h,c,top=r){
      shape(geometry.round,x,y,z,r,top,h,c);
    }
    function vertex(a,x,y,z,c,m,g){
      a.push(x,y,z,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,0,m,g);
    }
    function line(a,b,c=0x1955cb,g=1,out=wire){
      vertex(out,...a,c,0,g);vertex(out,...b,c,0,g);
    }
    function frame(x,y,z,w,d,h,c=0x1955cb,g=1,out=wire){
      const end=x+w,back=y+d;
      const v=[[x,y,z],[end,y,z],[end,back,z],[x,back,z]];
      for(let i=0;i<4;i++){
        const a=v[i],b=v[(i+1)%4];
        line(a,b,c,g,out);
        if(h){
          const top=[a[0],a[1],z+h];
          line(top,[b[0],b[1],z+h],c,g,out);line(a,top,c,g,out);
        }
      }
    }
    function scan(x,y,z,dx,dy,dz,spacing=.38){
      const count=Math.ceil(Math.hypot(dx,dy,dz)/spacing);
      for(let i=0;i<count;i++){
        const t=(i+random()*.32)/count;
        vertex(points,x+dx*t,y+dy*t,z+dz*t+random()*.06,random()>.65?0x123e85:0x4675b7,random(),1);
      }
    }
    function slab(x,y,z,w,d,h,c=0xeff1ee){
      box(x,y,z,w,d,h,c);
      frame(x,y,z,w,d,0);
      shape(geometry.sheets,x,y,z,w,d,h,0x6397ef);
      frame(x,y,z,w,d,0,0x4578b1,1,traces);
      scan(x,y,z,w,0,0);scan(x,y+d,z,w,0,0);scan(x,y,z,0,d,0);scan(x+w,y,z,0,d,0);
    }
    function column(x,y,z,w,d,h,c=0xeef0ed){
      box(x,y,z,w,d,h,c);frame(x,y,z,w,d,h,0x3974d8);
      scan(x,y,z,0,0,h);scan(x+w,y+d,z,0,0,h);
    }
    function service(x,y,z,w,d,h,g,c){
      c ||= [0,0x1447bb,0x1271d8,0x4544be,0x164add,0x135aa4,0x384b9c,0x2375b3][g];
      shape(geometry.services,x,y,z,w,d,h,c,0,g);
      frame(x,y,z,w,d,h,c,g);
    }
    // A cylindrical fitting can follow a horizontal pipe or a valve stem.
    function fitting(x,y,z,r,h,c,horizontal=false){
      shape(geometry.fittings,x,y,z,r,r,h,c,horizontal?8:0,2);
      shape(geometry.round,x,y,z,r,r,h,0x6b7e90,horizontal?8:0);
    }
    function tree(x,y,z=0,h=5){
      const tones=[0x9aaea6,0x829c92,0x8ca59a,0x789388,0xa0b2a0];
      const r=h*(.23+.13*random()),tone=tones[Math.floor(random()*tones.length)];
      box(x-.105,y-.105,z,.21,.21,h*.63,0x6f7978);
      // Faceted scale-model crowns. Two off-axis boughs break the outline.
      drum(x,y,z+h*.38,r*.44,h*.31,tone,r);
      drum(x,y,z+h*.69,r,h*.28,tone,r*.43);
      for(const sign of [-1,1]){
        const u=sign*r*.66,v=r*(random()-.5);
        drum(x+u,y+v,z+h*(.43+random()*.13),r*.43,h*.32,tone,r*.29);
      }
      scan(x,y,z,0,0,h,.85);
    }
    function solar(x,y,z,w,d){
      const nx=Math.max(1,Math.round(w/2.2)),ny=Math.max(1,Math.round(d/1.4));
      box(x,y,z,w,d,.17,0x405a78);
      detail(()=>{
        for(let j=0;j<=ny;j++)box(x,y+d*j/ny,z+.17,w,.045,.024,0x9bacb9);
        for(let j=0;j<=nx;j++)box(x+w*j/nx,y,z+.17,.05,d,.024,0xb3c2ce);
      });
      frame(x,y,z+.17,w,d,0,0x444fba,3);
      for(let i=0;i<=nx;i+=2)scan(x+i*w/nx,y,z+.19,0,d,0,.45);
    }
    function plant(x,y,z,w,d,h=1.6){
      box(x+.12,y+.12,z,w-.24,d-.24,.17,0x536577);
      box(x,y,z+.17,w,d,h-.17,0xc3cdd3);
      box(x+.12,y+.12,z+h,w-.24,d-.24,.07,0x586a79);
      detail(()=>{
        for(let j=.23;j<d-.1;j+=.19)box(x+.1,y+j,z+h+.07,w-.2,.065,.04,0xbfc9cc);
      });
      frame(x,y,z,w,d,h,0x3972d5);scan(x,y,z+h,w,0,0);
    }
    shape(geometry.ground,-site.width,-site.depth,-.55,2*site.width,2*site.depth,.12,0);
    site.build({box,slab,column,frame,scan,service,line,tree,solar,plant,drum,fitting,random,detail});
    for(const k in geometry)geometry[k]=new Float32Array(geometry[k]);
    return geometry;
  };
})();
