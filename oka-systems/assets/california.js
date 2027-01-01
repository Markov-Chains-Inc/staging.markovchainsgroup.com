// The avenue separates the residential courts from the shopping centre.
// +X is east, +Y south. All part positions and site networks share this grid.
(() => {
  'use strict';
  const storey=3.28, level=n=>n*storey;
  const site={
    angle:-25, pitch:33, width:300,depth:224,height:23,roof:6,level,
    parts:{
      irrigation:[-10,49,1.34],cooling:[-102,31,11.1],solar:[-45,83,1.45],
      lift:[12,-91,14.4],charger:[101,63,1.25],pool:[-50,-38,1.3],joint:[106, -10,10.15]
    },
    buildings:{
      irrigation:[-10,46,2,70],cooling:[-111,40,5,82],solar:[-26,89,2,64],
      lift:[-1,-90,9,104],charger:[117,49,5,93],pool:[-36,-44,2,65],joint:[103,-19,7,92]
    },
    partSpan:{irrigation:8.6,solar:15,charger:14,pool:14, joint:19},
    labels:{irrigation:'I-01',cooling:'C-02',solar:'E-01',lift:'L-04',charger:'EV-1',pool:'P-01',joint:'S-03'},
    titles:{irrigation:'Irrigation main',cooling:'Retail cooling',solar:'Solar inverter',lift:'Lift doors',charger:'EV charger',pool:'Pool pump',joint:'Terrace joint'},
    build
  };
  window.OkaSites={...window.OkaSites,california:site};
  function build({box,slab,frame,line,scan,service,tree,solar,plant,drum,fitting,random,detail}){
    const white=0xf2f3ef, stone=0xdcdedb,aluminium=0x83909b, charcoal=0x374960, glass=0x425a70,
      asphalt=0xa9b4bf, gravel=0xe2e5e5,grass=0xbacbc0,hedge=0x829d8f;
    const pavers=(x,y,w,d,c=gravel,z=.025)=>box(x,y,z,w,d,.075,c);
    const grove=(x,y,dx,dy,n,h=5.5)=>{for(let i=0;i<n;i++)tree(x+i*dx,y+i*dy,.11,h*(.83+random()*.4))};
    function bed(x,y,w,d,along=true,n=0,h=5){
      box(x,y,.08,w,d,.22,stone);box(x+.18,y+.18,.30,w-.36,d-.36,.12,grass);
      if(n)grove(x+w/(along?2*n:2),y+d/(along?2:2*n),along?w/n:0,along?0:d/n,n,h);
    }
    // The carriageways connect to perimeter roads. Kerbs and separate walks
    // stay at grade when cutting through a building.
    slab(-150,-112,-.38,300,224,.36,0xc3cbd1);
    box(-149,-111,-.02,298,222,.04,asphalt);
    const blocks=[[-140,63],[-61,108],[63,77]];
    for(const [x,w] of blocks) {
      pavers(x,-102,w,102);pavers(x+2,-100,w-4,98,grass,.043);
    }
    pavers(-140,14,232,56);pavers(98,14,42,88);pavers(-140,78,232,24);
    function street(x,y,length,vertical){
      for(let i=1;i<length-3;i+=6.8)box(x+(vertical?0:i),y+(vertical?i:0),.025,vertical?.19:3.6,vertical?3.6:.19,.01,0xe9edf0);
    }
    for(const y of [-107,7,107])street(-143,y,286,false);
    for(const x of [-145,-69,55,145])street(x,-105,x*x>10000?208:109,true);
    street(-137,74,228,false);street(95,12,88,true);
    for(const cx of [-69,-14,55,95])for(let i=0;i<11;i++)box(cx-2,1.2+i*1.09,.025,4,.48,.012,white);
    for(const [x,w] of blocks){
      bed(x+2,-4.6,w-4,2.5,true,Math.round(w/9),5.8);
      bed(x+2,-101,w-4,2,true,Math.round(w/8),6);
    }
    for(const x of [-139,-81,-60,43,64,136])bed(x,-97,2.5,91,false,11,6.3);
    // A network run is modelled with a pipe section and a centreline.
    function run(g,x,y,z,x1,y1,z1,t=.34){
      service(Math.min(x,x1)-t/2,Math.min(y,y1)-t/2,Math.min(z,z1)-t/2,
        Math.abs(x-x1)+t,Math.abs(y-y1)+t,Math.abs(z-z1)+t,g);
    }
    for(const [g,y] of [[2,3],[3,10]]){
      run(g,-144,y,.36,143,y,.36,.8);
      for(const x of [-82,-54,40,68,135])run(g,x,y,.36,x+(g===2?0:.85),-99,.36,.44);
      for(const x of [-130,-59,-20,76,133])run(g,x,y,.36,x,99,.36,.45);
    }
    // Residential wings. Balconies are grouped in pairs; different render
    // colours, setbacks and screens distinguish the three residential courts.
    function apartments(x,y,w,d,floors,variant=0){
      const facade=[0xdce0e1,0xf5f4ee,0xc2cad0,0xd3d0c8][variant%4];
      const top=level(floors);
      const longX=w>d;
      for(let f=0;f<floors;f++){
        const z=level(f);
        slab(x,y,z+.13,w,d,.27,white);
        box(x+1.46,y+1.46,z+.4,w-2.92,d-2.92,.075,0xb6c4cf);
        box(x+1.46,y+1.46,z+.48,w-2.92,.12,2.8,charcoal);
        box(x+1.46,y+d-1.58,z+.48,w-2.92,.12,2.8,charcoal);
        box(x+1.46,y+1.46,z+.48,.12,d-2.92,2.8,charcoal);
        box(x+w-1.58,y+1.46,z+.48,.12,d-2.92,2.8,charcoal);
        for(let side=0;side<4;side++){
          const axis=side%2===0, front=side<2, length=axis?w:d, cross=axis?d:w;
          const point=(q,r)=>axis?[x+q,y+(front?cross-r:r)]:[x+(front?cross-r:r),y+q];
          function wall(q,r,a,b,height,thick,c,m=0){
            const [u,v]=point(q,r+(front?thick:0));
            box(u,v,z+a,axis?b:thick,axis?thick:b,height,c,m);
          }
          const bays=Math.max(2,Math.round((length-2.8)/5.65)),bay=(length-2.8)/bays;
          for(let j=0;j<bays;j++){
            const q=1.4+j*bay, balcony=(j+variant+side)%4<2&&axis===longX;
            const trim=(j+variant)%3?facade:white;
            const skin=balcony?1.36:.24;
            if(!balcony)wall(q,.36,.4,bay,2.99,1.22,trim);
            const shade=[0x628099,0x637686,0x465865,glass][Math.floor(random()*4)];
            wall(q+.29,skin,balcony?.48:1.05,bay-.59,balcony?2.64:2,.14,shade,1);
            wall(q-.09,.17,.4,.35,storey-.27,1.39,trim);
            if(balcony){
              wall(q,0,.42,bay,.82,.075,glass,2);
              wall(q,0,1.24,bay,.105,.13,aluminium);
              if(j%2===variant%2)wall(q,.03,.4,1.12,2.99,.18,trim);
            } else {
              wall(q+.16,.03,3,bay-.32,.12,.56,white);
            }
            detail(()=>{
              for(let k=1;k<4;k++)wall(q+k*bay/4,skin-.05,.53,.065,2.57,.105,charcoal);
              if(balcony)for(let k=0;k<6;k++)wall(q+bay*k/6,.03,.42,.045,.83,.09,aluminium);
              if((j+side+variant)%5===0)for(let k=0;k<5;k++)wall(q+.25+k*.19,.06,.4,.10,3,.33,0x868f93);
            });
            const [u,v]=point(q,.17);
            line([u,v,z+.4],[u,v,z+storey],0x5685dd);
            scan(u,v,z+.41,0,0,2.89);
            if(balcony)scan(u,v,z+1.26,axis?bay:0,axis?0:bay,0);
          }
          for(const j of [0,length-1.4])wall(j,.15,.4,1.4,3,1.4,facade);
        }
        // Actual partitions appear in sections instead of a solid top.
        const cz=z+.48;
        for(let j=5;j<(longX?w:d)-2;j+=5.4){
          box(x+(longX?j:1.6),y+(longX?1.6:j),cz,longX?.21:w-3.2,longX?d-3.2:.21,2.55,stone);
        }
        for(let s of [-1,1])box(x+(longX?2:w/2+s),y+(longX?d/2+s:2),cz,longX?w-4:.12,longX?.12:d-4,2.55,stone);
        for(let s of [-1,1])frame(x+(longX?2:w/2+s),y+(longX?d/2+s:2),z+.41,longX?w-4:.1,longX?.1:d-4,2.75,0x5284cf);
      }
      slab(x-.35,y-.35,top+.13,w+.7,d+.7,.38,white);
      for(const s of [0,1]){
        box(x,y+s*(d-.23),top+.51,w,.23,.58,stone);
        box(x+s*(w-.23),y,top+.51,.23,d,.58,stone);
      }
      // Recessed bays meet a projecting vertical screen. A short stretch
      // of shaded roof terrace faces the garden on the lower wings.
      for(let j=0;j<Math.floor(w/26);j++){
        const u=x+4+j*26;
        box(u,y+d-.18,.24,3.78,.44,top+.88,variant%2?0xd3cec5:white);
        for(let k=0;k<8;k++)box(u+.16+k*.455,y+d+.24,.24,.16,.44,top+.88,variant%2?0xb4aaa0:stone);
        frame(u,y+d,.24,3.78,.68,top+.88);
      }
      if(floors<5&&longX){
        for(const a of [x+1,x+9])for(const b of [y+1,y+d-1])box(a,b,top+.51,.21,.22,2.49,aluminium);
        for(let i=0;i<13;i++)box(x+.3+i*.78,y+.5,top+3,.26,d-1,.21,white);
        frame(x+.3,y+.5,top+3,9.6,d-1,.2);
      }
      const cx=x+w/2,cy=y+d/2;
      const liftX=x===-56&&y===-98?12:cx;
      box(liftX-3,cy-2.5,top+.52,6,5,2.05,stone);
      slab(liftX-3.22,cy-2.75,top+2.57,6.44,5.5,.22);
      service(liftX-1.18,cy-1.18,.2,2.36,2.36,top+.8,4);
      for(const delta of [-3.1,3.1]){
        run(2,cx+delta,cy,.4,cx+delta,cy,top+.8);
        run(3,cx+delta+.6,cy,.4,cx+delta+.6,cy,top+.8);
      }
      const end=longX?w:d;
      for(let t=2;t<end-8;t+=8.7){
        if(Math.abs(t+4-(longX?liftX-x:d/2))<7.2)continue;
        if((Math.round(t/9)+variant)%3===0){
          plant(x+(longX?t:3),y+(longX?4:t),top+.52,4.5,3.5,1.3);
          plant(x+(longX?t:3),y+(longX?8:t+4),top+.52,3.5,2.5,1.1);
        } else solar(x+(longX?t:3),y+(longX?3:t),top+.69,longX?8:8.2,longX?8.2:8);
      }
    }
    // North court and the pool garden.
    apartments(-56,-98,94,15,6,0);
    apartments(-55,-80,15,24,4,3);
    apartments(-14,-80,15,49,5,1);
    apartments(23,-80,16,49,4,2);
    apartments(-55,-23,53,16,4,1);
    apartments(5,-27,34,19,5,3);
    for(const [x,y,w,d] of [[-40,-72,26,3],[-30,-83,3,30],[9,-83,4,56],[-41,-30,37,4]]){
      pavers(x,y,w,d,gravel,.08);
    }
    grove(-36,-77,5.5,0,4,5);grove(-36,-65,5.4,0,4,5);
    for(const x of [4.6,18])grove(x,-77,0,7,7,6.5);
    pavers(-55,-54,38,29,0xe8e6df,.14);
    slab(-54,-51,.25,10,17,.26,stone);box(-53.6,-50.6,.51,9.2,16.2,4.28,glass,1);
    slab(-55,-52,4.79,13,19,.28);plant(-52,-47,5.1,3.8,4,1.2);
    for(let j=0;j<6;j++)box(-43.95,-50+j*3,.48,.38,.32,4.31,white);
    box(-41.5,-50,.24,20,12,.15,white);
    box(-41,-49.5,.4,19,11,.05,0x78b8ce);
    box(-30,-39,.4,8,5,.05,0x78b8ce);
    for(let i=0;i<8;i++)box(-40+i*2.15,-53,.24,.8,2,.34,white);
    for(let j=0;j<4;j++)bed(-41+j*5,-33,3,4,true,1,4.5);
    service(-51,-39,.55,2,2,1.45,7);run(7,-50,-38,1.2,-41,-38,1.2);
    frame(-41,-49.5,.45,19,11,0,0x1556af,7);
    // East court surrounds a planted pedestrian spine.
    apartments(68,-98,65,18,5,2);
    apartments(68,-77,16,41,4,0);
    apartments(116,-76,17,45,6,1);
    apartments(68,-27,65,17,5,3);
    service(103,-10.21,level(3)+.22,6,.32,.34,1);
    pavers(84,-58,32,3,stone,.1);pavers(98,-80,4,53,stone,.1);
    for(const x of [88,94,106,112])grove(x,-74,0,8,6,6);
    // Twenty-four attached homes, shallow paired roofs and private terraces.
    for(let row=0;row<3;row++){
      const y=-97+row*27;
      pavers(-136,y+12.5,53,10,0xb2bdc5,.068);
      for(let i=0;i<8;i++){
        const x=-135+i*6.45,shift=(i%4===1||i%4===2)?.87:0;
        const h=i%4===0?9.45:6.5;
        slab(x,y+shift,.2,6.43,11,.26,white);
        box(x,y+shift,.46,6.43,10.9,h, (row+i)%3===0?0xc9c6be:stone);
        for(const s of [0,1]){
          const v=y+shift+s*10.92-.09;
          box(x+.32,v,.5,4.1, .17,2.5,charcoal);
          box(x+4.97,v,.5,1.18,.17,2.45,glass,1);
          for(let f=3.65;f<h;f+=3.24){
            box(x+.37,v,f,5.71,.17,2.4,glass,1);
            for(let k=1;k<=3;k++)box(x+.35+k*1.42,v-.05,f,.1,.32,2.4,white);
            box(x+.22,v-.65,f-.21,5.99,1.31,.19,white);
            frame(x+.22,v-.65,f-.21,5.99,1.31,0);
          }
        }
        box(x-.12,y+shift-.53,h+.46,6.68,12,.24,white,i%2?5:6);
        frame(x,y+shift,.46,6.43,10.9,h);
        scan(x,y+shift+10.9,.46,0,0,h);
        if(i%3===2)solar(x+.54,y+shift+2,h+.97,5.2,4);
        tree(x+.68,y+16,.18,4+random());
      }
    }
    apartments(-135,-20,52,13,3,0);
    // Open-air retail. Each bay has a recessed glazed shopfront, transom,
    // canopy and a continuous pedestrian arcade facing the plaza.
    function shop(x,y,w,d,bays,south=true,anchor=false){
      const h=anchor?9.64:5.68, front=y+(south?d:0),sign=south?1:-1;
      slab(x,y,.12,w,d,.24);
      box(x+.18,y+.18,.36,w-.36,d-.36,h-.36,anchor?0xd4d6d5:stone);
      for(const s of [-1,1]){
        box(x+(s>0?w-.26:-.12),y,.36,.38,d,4.6,glass,1);
        for(let i=0;i<d;i+=4.2)box(x+(s>0?w-.34:-.14),y+i,.36,.48,.29,h-.36,stone);
      }
      const span=w/bays;
      for(let i=0;i<bays;i++){
        const u=x+span*i;
        box(u,front-.27,.36,span,.54,4.21,glass,1);
        box(u,front-.48,.36,.38,.96,h-.36,white);
        const n=Math.ceil(span/1.65);
        for(let j=0;j<n;j++){
          const a=u+j*span/n;
          box(a,front-.36,.36,.10,.72,4.24,aluminium);
          scan(a,front,.36,0,0,4.25,.27);
        }
        box(u,front-.36,3.33,span,.72,.14,aluminium);
        box(u+.14,front+sign*3.31,.16,.36,.36,4.65,white);
        box(u,front+(south?-.3:-4),4.54,span,4.3,.31,white);
        frame(u,front+(south?-.3:-4),4.54,span,4.3,.31);
        line([u,front+sign*3.31,.16],[u,front+sign*3.31,4.54]);
        if(anchor)for(let j=0;j<11;j++)box(u+j*.53,front-.28,4.85,.21,.66,4.7,aluminium);
      }
      // A second shop entrance faces the drop-off lane.
      if(!south){
        for(let i=0;i<bays;i++){
          const q=x+span*i;
          box(q+.36,y+d-.38,.36,span-.72,.65,3.95,i%2?glass:0x536579,1);
          for(let k=1;k<6;k++)box(q+k*span/6,y+d+.18,.36,.11,.18,4.01,aluminium);
          box(q+.18,y+d+.22,3.02,span-.36,.14,.14,stone);
          box(q,y+d-.14,.36,.51,.78,5.32,white);
          if(i%3===1)for(let k=0;k<9;k++)box(q+.52+k*.38,y+d+.36,.36,.14,.4,5.32,0xadaba6);
          scan(q,y+d,.36,0,0,4.8);frame(q,y+d,.36,span,.46,4.5);
        }
        slab(x,y+d,4.25,w,2.46,.2,white);
        for(let i=0;i<5;i++)tree(x+3.6+i*9.5,y+d+3.6,.12,4.8);
      }
      if(anchor&&x<0){
        box(x+28,y+d-.57,4.82,21,.84,7.04,stone);
        for(let j=0;j<21;j++)box(x+28+j*.98,y+d+.25,4.82,.24,.94,7.04,white);
        slab(x+27,y+d-3.46,11.86,23,5.78,.23);
        slab(x+27,y+d,4.58,23,5.68,.26,aluminium);
      }
      if(anchor&&x>0)for(let i=0;i<3;i++){
        box(x+5+9*i,y+d-.64,0,2.84,1.11,10.8,0xbfbbb5);
        box(x+5+9*i,y+d+.48,0,2.84,.36,10.8,0xd8d6cc);
      }
      slab(x-.15,y-.15,h,w+.3,d+.3,.27);
      for(const s of [0,1]){
        box(x,y+s*(d-.27),h+.27,w,.27,.64,stone);
        box(x+s*(w-.27),y,h+.27,.27,d,.64,stone);
      }
      for(let j=0;j<w-7;j+=10.2)plant(x+2+j,y+2,h+.29,3.6,3,1.36);
      run(5,x+2,y+4,h+.6,x+w-3,y+4,h+.6);
      run(5,x+2,y+4,.3,x+2,y+4,h+.6);
      if(anchor){
        solar(x+3,y+9,h+.41,15,13);
        solar(x+3,y+24,h+.41,15,d-28);
        for(let i=0;i<4;i++){
          plant(x+23,y+9+i*7,h+.27,7,5,2.21);
          service(x+23,y+9+i*7,h+.27,7,5,2.21,5);
        }
      }
    }
    shop(-135,19,50,42,3,true,true);shop(52,19,37,42,3,true,true);
    shop(-79,19,55,15,6);shop(-2,19,48,14,5);
    shop(-79,51,48,14,5,false);shop(-1,51,47,14,6,false);
    for(const x of [-130,-72,-12,8,68])bed(x,14.7,16,3,true,3,5);
    for(const x of [-70,-58,-46,-34,5,17,29,41])bed(x,41,6,3,true,1,5.8);
    for(let i=0;i<5;i++)for(let j=0;j<2;j++){
      bed(-23.5+i*4.8,24+j*32,3,7,false,1,5.5);
    }
    for(let j=0;j<7;j++){
      box(-30,32+j*3,.106,29,.11,.012,0xc8d2d6);
      box(-29+j*4,33,.107,.13,18,.012,0xc8d2d6);
    }
    for(const x of [-24,-17,-10])bed(x,36,5,3,true,1,5);
    bed(-24,45,7,3,true,2,4.5);
    // The plaza plant room sits beside the arcade. An open side exposes
    // the valve body and wheel at close range.
    slab(-14,46,.13,8,6,.24,stone);
    box(-14,46,.37,8,.34,3.5,stone);
    for(const x of [-14,-6.3])box(x,46,.37,.3,6,3.5,white);
    for(let i=0;i<13;i++)box(-13.85+i*.25,51.66,.37,.085,.34,3.5,aluminium);
    slab(-14.5,45.5,3.87,9,7,.28);
    plant(-9.5,47,4.18,2.4,1.9,.93);
    // Isolation valve, reducing flanges, fasteners, stem and handwheel.
    const blue=0x1354c5, steel=0x83adf4;
    const spool=(x,r,w,c)=>fitting(x,49,1.32,r,w,c,true);
    spool(-14,.19,8,0x2779ea);
    for(const x of [-12.65,-11.08,-9.08,-7.55]){
      spool(x-.09,.32,.18,steel);spool(x-.01,.346,.04,blue);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        fitting(x-.12,49+.26*Math.sin(a),1.32+.26*Math.cos(a),.043,.24,blue,true);
      }
      if(x<-12||x>-8){
        box(x-.25,48.61,.37,.5,.78,.66,0xb0c0ca);
        box(x-.34,48.5,.37,.68,1,.16,stone);
      }
    }
    spool(-10.75,.29,1.5,blue);spool(-10.45,.48,.9,0x2b6ed2);
    for(const x of [-10.53,-9.55])spool(x,.52,.08,steel);
    fitting(-10,49,1.44,.34,.54,blue);
    fitting(-10,49,1.89,.43,.13,steel);
    fitting(-10,49,2,.185,.16,blue);
    fitting(-10,49,2,.084,.52,steel);
    fitting(-10,49,2.46,.14,.13,blue);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      fitting(-10+.47*Math.cos(a),49+.47*Math.sin(a),2.45,.063,.085,0x2165d2);
      if(i%8===0){
        const dx=Math.cos(a)*.46,dy=Math.sin(a)*.46;
        service(-10+Math.min(0,dx)-.035,49+Math.min(0,dy)-.035,2.47,Math.abs(dx)+.07,Math.abs(dy)+.07,.046,2);
      }
    }
    for(const x of [-14,-6]){
      run(2,x,49,.36,x,49,1.32,.26);
      run(2,x,49,.36,x,x===-14?42:58,.36,.24);
    }
    scan(-14,49,1.5,8,0,0,.07);scan(-10,49,1,0,0,1.5,.06);
    run(2,-6,58,.36,37,58,.36,.24);
    for(const x of [4,17,29,37])run(2,x,58,.36,x,43,.36,.2);
    for(const y of [-69,-31,42,81])run(2,-135,y,.36,135,y,.36,.38);
    for(const x of [-102,-76,1,74])run(5,x,22,.46,x,61,.46,.48);
    run(5,-109,31,.46,76,31,.46,.62);
    run(5,-102,31,.46,-102,31,11.1,.82);run(5,-110,31,11.1,-102,31,11.1,.82);
    // Parking deck and surface bays. Aisles remain clear of the canopies.
    function car(x,y,z){
      const colour=[0xf3f5f6,0x607181,0xcad1d6,0x8896a5][Math.floor(random()*4)];
      box(x,y,z,1.94,4.5,.85,colour);box(x+.09,y+.78,z+.85,1.76,2.84,.5,0x576875);
      box(x+.16,y+1.21,z+1.35,1.62,1.92,.1,colour);
    }
    for(let j=0;j<4;j++){
      const z=j*3.16+.2;
      slab(99,20,z,40,60,.33);
      for(let i=0;i<=6;i++)for(let k=0;k<=6;k++){
        const u=99+i*6.52,v=20+k*9.86;
        if(j<3)box(u,v,z+.33,.62,.62,2.83,stone);
        if((i===0||i===6)&&k<6)box(u,v,z+.33,.46,10,.98,aluminium);
        if((k===0||k===6)&&i<6)box(u,v,z+.33,6.66,.46,.98,aluminium);
      }
      for(let i=0;i<12;i++)for(const v of [22,39,46,60,71])if(random()>.4)car(101+3*i,v,z+.34);
    }
    box(128,66,.34,9,11,12,stone);
    for(const y of [21,39,60])solar(102,y,12.54,24,7);
    for(const y of [78,95]){
      pavers(-139,y,229,7,0xb7c2cc,.115);
      for(let j=0;j<82;j++){
        const x=-138+j*2.76;
        box(x,y,.2,.09,6.5,.03,white);
        if(random()>.49)car(x+.38,y+.9,.21);
      }
    }
    pavers(-139,85,229,10,asphalt,.12);
    for(let i=0;i<6;i++){
      const x=-136+i*38;
      for(const y of [78,95]){
        if((i%3===0&&y===78)||(i%3===2&&y===95)){
          bed(x+33.5,y,3.5,7,false,1,5.7);continue;
        }
        for(let j=0;j<4;j++)box(x+j*8.52+3,y+3,.2,.31,.39,3.55,aluminium);
        solar(x,y,3.75,33,7);
        bed(x+33.5,y,3.5,7,false,1,5.7);
        run(3,x,y+3,3.7,x+32,y+3,3.7,.44);
        run(3,x+15,y+3,.36,x+15,y+3,3.7,.36);
      }
    }
    run(3,-129,83,.36,86,83,.36,.65);
    for(const [x,y,g] of [[-45,83,3],[101,63,6]]){
      box(x-.63,y-.42,.21,1.26,.84,2.09,white);
      box(x-.46,y+.44,1.17,.92,.08,.78,charcoal);
      service(x-.63,y-.42,.21,1.26,.84,2.09,g);
      run(g,x,y,.3,x,y,1.47,.34);
    }
    run(6,101,63,.42,134,63,.42,.59);
    run(6,134,63,.42,134,63,12,.46);
    for(let i=0;i<11;i++)service(100.5+i*2.8,62.54,.2,1,.86,2.04,6);
    for(let i=0;i<15;i++){
      const x=-132+i*18;
      if([1,3,4,6,7,9,10,13].includes(i))continue;
      for(let j=0;j<2;j++)box(x+4.8*j,.54,.076,4.36,1.86,.78,white);
      for(let j=0;j<2;j++)box(x+.76+4.8*j,.64,.856,2.68,1.66,.52,0x637589);
    }
    for(let i=0;i<7;i++)tree(100+i*6.18,96,.12,6.2);
    pavers(101,83,36,8,grass,.12);
    // Sample the paving edges and shop bays as well as the housing slabs.
    for(const y of [0,14,69,78,101])scan(-140,y,.13,280,0,0,.46);
    for(const x of [-140,-77,-61,47,63,140])scan(x,-101,.13,0,101,0,.4);
    for(const [x,y,w,d] of [[-135,19,50,42],[-79,19,55,15],[-2,19,48,14],[-79,51,48,14],[-1,51,47,14],[52,19,37,42]]){
      for(let t=0;t<w;t+=.66)for(const a of [y,y+d])scan(x+t,a,.35,0,0,d>20?9.2:5.3,.45);
    }
    for(const y of [80,98])scan(-136,y,3.85,221,0,0,.4);
    frame(99,20,.2,40,60,9.81,0x315ac8,6);
    for(const y of [22,39,46,60,71])for(let i=0;i<12;i++)line([101+3*i,y,10.08],[101+3*i,y+5.2,10.08],0x2452c8,6);
  }
})();
