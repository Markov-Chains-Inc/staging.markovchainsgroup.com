// Four property types drawn on the same survey grid as the tower and the site.
// Local façade coordinates run left to right. Positive depth points outdoors.
(() => {
  'use strict';
  const white=0xf5f6f3, stone=0xd4d9dc, cement=0xb5bfc8, rail=0x445361, mullion=0x273c50;
  const grass=0xb8c7be, hedge=0x779289, soil=0x8ba598, water=0x0d6bce, power=0x394bbd;
  const panes=[0x5e798b,0x485e71,0x8497a2,0x3b5064,0x536b80,0x839bab];
  const pane=k=>panes[Math.floor(k.random()*panes.length)];
  function faces(k,x,y,z,w,d,draw) {
    for(let i=0;i<4;i++){
      const horizontal=i%2===0, sign=i<2?1:-1;
      const u=horizontal?x:y, v=horizontal?y+(sign>0?d:0):x+(sign>0?w:0);
      const wall=(q,r,b,l,t,h,c,m=0)=>{
        const a=u+q, s=v+sign*r-(sign>0?0:t);
        k.box(horizontal?a:s,horizontal?s:a,z+b,horizontal?l:t,horizontal?t:l,h,c,m);
      };
      const edge=(q,r,b,h,bay=0)=>{
        const a=u+q,s=v+sign*r;
        const [X,Y]=horizontal?[a,s]:[s,a];
        for(let j=0;j<=bay;j+=.43)k.scan(X+(horizontal?j:0),Y+(horizontal?0:j),z+b,0,0,h,.31);
        k.line([X,Y,z+b],[X,Y,z+b+h],0x5087dc);
        if(bay)k.line([X,Y,z+b+.96],[X+(horizontal?bay:0),Y+(horizontal?0:bay),z+b+.96],0x5188cf);
      };
      draw(wall,edge,horizontal?w:d,horizontal,i);
    }
  }
  function coping(k,x,y,z,w,d,h=.62,c=white){
    faces(k,x,y,z,w,d,(wall,edge,width)=>{
      wall(0,-.19,0,width,.19,h,c);
      wall(0,-.21,h,width,.23,.06,cement);
    });
    k.frame(x,y,z+h,w,d,0);
  }
  function planter(k,x,y,z,w,d,h=.8){
    k.box(x,y,z,w,d,.46,stone);
    k.box(x+.08,y+.08,z+.46,w-.16,d-.16,h*.67,hedge);
    k.detail(()=>{
      for(let i=0;i<Math.max(w,d);i++){
        const a=w>d?i:0,b=w>d?0:i;
        k.box(x+.14+a,y+.14+b,z+.44,(w>d?.73:w-.28),(w>d?d-.28:.73),h*(.65+k.random()*.58),k.random()<.46?soil:hedge);
      }
    });
  }
  function lift(k,x,y,height,car){
    k.frame(x-1.36,y-1.36,0,2.72,2.72,height,0x2054b3,4);
    for(const side of [-1,1])k.service(x+side*1.18-.075,y-.88,.18,.15,.18,height,4,0x1250c4);
    k.service(x-1.04,y-1.04,car+.22,2.08,2.08,2.52,4,0x204bb8);
  }
  function pool(k,x,y,z,w,d){
    k.slab(x-.38,y-.38,z,w+.76,d+.76,.24,white);
    k.box(x,y,z+.24,w,d,.055,0x66afc3);
    k.frame(x,y,z+.32,w,d,0,water,2);
    k.detail(()=>{
      for(let i=1;i<d/2;i++)k.box(x+.14,y+i*2,z+.296,w-.28,.045,.012,0x4b94af);
      for(let i=0;i<4;i++)k.box(x+i*.37,y+.08,z+.295,.36,d-.16,.055,0x9acdd9);
      for(const p of [y+1,y+1.65]){
        k.box(x-.2,p,z+.24,.075,.07,.85,rail);
        k.box(x+.24,p,z+.24,.075,.07,.85,rail);
        k.box(x-.2,p,z+1.07,.51,.07,.06,rail);
      }
    });
  }
  const nyLevel=n=>n?4.62+(n-1)*3.16:0;
  const nyRoof=nyLevel(16);
  function newYork(k){
    const {slab,box,detail,frame,service,scan,column,tree,plant,drum}=k;
    const brick=0xb39884,lintel=0xe0d5c4, granite=0xb5a99c;
    // Context blocks stop one bay behind the street line.
    box(-26,-14,-.35,52,33,.28,0xb4bfc8);
    slab(-16,-10,-.09,32,25,.18,stone);
    box(-26,15,-.09,52,.25,.21,white);
    for(const side of [-1,1]){
      const x=side<0?-26:16.18,w=9.82,h=side<0?24:17;
      box(x,-11,-.08,w,26,.16,stone);
      box(x,-10,.08,w,20,h,0xd2d8df);
      box(x+.05,-9.96,h+.08,w-.1,19.9,.16,0xe6ebef);
      coping(k,x,-10,h+.24,w,20,.4,stone);
      for(let l=0;l<h-2;l+=3.35){
        for(const j of [0,1,2])box(x+.77+3.1*j,9.98,l+.71,2.14,.065,1.94,0xa2afbe);
        box(x,9.98,l+.58,w,.17,.14,0xe4e8ed);
      }
      for(const j of [6,13]){
        box(side*j-1.08,12,-.01,2.16,1.7,.16,rail);
        tree(side*j,12.85,.15,3.85+j*.22);
      }
    }
    for(let i=-25;i<26;i+=1.5)box(i,10,.093,.025,5,.01,cement);
    box(-15.9,-10,.09,31.8,19.87,4.48,0x415162,1);
    for(let b=0;b<=10;b++){
      const q=b*3.12-15.6;
      column(q-.35,9.74,.09,.7,.59,4.35,lintel);
      if(b===10)continue;
      for(let i=1;i<3;i++)box(q+1.04*i,9.88,.09,.085,.13,3.77,rail);
      box(q,9.89,3.13,3.12,.18,.15,rail);
      box(q,9.83,3.94,3.12,.2,.46,granite);
    }
    box(-3.41,9.84,3.51,6.82,3.92,.18,mullion);
    box(-3.41,9.84,3.69,6.82,3.92,.06,lintel);
    for(const side of [-1,1])box(3.25*side,13.44,.09,.12,.12,3.46,rail);
    // Solid masonry piers frame recessed double-hung windows. The two
    // setbacks expose full-depth terraces behind the parapet.
    for(let l=1;l<=16;l++){
      const z=nyLevel(l), lip=l===10||l===14||l===16;
      const w=l<10?32:l<14?26:20, d=l<10?20:l<14?17:14;
      const W=lip&&l<16?w+6:w, D=lip&&l<16?d+3:d;
      slab(-W/2-.09,-D/2-.09,z,W+.18,D+.18,.24,lip?lintel:granite);
      if(lip){
        coping(k,-W/2,-D/2,z+.24,W,D,l===16?.79:1.01,brick);
        for(const s of [-1,1])planter(k,-W/2+1.1,s*D/2-.58,z+.25,5.5,.97,.76);
        if(l===16)break;
        for(let i=0;i<4;i++)box(W/2-1.7,i*2-4,z+.24,.83,1.6,.55,stone);
      }
      const H=2.92;
      box(-1.8,-3.3,z+.24,3.6,6.6,2.46,stone);
      for(const a of [-.25,.25])box(w*a,-d/2+.69,z+.24,.16,d-1.38,2.46,white);
      box(-w/2+.7,-.1,z+.24,w-1.4,.18,2.46,white);
      frame(-1.8,-d/2,z,3.6,d,3.16);
      faces(k,-w/2,-d/2,z,w,d,(wall,edge,len,front)=>{
        const n=Math.floor(len/2.5),bay=len/n;
        // Redundant thickness at corners is intentional. Section views
        // reveal a continuous masonry return at both ends.
        wall(0,-.39,.24,len,.39,.66,brick);
        wall(0,-.39,2.84,len,.39,.32,brick);
        wall(0,-.38,.89,.45,.38,1.96,brick);
        for(let j=0;j<n;j++){
          const a=j*bay+.45,W=bay-.9;
          wall(a,-.23,.88,W,.12,1.97,pane(k),1);
          wall(a+W,-.38,.89,j===n-1?.45:.9,.38,1.96,brick);
          wall(a,-.16,1.77,W,.09,.08,mullion);
          wall(a-.11,-.26,.79,W+.22,.39,.13,lintel);
          if(front&&j%3===0)wall(j*bay,-.02,.24,.3,.18,H,granite);
          edge(j*bay,0,.24,H,bay);
          detail(()=>{
            wall(a+W*.5,-.17,.89,.057,.11,1.95,mullion);
            wall(a-.08,-.16,2.84,W+.16,.24,.09,lintel);
            if(j%2===1)wall(a,-.09,.94,W,.065,.22,rail);
          });
        }
        if(l===1||l===9||l===13||l===15){
          wall(0,-.12,2.92,len,.38,.24,lintel);
          wall(0,-.1,2.81,len,.25,.1,granite);
        }
      });
      for(const y of [-5.8,5.8])k.line([-w/2+.48,y,z+.36],[w/2-.48,y,z+.36],water,2);
      k.line([-5.1,5.8,z+.36],[-5.1,-5.8,z+.36],water,2);
      k.line([-7.8,1,z+2.7],[7.8,1,z+2.7],power,3);
    }
    lift(k,1.4,0,nyRoof+3.7,nyLevel(9));
    column(-1.6,-4,nyRoof+.24,5.3,8,3.64,brick);
    slab(-1.8,-4.2,nyRoof+3.88,5.7,8.4,.21,lintel);
    for(let i=0;i<13;i++)box(-.15+.24*i,4,nyRoof+.78,.15,.13,2.25,rail);
    box(-1.36,4,nyRoof+.24,1.09,.1,2.39,mullion);
    for(const y of [-4.45,.15])plant(5.4,y,nyRoof+.25,2.7,3.41,1.66);
    // Steel tank table, timber staves, hoops, supply pipe and ladder.
    const x=-5.5,y=1.45,z=nyRoof+.24;
    for(const i of [-1,1])for(const j of [-1,1])column(x+1.68*i-.12,y+1.68*j-.12,z,.24,.24,2.31,rail);
    for(const j of [-1,1])box(x-2.35,y+j*1.68-.14,z+2,4.7,.28,.38,mullion);
    drum(x,y,z+2.35,2.52,5.45,0x98816b);
    drum(x,y,z+7.8,2.81,1.32,rail,.05);
    for(let j=0;j<7;j++){
      const b=z+2.46+j*.868;
      drum(x,y,b,2.57,.09,rail);
      const p=a=>[x+2.5*Math.cos(a),y+2.5*Math.sin(a),b];
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        k.line(p(a),p(a+Math.PI/12),water,2);
        scan(...p(a),0,0,.86,.32);
      }
    }
    for(const q of [-.31,.31])box(x+q,y+2.58,z,.08,.08,8.1,rail);
    for(let j=0;j<25;j++)box(x-.31,y+2.59,z+j*.32,.67,.08,.06,rail);
    service(-5.21,1.37,.2,.22,.22,nyRoof+2.61,2,water);
    service(-5.26,1.32,z+1.1,.32,2.51,.32,2,water);
    service(-5.46,3.54,z+1.02,.71,.55,.52,2,water);
    service(-5.18,3.71,z+1.54,.16,.16,.45,2,0x244fb6);
    service(-5.51,3.65,z+1.99,.82,.29,.09,2,0x244fb6);
    service(.22,.92,.16,.31,.24,nyRoof+.65,3,power);
  }

  const krLevel=n=>n?4.25+(n-1)*2.96:0;
  function seoul(k){
    const {slab,box,detail,frame,service,scan,column,tree,plant}=k;
    slab(-91,-77,-.28,182,154,.28,0xd5dbdf);
    // The garage sits beneath the planted deck. Its bays and cores are
    // visible through the deck in the twin. The two aisles meet the portal.
    frame(-83,-68,-3.45,166,136,3.17,0x5488cd,6);
    for(const y of [-57,-34,-11,12,35,58]){
      for(const x of [-78,-21,34]){
        frame(x,y-5,-3.44,43,10,0,0x507ad6,6);
        for(let i=0;i<16;i++){
          const a=x+i*2.68;
          k.line([a,y-5,-3.43],[a,y+5,-3.43],0x638ad1,6);
          if(i%3===0)frame(a,y,-3.43,.58,.58,3.15,0x4a6cc5,6);
        }
        k.line([x,y,-3.43],[x+43,y,-3.43],0x5380c2,6);
      }
    }
    for(const x of [23.5,30.5])k.line([x,57,.24],[x,39,-3.4],0x2444a2,6);
    service(26.38,67.6,-3.44,.42,.42,4,2,water);
    service(-78,67.6,-3.44,156,.42,.42,2,water);
    // The service lines share the same survey grid as the lobby above.
    for(const x of [-28,27]){
      box(x-3.7,-77,.005,7.4,154,.07,0x8996a1);
      for(let y=-74;y<77;y+=5)box(x-.06,y,.08,.12,2.5,.015,stone);
      service(x-1,-60,.2,.45,122,.4,2,water);
      service(x+2,-60,.2,.37,122,.42,3,power);
      for(let y=-64;y<64;y+=7)tree(x-5.38,y,.06,4+k.random()*3);
    }
    for(let r=0;r<3;r++){
      const yc=(r-1)*49;
      service(-65,yc+.8,.23,129,.42,.42,2,water);
      service(-65,yc-1.2,.22,129,.41,.42,3,power);
      for(let j=0;j<3;j++){
        const id=r*3+j;
        const X=55*(j-1)+(j===1?0:(r===1?1:-1)*3);
        const Y=yc+[0,-5,5,4,-3,-4,-4,3,-3][id];
        const w=42,d=14,x=X-21,y=Y-7;
        const floors=[22,21,20,20,22,21,21,22,20][id],deck=krLevel(floors);
        const band=[0x778892,0x8a9091,0x96a6ab][(j+2*r)%3];
        box(x-2,y-3,.01,46,12,.12,0xe7e8e7);
        box(x-2,y+9,.01,46,5,.12,0xe7e8e7);
        box(x,y+1,.12,42,7,.02,stone);
        box(x+4,y+1,.13,34,12,4.12,0x506171,1);
        for(let q=0;q<=41;q+=8)column(x+.65+q,y+.41,.11,.86,13.2,4.14,white);
        box(X-3,y+11,3.4,6,5.55,.26,rail);
        for(let l=1;l<=floors;l++){
          const z=krLevel(l);
          slab(x,y,z,w,d,.29,l===floors?white:0xe5e8e6);
          if(l===floors)break;
          // Enclosed loggias, ribbon windows, party walls and a rear
          // access corridor. A wider strip marks paired service shafts.
          const tint=pane(k);
          for(const back of [false,true]){
            const yy=back?y:y+d-.44;
            box(x+.25,yy,z+.29,w-.5,.42,2.68,back?0x687b8c:tint,1);
            box(x,back?y-.1:y+d-.37,z+.29,w,.48,back?1.5:.58,white);
            for(let q=0;q<6;q++){
              const a=x+q*7;
              box(a,back?y-.3:y+d-.17,z+.29,1.2,.48,2.68,q===2||q===5?band:white);
              detail(()=>{
                for(let m=1;m<4;m++)box(a+1.21+m*1.44,back?yy-.11:yy+.41,z+.74,.085,.11,2.2,stone);
              });
            }
          }
          for(let q=0;q<=6;q++){
            const a=x+q*6.94;
            box(a,y,z+.29,.36,d,2.61,q%2?stone:white);
            if(q%2===0)k.line([a,y,z],[a,y+d,z],0x3974d8);
            scan(a,y+d,z,0,0,2.92,.82);
          }
          box(x+.4,y+1.8,z+.29,41,.17,2.47,stone);
          for(const s of [-1,1])box(X+s*20.87-.17,y+5,z+.29,.34,4,2.68,band);
        }
        for(const sign of [-1,1]){
          const a=X+sign*10-2.5;
          column(a,y-1.46,0,5,2.72,deck+2.7,0xced5d5);
          box(a+.38,y-1.5,.1,1.03,.18,deck+2.3,rail);
          slab(a-.26,y-1.72,deck+2.7,5.52,3.24,.2,white);
          plant(a+.47,y+1.9,deck+.3,3.2,2.24,1.15);
          for(const edge of [x+.4,X+20]){
            const a=edge+(sign>0?0:-.21);
            box(a,y+13.95,4.25,.44,.54,deck-3.69,white);
          }
        }
        coping(k,x,y,deck+.29,w,d,.84);
        column(X-2.1,Y-1.94,deck+.29,4.2,3.88,2.46,stone);
        slab(X-2.24,Y-2.08,deck+2.75,4.48,4.16,.24,white);
        for(const sign of [-1,1]){
          column(X+sign*20.83-.36,Y-3.56,.15,.72,2.67,deck+.54,white);
          box(X+sign*20.83-.36,Y+.26,.15,.72,3.87,deck+.54,band);
        }
        const cap=id%3===0?2.96:1.76;
        for(const a of [x+.4,X+14.4]){
          column(a,y+.12,deck+.28,.46,d-.24,cap,white);
          column(a+5.7,y+.12,deck+.28,.46,d-.24,cap,white);
          slab(a-.15,y-.06,deck+.28+cap,6.5,d+.26,.22,white);
        }
        if(id%3===1){
          k.solar(X-11.5,Y+2.77,deck+.56,22.9,3.42);
          for(const side of [-1,1])plant(X+side*4.68-1.58,Y-2.93,deck+.31,3.16,4.48,1.37);
        }else{
          for(const side of [-1,1])k.solar(X+side*7.2-3.12,Y-.31,deck+.56,6.24,5.89);
        }
        lift(k,X,Y,deck+1.2,krLevel(12));
        service(X-4.5,Y,.2,.34,.4,deck+.5,2,water);
        service(X-4.5,Math.min(yc+.8,Y),.2,.36,Math.abs(Y-yc-.8)+.38,.45,2,water);
        service(X+3,Math.min(yc-1.2,Y),.2,.36,Math.abs(Y-yc+1.2)+.38,.45,3,power);
        service(X+3,Y,.2,.34,.4,deck+.5,3,power);
        // Entry courts meet a planted pedestrian spine, away from ramps.
        box(X-2.8,Y+8,.01,5.6,13,.17,white);
        for(const sign of [-1,1]){
          const a=X+(sign===1?4.5:-20.5);
          box(a,Y+10,.15,16,7,.12,grass);
          for(let m=0;m<4;m++)tree(a+1.6+m*3.9,Y+11+k.random()*4.3,.28,4+k.random()*4.7);
          planter(k,a,Y+17,.08,16,.8);
        }
      }
    }
    for(const y of [-73,-26,23,68]){
      box(-90,y,.08,180,3,.09,0xeff0ed);
      for(let j=0;j<3;j++){
        const X=55*(j-1);
        box(X-20,y+4,.13,40,3,.1,grass);
        for(let i=0;i<8;i++)tree(X-18+i*5,y+5.5,.23,4+k.random()*3.7);
      }
    }
    for(const s of [-1,1]){
      box(s*84-6,-74,.11,12,147,.13,grass);
      box(s*82-1.3,-74,.24,2.6,147,.1,white);
      for(let i=0;i<26;i++){
        tree(s*87+k.random()*2,-70+i*5.55,.24,5+k.random()*3.7);
        if(i%3)tree(s*79,-70+i*5.55,.24,4+k.random()*2.7);
      }
      for(let y=-62;y<70;y+=49){
        planter(k,s*86-3.87,y,.22,8.4,1.42);
        box(s*82-6,y+.62,.35,12,2,.11,white);
      }
    }
    // Recessed parking portal, kerbs and the transverse sump at its lip.
    const x=27,y=59;
    box(x-3.74,y-3.7,.085,7.48,15,.095,mullion);
    for(const s of [-1,1]){
      column(x+s*3.75-.21,y-4,.17,.42,14,1.12,stone);
      column(x+s*3.75-.21,y-4,1.29,.42,5,2.84,stone);
    }
    box(x-3.65,y-3.65,.19,7.3,.47,3.62,0x182c3d);
    slab(x-4.24,y-4.4,4.13,8.48,5.86,.36,white);
    for(let j=0;j<18;j++)box(x-3.53,y+1+j*.51,.18,7.06,.068,.025,0x62748a);
    service(x-2.91,y+9,.22,5.82,.47,.5,2,water);
    service(x-.99,y+1,.22,.45,8.45,.42,2,water);
    service(x-1.83,y+8.5,.27,1.91,1.39,.79,2,water);
    for(const a of [-1.56,-.73]){
      service(x+a,y+8.72,1.06,.56,.87,.65,2,0x244fb6);
      service(x+a+.09,y+8.92,1.71,.37,.48,.21,2,0x2584de);
    }
  }

  const sgLevel=n=>n*3.28+Math.min(n,2)*1.18+[10,18,26].filter(l=>l<n).length*3.2;
  function singapore(k){
    const {slab,box,detail,frame,service,scan,column,tree,plant}=k;
    const deck=sgLevel(2);
    slab(-35,-27,-.21,70,54,.26,stone);
    // Recessed arrival court, two-storey podium and a planted common deck.
    for(let i=0;i<2;i++){
      const z=sgLevel(i);
      const y=i?22:19;
      box(-29,-22,z+.18,58,22+y,4.28,0x3b5367,1);
      for(let j=-29;j<=29;j+=1.61)box(j,y,z+.18,.1,.23,4.28,rail);
      for(const s of [-1,1]){
        for(let j=-22;j<=y;j+=.68)box(s*29-.08,j,z+.18,.32,.19,4.28,0x93a09c);
        for(let j=0;j<5;j++)box(s*21+j*.68,y,z+.22,.29,1.18,4.14,white);
      }
      slab(-31,-23,sgLevel(i+1),62,46.5,.32,white);
    }
    for(let i=-30;i<=30;i+=5)column(i-.24,22.4,.05,.48,.6,4.41,white);
    for(let i=0;i<6;i++)column(-30.5,-20+i*7,.05,.48,.6,deck,white);
    coping(k,-31,-23,deck+.32,62,46.5,.71);
    for(const sign of [-1,1]){
      planter(k,sign*29-1.2,-22,deck+.32,2.4,44,1.44);
      for(let i=-19;i<22;i+=6.2){
        tree(sign*29,i,deck+.48,4.2+k.random()*2.9);
        tree(sign*33.44,i,.05,5.1+k.random()*2.9);
      }
    }
    planter(k,-29,21.12,deck+.32,57,1.83,1.18);
    for(let i=-26;i<29;i+=5.72)tree(i,21.64,deck+.32,4.52);
    pool(k,-3,11,deck+.32,27.5,8.45);
    for(let j=0;j<9;j++){
      const x=-1.8+j*2.1;
      box(x,7.48,deck+.32,.85,2.09,.37,0xb4a89b);
      box(x,7.48,deck+.66,.85,.52,.21,white);
    }
    planter(k,-26,15,deck+.32,20,2.4,1.26);
    plant(25.6,11.4,deck+.32,1.97,2.28,.97);
    service(25.48,11.34,deck+.33,2.1,2.42,.94,3,power);
    service(11.85,12.26,deck+.53,13.75,.24,.24,3,power);
    service(11.85,-6.46,deck+.53,.25,18.95,.25,3,power);
    for(const [X,Y] of [[15,-10],[-15,4]]){
      const x=X-11,y=Y-9,roof=X>0?28:25,top=sgLevel(roof);
      for(let l=2;l<=roof;l++){
        const z=sgLevel(l),garden=[10,18,26].includes(l),h=sgLevel(l+1)-z;
        const over=garden?.96:0;
        if(l>2)slab(x-over,y-over,z,22+2*over,18+2*over,garden?.48:.26,white);
        if(l===roof)break;
        // Fins continue across open garden storeys. Tall unglazed slots
        // leave clear views between the core and the tree canopies.
        box(X-2.9,Y-3,z+.27,5.8,6.1,h-.27,cement);
        frame(X-2.9,Y-3,z,5.8,6.1,h);
        for(const a of [-1,1]){
          box(X+a*9.54-.19,Y-.88,z+.26,.38,1.76,h-.26,white);
          box(X-.53,Y+a*7.42-.18,z+.26,1.06,.36,h-.26,stone);
        }
        if(garden){
          // Core returns end at the outdoor garden, leaving a planted bay.
          for(const s of [-1,1]){
            planter(k,x-.44,Y+s*9.05-.77,z+.48,22.88,1.54,1.36);
            planter(k,X+s*11.08-.61,y+.85,z+.48,1.22,16.3,1.62);
            for(let i=0;i<5;i++)tree(x+1.76+i*4.58,Y+s*8.8,z+.91,3+k.random()*1.95);
            for(let i=-1;i<=1;i++)tree(X+s*10.63,Y+4.64*i,z+.91,3+k.random()*1.5);
          }
          service(X+4.76,Y+3,z+1.05,.25,6.15,.29,2,water);
          service(x-.25,Y+8.96,z+1.05,22.5,.26,.26,2,water);
          service(X+4.52,Y+8.43,z+.89,.72,.81,.64,2,water);
        }else{
          for(const a of [-1,1]){
            box(X+a*4.5-.12,y+1.78,z+.26,.24,14.37,2.56,white);
            box(x+1.4,Y+a*1.76-.12,z+.26,19.2,.24,2.56,stone);
          }
          faces(k,x,y,z,22,18,(wall,edge,len,front)=>{
            const n=front?12:10,bay=(len-2.76)/n;
            for(let j=0;j<n;j++){
              const q=1.38+j*bay;
              wall(q,-1.64,.27,bay,.18,3.01,pane(k),1);
              wall(q,-1.48,.26,j%4?.088:.23,j%4?.11:1.59,3.02,j%4?mullion:white);
              if(j%2===0)edge(q,-.11,.26,3.02,2*bay);
              detail(()=>wall(q,-.18,.26,.064,.1,1.14,rail));
            }
            wall(.1,-.13,.29,len-.2,.05,1.08,0x9dbfd6,2);
            wall(.1,-.15,1.36,len-.2,.09,.068,rail);
            wall(.1,-.15,.32,len-.2,.09,.09,rail);
            if(front&&l%3===1){
              const a=l%2?2.53:len-6.72;
              wall(a,-.51,.26,4.2,.65,.62,white);
              wall(a+.09,-.42,.87,4.02,.48,.61,soil);
            }
          });
        }
        k.line([X+4.86,Y+3,z+.66],[x+1,Y+3,z+.66],water,2);
        k.line([X-3,Y-6,z+h-.4],[X-3,Y+6,z+h-.4],power,3);
      }
      for(const s of [-1,1]){
        for(const a of [x+.2,x+16.86]){
          column(a,Y+s*8.63-.29,deck,1.04,.58,top-deck+3.7,white);
          for(let i=0;i<6;i++)box(a+1.2+i*.34,Y+s*8.9-.16,deck,.11,.32,top-deck+3.6,0xc9d1cf);
        }
        column(X+s*10.97-.26,Y-.95,deck,.52,2.12,top-deck+3.7,white);
      }
      slab(x-.86,y-.78,top+3.7,23.72,19.56,.39,white);
      k.solar(x+.39,y+.44,top+4.19,21.22,5.8);
      for(const a of [x+.76,x+15.1]){
        plant(a,y+8.7,top+4.1,5.1,3,1.28);
        for(let q=0;q<8;q++)box(a+q*.64,y+14.3,top+4.1,.17,2.86,.8,cement);
      }
      column(X-2.4,Y-1.62,top+4.09,4.8,7.46,2.68,stone);
      slab(X-2.64,Y-1.78,top+6.77,5.28,7.78,.22,white);
      if(X<0)for(const j of [x+1.51,x+17.12]){
        planter(k,j,y+.55,sgLevel(24)+.24,3.4,1.32);
      }
      lift(k,X,Y,top+5.2,sgLevel(12));
      service(X+4.76,Y+2.87,0,.26,.25,top,2,water);
      service(X-3.15,Y-.15,0,.3,.3,top+4.16,3,power);
    }
    const bridge=sgLevel(18)+.07;
    slab(-4.06,-5,bridge,8.12,4,.41,white);
    for(const edge of [-4.96,-1.77])planter(k,-3.1,edge,bridge+.41,6.2,.74,.89);
    for(let i=-2;i<=2;i++){
      box(i*1.4,-5,bridge+4.15,.15,4,.24,stone);
      for(const y of [-4.9,-1.3])box(i*1.4,y,bridge+.41,.15,.15,3.75,white);
    }
  }

  const auLevel=n=>n*3.16;
  function australia(k){
    const {slab,box,detail,frame,service,column,tree,plant,solar}=k;
    const sandstone=0xc4af97,timber=0x9a7e65;
    slab(-44,-37,-.21,88,74,.28,0xd7dada);
    for(const [x,y,w,d,num] of [[-38,-32,60,16,6],[-38,-13,16,30,5]]){
      for(let l=0;l<=num;l++){
        const z=auLevel(l),deck=l===num-1;
        const a=x+(deck?1.66:0),b=y+(deck?1.66:0),W=w-(deck?3.32:0),D=d-(deck?3.32:0);
        const over=l===num?1.66:0;
        slab(x+over,y+over,z,w-2*over,d-2*over,.26,white);
        if(l===num){
          coping(k,x+over,y+over,z+.26,w-2*over,d-2*over,.53);
          plant(x+2.6,y+2.6,z+.26,3.5,3.1);
          plant(x+2.6,y+6.3,z+.26,3.5,3.1);
          for(const t of (w>d?[.14,.37,.73]:[.13,.64])){
            const h=w>d,ax=h?x+w*t:x+7,ay=h?y+3:y+d*t;
            solar(ax,ay,z+.5,h&&t!==.37?10.62:5,h?6.43:4.99);
            if(h)plant(ax+4,ay+7.55,z+.26,4.5,2.4,1.11);
          }
          column(x+w*.5-1.7,y+d*.5-2,z+.26,3.4,4,2.4,stone);
          slab(x+w*.5-1.91,y+d*.5-2.21,z+2.67,3.82,4.42,.23,white);
          break;
        }
        if(deck)coping(k,x,y,z+.26,w,d,.93);
        const X=x+w/2,Y=y+d/2;
        frame(X-2.3,Y-2.3,z,4.6,4.6,3.16);
        box(X-2.3,Y-2.3,z+.26,4.6,4.6,2.9,stone);
        box(X-.14,b+1.8,z+.26,.28,D-3.6,2.42,white);
        box(a+1.8,Y-.14,z+.26,W-3.6,.28,2.42,stone);
        faces(k,a,b,z,W,D,(wall,edge,len,front,side)=>{
          const n=Math.round(len/6),bay=len/n;
          for(let j=0;j<n;j++){
            const q=j*bay;
            const end=j===0||j===n-1;
            wall(q,-1.91,.26,bay,.13,2.9,pane(k),1);
            wall(q,-1.79,.26,.25,1.89,2.9,white);
            wall(q,-.08,.26,bay,.17,.86,stone);
            wall(q,-.03,1.14,bay,.07,.085,rail);
            edge(q,0,.26,2.9,bay);
            detail(()=>{
              for(let i=1;i<4;i++)wall(q+bay*i/4,-1.82,.26,.07,.15,2.9,rail);
              for(let i=1;i<=8;i++)wall(q+bay*i/9,-.06,1.1,.06,.06,.34,rail);
              wall(q,-.06,1.43,bay,.06,.06,rail);
            });
            if(end||j%3===1){
              wall(q,-.14,.26,end?bay*.57:1.46,.32,2.9,sandstone);
            }else{
              // Sliding screen tracks are aligned with the balcony nosing.
              const start=q+((j+l)%2===0?.31:bay-2.77);
              for(let i=0;i<10;i++)wall(start+i*.24,.08,.3,.11,.22,2.73,timber);
              for(const zz of [.28,3.02])wall(q,.08,zz,bay,.16,.07,rail);
            }
            if(j%3===1&&l%2){
              wall(q+1.5,-.43,.26,bay-1.51,.63,.92,white);
              wall(q+1.56,-.37,1.18,bay-1.64,.51,.47,hedge);
            }
          }
        });
        k.line([x+2,Y,z+.55],[x+w-2,Y,z+.55],water,2);
      }
      lift(k,x+w*.5,y+d*.5,auLevel(num),auLevel(2));
      service(x+w*.5-2.19,y+d*.5,.1,.23,.21,auLevel(num),2,water);
      service(x+w*.5+2.09,y+d*.5,.1,.23,.21,auLevel(num),3,power);
    }
    // Narrow terrace houses facing the communal garden. The end units
    // step up a storey and each pair shares a deeply inset front porch.
    for(const across of [true,false]){
      const n=across?12:8;
      for(let i=0;i<n;i++){
        const x=across?-38+i*6:28,y=across?21:-31+i*6;
        const h=i%6===0||i%6===5?3:2,shift=i%4<2?.74:0;
        const xx=across?x:x+shift, yy=across?y+shift:y;
        const w=across?6:11,d=across?11:6;
        const skin=i%4<2?sandstone:0xd1d4d2;
        for(let l=0;l<=h;l++){
          const z=auLevel(l);
          slab(xx,yy,z,w,d,.24,l===h?stone:white);
          if(l===h){
            coping(k,xx,yy,z+.24,w,d,.32,skin);
            if(i%5!==0){
              solar(xx+1.15,yy+1.13,z+.44,w-3.31,d-4.53);
              box(xx+w-1.9,yy+d-2.8,z+.24,1.14,1.38,.82,cement);
              box(xx+w-1.94,yy+d-2.84,z+1.06,1.22,1.46,.1,rail);
            }
            else plant(xx+1.22,yy+2.05,z+.26,2.5,2.04,.99);
            break;
          }
          faces(k,xx,yy,z,w,d,(wall,edge,len,front,side)=>{
            if(front!==across){wall(0,-.17,.24,len,.17,2.92,skin);return}
            wall(.1,-1.04,.24,len-.2,.16,2.92,pane(k),1);
            wall(.1,-.99,.24,1.65,.99,2.92,skin);
            wall(len-.34,-1,.24,.34,1.1,2.92,white);
            wall(1.62,-.01,2.86,4.38,.29,.17,rail);
            wall(1.65,-.97,.24,4,.12,l?.82:.16,skin);
            edge(1.65,0,.24,2.92,4.1);
            for(let m=0;m<4;m++)wall(1.65+m,-.89,.24,.08,.14,2.92,rail);
            if(l){
              for(let j=0;j<9;j++)wall(1.6+j*.19,-.11,.24,.084,.25,2.92,timber);
            }else if(side<2){
              wall(1.59,-.31,2.68,2.36,1.64,.14,white);
              wall(1.6,-.44,.24,.16,1.5,2.45,skin);
            }
          });
        }
        service(xx+.42,yy+.56,.21,.17,.18,auLevel(h),2,water);
        if(across)service(xx+.42,17.77,.21,.18,yy-17.13,.19,2,water);
        else service(24.39,yy+.56,.21,xx-23.82,.18,.19,2,water);
      }
    }
    box(-19,-12,.07,41,27,.09,grass);
    box(-21,.3,.16,46,3,.09,white);
    box(2,-16,.16,3,33,.09,white);
    for(const [x,y,w,d] of [[-19,-12,18,10],[7,-12,15,10],[-19,5,18,10],[7,5,15,10]]){
      planter(k,x,y,.16,w,1.16,.69);
      box(x,y+2.5,.16,w,1.17,.29,stone);
      for(let i=0;i<6;i++)tree(x+1.6+k.random()*(w-3),y+2+k.random()*7,.21,4.6+k.random()*3.65);
      for(const a of [x+1.75,x+w-5.4]){
        box(a,y+3,.5,3.62,.58,.12,timber);
        for(const s of [0,3.32])box(a+s,y+3.05,.21,.24,.49,.32,rail);
      }
    }
    for(const x of [-17,-10]){
      for(const y of [-5.4,-2.9])box(x,y,.25,.18,.18,2.73,rail);
      box(x,-5.51,2.98,.18,2.94,.17,rail);
    }
    for(let i=0;i<20;i++)box(-17.22+i*.39,-5.67,3.15,.15,3.33,.16,timber);
    for(const y of [-5.4,-2.9])box(-17,y,2.98,7.11,.18,.17,rail);
    planter(k,35,20,.07,6,15,1.11);
    for(let i=0;i<4;i++)tree(38.5,21+i*4,.08,5.1+k.random()*3);
    for(let i=0;i<12;i++)tree(-35+i*6,34,.08,4+k.random()*3.4);
    for(let i=0;i<9;i++)tree(-41,-30+i*6,.08,4.5+k.random()*4);
    for(let i=0;i<8;i++)tree(41,-29+i*6,.08,4+k.random()*3);
    box(2.1,-.11,.25,2.81,.68,.08,rail);
    for(let i=0;i<22;i++)box(2.18+i*.126,-.1,.331,.063,.66,.02,cement);
    service(2.1,-.11,.25,2.81,.68,.16,2,water);
    for(let i=0;i<14;i++)service(2.15+i*.2,-.09,.41,.063,.63,.04,2,0x4e9be7);
    service(3.4,-24,.23,.26,42,.22,2,water);
    service(-33,17.77,.21,65,.26,.24,2,water);
    service(24.39,-32,.21,.26,50,.24,2,water);
    service(-32,2,.21,36,.25,.22,2,water);
    service(-10.3,-24,.21,13.9,.24,.22,2,water);
    for(const z of [.33,3.02])service(-1.87,-15.93,auLevel(4)+z,5.51,.25,.12,1,0x174bb5);
    for(let i=0;i<10;i++)service(-1.69+i*.24,-15.92,auLevel(4)+.3,.11,.22,2.73,1,0x174bb5);
  }

  window.OkaSites={...window.OkaSites,
    'new-york':{
      angle:-26,pitch:22,partSpan:{tank:22},width:52,depth:33,height:62,roof:16,level:nyLevel,
      parts:{tank:[-5.1,3.79,nyRoof+1.52],lift:[1.4,0,nyLevel(9)+1.47]},
      buildings:{tank:[0,0,48,43],lift:[0,0,30,48]},
      titles:{tank:'Tank valve',lift:'Lift doors'},labels:{tank:'W-16',lift:'L-09'},build:newYork
    },
    seoul:{
      angle:-26,pitch:34,width:182,depth:154,height:71,roof:22,level:krLevel,
      parts:{sump:[26.2,68,1],lift:[0,52,krLevel(12)+1.47]},
      buildings:{sump:[27,59,2,49],lift:[0,52,33,84]},
      titles:{sump:'Garage pump',lift:'Lift doors'},labels:{sump:'P-01',lift:'L-12'},build:seoul
    },
    singapore:{
      angle:-20,pitch:24,separation:.00315,width:70,depth:54,height:111,roof:28,level:sgLevel,
      parts:{terrace:[19.88,-1.07,sgLevel(18)+1.19],pool:[26.55,12.56,sgLevel(2)+.74]},
      buildings:{terrace:[15,-10,57,84],pool:[11,13,9,48]},
      titles:{terrace:'Terrace valve',pool:'Pool pump'},labels:{terrace:'I-18',pool:'P-02'},build:singapore
    },
    australia:{
      angle:-31,pitch:34,width:88,depth:74,height:21,roof:6,level:auLevel,
      parts:{drain:[3.5,.23,.36],screen:[-.68,-15.8,auLevel(4)+1.54]},
      buildings:{drain:[1,2,0,49],screen:[-8,-24,10,71]},
      titles:{drain:'Courtyard drain',screen:'Terrace screen'},labels:{drain:'D-00',screen:'S-04'},build:australia
    }
  };
})();
