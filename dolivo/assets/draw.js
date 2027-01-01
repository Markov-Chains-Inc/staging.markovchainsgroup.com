'use strict';
const Art = (() => {
  const {rad,width,length,foot} = Solar;
  const blue='#154db6', orange='#ff5508', line='#7899cc';
  const {min,max,sin,cos,abs} = Math;
  const f=x=>+x.toFixed(2);
  const xy=(x,y)=>f(x)+' '+f(y);
  const point=a=>xy(...a);
  const path=(d,stroke=blue,w=1,fill='none',extras='')=>`<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}" ${extras}/>`;
  const poly=(corners,fill,stroke='none',w=1,extras='')=>path('M'+corners.map(point).join('L')+'Z',stroke,w,fill,extras);
  const text=(x,y,caption,size=17,anchor='middle',color=blue,extra='')=>`<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-size="${size}" fill="${color}" ${extra}>${caption}</text>`;
  const dot=(x,y,r,fill,stroke='none',w=1)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const svg=(view,label,content,cls='')=>`<svg viewBox="${view}" class="${cls}" xmlns="http://www.w3.org/2000/svg" fill="none" role="img" aria-label="${label}" stroke-linejoin="round">${content}</svg>`;
  function transform(p,q,r,w,h) {
    return 'matrix('+[ (q[0]-p[0])/w,(q[1]-p[1])/w,(r[0]-p[0])/h,(r[1]-p[1])/h,...p].map(x=>+x.toFixed(5)).join(' ')+')';
  }
  function moduleDefs(id) {
    return `<defs>
      <pattern id="${id}cells" x="3.5" y="3" width="18" height="17.83" patternUnits="userSpaceOnUse"><path d="M0 0H18V17.83H0ZM9 0V17.83" stroke="#e0f4ff" stroke-opacity=".66" stroke-width="1.25"/></pattern>
      <linearGradient id="${id}solar" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="#113d9b"/><stop offset=".47" stop-color="#1858cd"/><stop offset="1" stop-color="#538afa"/></linearGradient>
      <pattern id="${id}pv" width="115" height="220" patternUnits="userSpaceOnUse">
        <path d="M0 0H115V220H0Z" fill="#cbdeff" stroke="#09347e" stroke-width="3"/>
        <path d="M3 3H112V217H3Z" fill="url(#${id}solar)"/>
        <path d="M3 3H112V217H3Z" fill="url(#${id}cells)"/>
        <path d="M3 110H112M3 3H112V216" stroke="#f6fbff" stroke-width="2.4"/>
      </pattern>
      <linearGradient id="${id}glint" x1="0" x2="1" y1=".7" y2=".45"><stop stop-color="#b7e6ff" stop-opacity=".12"/><stop offset=".24" stop-color="#b7e6ff" stop-opacity="0"/><stop offset=".44" stop-color="#bde6ff" stop-opacity=".33"/><stop offset=".45" stop-color="#b7e6ff" stop-opacity=".1"/><stop offset=".78" stop-color="#b7e6ff" stop-opacity="0"/><stop offset="1" stop-color="#b7e6ff" stop-opacity=".33"/></linearGradient>
      <pattern id="${id}shade" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#6b99ee" stroke-width=".9"/></pattern>
    </defs>`;
  }
  const ground=(x,y,z=0)=>[715+25.74*x-9.68*y,363-5.13*x-13.64*y-23.32*z];
  const plan=(x,y)=>[500+26*x,300-26*y];
  function array(model,overhead,id) {
    const {site,now}=model;
    const project = overhead ? plan : ground;
    const {x,y,z} = now.beam;
    const cast=([a,b,h])=>project(a-h*x/z,b-h*y/z);
    let shadows='',racks='';
    const banks=site.rows.flatMap(row=>row.banks);
    // Back banks first. Sort coplanar tables by the depth of their centres.
    const depth=b=>ground(...site.xyz((b.u+b.end)/2,b.v))[1];
    banks.sort((a,b)=>depth(a)-depth(b));
    for(const bank of banks) {
      const {u,v,n,end}=bank;
      const at=(x,l)=>site.panel(bank,x,l);
      const face=(a,b,h)=>[at(a,0),at(b,0),at(b,h),at(a,h)];
      const vertices=face(u,end,length);
      const [p,q,r,t]=vertices.map(a=>project(...a));
      shadows+=poly(vertices.map(cast),'#88a9da');
      let body='';
      if(!overhead) {
        const legs=Math.ceil(n/2);
        for(let i=0;i<legs;i++) {
          const post=u+(end-u)*(i+.5)/legs;
          const [front,back]=[.31,1.89].map(l=>ground(...at(post,l)));
          const [a,b]=[.31,1.89].map(l=>ground(...site.xyz(post,v+l*site.ct)));
          const steel='M'+point(a)+'L'+point(front)+'L'+point(back)+'L'+point(b);
          body+=path(steel,'#16447f',2.6)+path(steel,'#eef5ff',.8);
          body+=path('M'+point(front)+'L'+point(b)+'M'+point(a)+'L'+point(back),'#26549a',1.15);
          body+=path('M'+point(a)+'m-3 0l6 -1M'+point(b)+'m-3 0l6 -1','#174788',2);
        }
        const lower=([x,y])=>[x,y+3];
        body+=poly([p,q,lower(q),lower(p)],'#99bde9','#0c439d',1.1);
        body+=poly([p,t,lower(t),lower(p)],'#b1c7ef','#0c439d',1.1);
      }
      const w=115*n;
      body+=`<g transform="${transform(p,q,t,w,220)}"><rect width="${w}" height="220" fill="url(#${id}pv)"/><rect width="${w}" height="220" fill="url(#${id}glint)"/></g>`;
      body+=poly([p,q,r,t],'none','#0c439d',1.1);
      for(const patch of now.patches) if(patch.bank===bank) {
        const corners=face(patch.u,patch.end,patch.top).map(a=>project(...a));
        body+=poly(corners,'#061e59','none',0,'opacity=".73"')+poly(corners,'url(#'+id+'shade)');
      }
      const index=site.rows.findIndex(row=>row.v===v);
      const outline=poly([p,q,r,t],'none',orange,2.7,'class="outline"');
      racks+=`<g class="bank" data-row="${index+1}" style="--i:${index}">${body}${outline}</g>`;
    }
    const boundary=poly([[-18,-12],[18,-12],[18,12],[-18,12]].map(p=>ground(...p)),'#fff');
    const region=overhead?'parcel':'shadow-zone';
    const mask=overhead?'':'<clipPath id="shadow-zone">'+boundary+'</clipPath>';
    const groundShade=mask+'<g fill-opacity=".49" clip-path="url(#'+region+')">'+shadows+'</g>';
    return moduleDefs(id)+(id==='layers'?'':groundShade)+racks;
  }
  function compass(x,y,rotation,scale=1) {
    let ticks='';
    for(let i=0;i<36;i++) ticks+=`<path transform="rotate(${i*10})" d="M0 29v${i%9?3:7}" stroke="${blue}" stroke-width="${i%9?1:1.8}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${rotation})"><circle r="29" fill="#fbfdff" stroke="${line}"/>${ticks}<path d="M0 -24L8 16L0 9L-8 16Z" stroke="${blue}" fill="white"/><path d="M0 -24V9L-8 16Z" fill="${blue}"/>${text(0,-42,'N',16)}</g>`;
  }
  function inverter() {

    const box=(x,y,z)=>ground(x,y,z);
    const top=[[15.45,-6.22],[17.15,-6.22],[17.15,-5.18],[15.45,-5.18]];
    const corners=h=>top.map(([a,b])=>box(a,b,h));
    let out='';
    const [a,b,,d]=corners(0),[e,g,h,i]=corners(1.86);
    out+=poly([a,b,g,e],'white',blue,1.3)+poly([a,e,i,d],'#accbf8',blue,1.3)+poly([e,g,h,i],'#edf6ff',blue,1.3);
    out+=`<g transform="${transform(a,b,e,44,44)}" stroke="${blue}"><path d="M1 4H43M22 4V44M19 19v6M25 19v6"/><path d="M4 32h13M4 34h13M4 36h13M4 38h13M26 9h13M26 11h13M26 13h13"/><path d="M26 30h12v7H26Z" stroke="none" fill="${orange}"/></g>`;
    return out;
  }
  function sunPath(model,compact,ratio) {
    const {s,now}=model;
    const [start,end]=Solar.hours(s.day);
    const progress=(s.time-start)/(end-start);
    const east=min(1325,720+720*ratio-62);
    const cx=compact?712:(695+east)/2, span=compact?426:(east-695)/2;
    const pos=t=>[cx+span*t,(compact?62:53)+(compact?54:92)*t*t];
    const [x,y]=pos(1-2*progress);
    let guide='',ticks='';
    for(let i=-65;i<=65;i++){
      const [u,v]=pos(i/50);
      guide+=(i===-65?'M':'L')+xy(u,v);
      if(i%5===0 && abs(i)<=50)ticks+= 'M'+xy(u,v-5)+'v10';
    }
    const scale=compact?1.45:1;
    const anchor=progress<.45?'end':'start';
    const dx=anchor==='end'?-45:45;
    let ring='';
    for(let i=0;i<24;i++) ring+=`<path transform="rotate(${15*i})" d="M0 -25v${i%3?-4:-9}" stroke="${orange}" stroke-width="1.45"/>`;
    return path(guide,orange,1.45,'none','stroke-dasharray="6 6"')+path(ticks,orange,1)+
      `<g transform="translate(${xy(x,y)}) scale(${scale})">${dot(0,0,34,'#fff','none')}${ring}${dot(0,0,21,orange)}
      ${text(dx,6,now.beam.elevation.toFixed(1)+'°',compact?26:19,anchor,'#a83800','class="halo"')}</g>`;
  }
  function field(model,compact=false,ratio=1) {
    return svg('0 0 1440 600','Example solar field with '+model.site.modules+' modules and shadows at '+time(model.s.time),
      array(model,false,'field')+inverter()+sunPath(model,compact,ratio)+(compact?'':compass(79,305,-35,.78)),'field');
  }
  function dimension(x1,y1,x2,y2,label,scale=1) {
    const a=Math.atan2(y2-y1,x2-x1)/rad, l=Math.hypot(x2-x1,y2-y1);
    return `<g transform="translate(${xy(x1,y1)}) rotate(${a})">${path('M0 -10v20M0 0H'+f(l)+'m0 -10v20M-5 5l10 -10M'+f(l-5)+' 5l10 -10',blue,1.5)}${text(l/2,-10,label,19*scale,'middle',blue,'class="halo"')}</g>`;
  }
  function topView(model,small=false) {
    const {site}=model;
    let out='<rect x="84" y="66" width="832" height="468" stroke="#9cbbec" fill="#f0f6ff"/>';
    let guides='';
    for(let x=-15;x<=15;x++)guides+='M'+point(plan(x,-8))+'v-416';
    for(let y=-8;y<=8;y++)guides+='M'+point(plan(-15,y))+'h780';
    out+=path(guides,'#c6dbfa',.85);
    out+=`<clipPath id="parcel"><rect x="110" y="92" width="780" height="416"/></clipPath>`;
    out+='<g clip-path="url(#parcel)">'+poly([[-.9,20],[.9,20],[.9,-20],[-.9,-20]].map(v=>plan(...site.xyz(...v))),'white',line,1,'stroke-dasharray="6 5"')+'</g>';
    out+=array(model,true,'plot')+path('M110 92H890V508H110Z',blue,2,'none','stroke-dasharray="10 6"');
    const scale=small?2:1.2;
    out+=dimension(110,54,890,54,'30 m',scale)+dimension(62,508,62,92,'16 m',scale)+compass(951,146,0,small?1.24:1.06);
    const x=500-46*site.a,y=541+46*site.c;
    out+=path('M500 541L'+xy(x,y),orange,3)+dot(x,y,5,orange)+text(563,574,model.s.bearing+'°',18*scale,'start');
    return svg('0 0 1000 610','Example plot in plan. North is up. The dashed boundary measures 30 by 16 metres.',out);
  }
  function time(t) {
    return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  // A true-scale profile perpendicular to the rows. The section describes
  // continuous tables. The plan and the readings also account for end gaps.
  function section({site,now,s},small=false) {
    const scale=min(120,730/(s.pitch+site.depth));
    const x0=(900-(s.pitch+site.depth)*scale)/2;
    const base=378, p=s.pitch*scale, w=site.depth*scale;
    const y=base-foot*scale, top=y-length*site.st*scale;
    const reach=now.across<0 ? -now.across/now.beam.z : 0;
    const overlap=now.incidence>0 ? max(0,length-s.pitch*now.beam.z/now.incidence) : 0;
    let out=`<defs><pattern id="cut" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M0 11L11 0" stroke="#6f9fe8" stroke-width="1.4"/></pattern></defs>`;
    out+=path('M0 378H900V401H0Z','none',0,'#e7f1ff')+path('M0 378H900V401H0Z','none',0,'url(#cut)')+path('M0 378H900',blue,2);
    let ticks='';
    for(let m=-8;m<=80;m++) ticks+='M'+xy(x0+scale*m/10,378)+'v'+(m%10?-5:-13);
    out+=path(ticks,line,1);
    if(reach>0){
      const x=x0+w, end=min(915,x+(base-top)*reach), amt=(end-x)/reach;
      out+=poly([[x0,y],[x,top],[end,top+amt],[end,base],[x0,base]],'#d7e8ff','none',1,'opacity=".78"');
      const dx=min(x-42,(top-39)*reach);
      const sunX=x-dx,sunY=top-dx/reach;
      const tilt=Math.atan2(1,reach)/rad;
      out+=`<g transform="translate(${xy(sunX,sunY)}) rotate(${tilt})"><path d="M-90 0H${f(Math.hypot(end-sunX,top+amt-sunY))}" stroke="${orange}" stroke-width="2.8"/><path d="M-85 26H${f(Math.hypot(dx,dx/reach))}M-85 -26H${f(Math.hypot(dx,dx/reach))}" stroke="${orange}" stroke-width="1.8" stroke-dasharray="8 6"/>${dot(0,0,31,'white',orange)}${dot(0,0,22,orange)}</g>`;
    } else {
      out+=text(450,55,'Sun behind row axis',small?29:22);
    }
    for(const x of [x0,x0+p]) {
      const run=length*scale;
      const mount=(a)=>[x+a*w,y+a*(top-y)+12];
      const [l,lY]=mount(.19),[r,rY]=mount(.81);
      for (const [post,end] of [[l,lY],[r,rY]]) {
        out+=path('M'+xy(post-5,end)+'h10V376h-10Z',blue,2,'#fff')+path('M'+xy(post+1,end)+'h4V376h-4Z',blue,1,'#a9cafa');
        out+=path('M'+xy(post-17,378)+'v-8h34v8Z',blue,2,'#a9cafa')+path('M'+xy(post-13,369)+'v-4m26 4v-4',blue,4);
      }
      const brace='M'+xy(l,lY+3)+'L'+xy(r,363)+'M'+xy(r,rY)+'L'+xy(l,363);
      out+=path(brace,blue,6)+path(brace,'#e6f2ff',3);
      const steel='M'+xy(l,lY)+'L'+xy(r,rY);
      out+=path(steel,blue,9)+path(steel,'#d7e9ff',5);
      for(const [a,b] of [[l,lY],[r,rY],[l,363],[r,363]])out+=dot(a,b,4,'white',blue,2.3);
      out+=`<g transform="translate(${xy(x,y)}) rotate(-${s.tilt})"><rect width="${f(run)}" height="13" fill="#c0d9fc" stroke="${blue}" stroke-width="2"/><path d="M0 1H${f(run)}" stroke="#1556d7" stroke-width="7"/>`;
      for(let i=0;i<12;i++)out+=path('M'+xy(i*run/12,0)+'v5','#daeaff',1.6);
      if(x>x0 && overlap>0)out+=path('M0 0H'+f(overlap*scale),'#091d50',9)+dot(overlap*scale,0,6,orange,'white',2);
      out+='</g>';
    }
    out+=path('M'+xy(x0,y+12)+'V449M'+xy(x0+p,y+12)+'V449',line,1.3,'none','stroke-dasharray="6 5"');
    out+=dimension(x0,457,x0+p,457,s.pitch.toFixed(1)+' m',small?1.85:1.36);
    return svg('0 0 900 488','Example section perpendicular to two full rows. Row pitch '+s.pitch.toFixed(1)+' metres.',out);
  }
  function chart(model,id,reference,small=false) {
    const {s,curve,now}=model;
    const mini=id==='preview',dark=id==='compare',cap=id==='clipping';
    const W=mini?310:small?510:870, H=mini?100:small?313:366;
    const left=mini?4:small?49:60,right=W-(mini?4:28),base=H-(mini?6:46);
    const height=base-(mini?8:38);
    const tick=small?20:17;
    const maxKw=max(...curve.points.map(p=>p.available),reference?.curve.peak||0,cap?s.limit:0);
    const ceiling=max(10,Math.ceil(maxKw/10)*10);
    const x=t=>left+(t-240)/960*(right-left), y=kw=>base-height*kw/ceiling;
    const ink=dark?'#ffffff':blue, muted=dark?'#bcd8ff':'#516787', grid=dark?'#5683cd':'#d5e2f5';
    const trace=(data,attr)=>'M'+data.points.map(p=>xy(x(p.t),y(p[attr]))).join('L');
    const outline=trace(curve,'power'),fill=outline+'Z';
    let out=`<defs><linearGradient id="${id}area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${dark?'#b8dbff':'#3775ef'}" stop-opacity=".42"/><stop offset="1" stop-color="${dark?'#80b6ff':'#689eff'}" stop-opacity=".06"/></linearGradient>
    <pattern id="${id}bars" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="${orange}" stroke-width="2.5"/></pattern></defs>`;
    for(let t=240;t<=1200;t+=60) {
      out+=path('M'+xy(x(t),base)+'v-'+f(height),grid,t%120?.6:1);
      if(!mini && t%(small?240:120)===0)out+=text(x(t),base+30,time(t).slice(0,2),tick,'middle',muted);
    }
    for(let i=0;i<=4;i++) {
      const value=i*ceiling/4;
      out+=path('M'+xy(left,y(value))+'H'+right,grid,i===0?1.6:1);
      if(!mini)out+=text(left-10,y(value)+6,value,tick,'end',muted);
    }
    if(!mini)out+=text(left-10,21,'kW',tick,'end',muted);
    if(cap) {
      out+=path(trace(curve,'available')+'Z','none',0,'url(#clippingbars)')+path(trace(curve,'available'),orange,2);
      out+=path('M'+xy(left,y(s.limit))+'H'+right,orange,2,'none','stroke-dasharray="5 5"');
      out+=path(fill,'none',0,'white');
    }
    out+=path(fill,'none',0,'url(#'+id+'area)');
    if(reference)out+=path(trace(reference.curve,'power'),dark?'#ff9a57':orange,3,'none','stroke-dasharray="8 6"');
    out+=path(outline,ink,mini?2.8:3.5);
    const marker=x(s.time),power=y(now.power);
    out+=path('M'+xy(marker,base)+'V'+(mini?6:25),dark?'#ffb98a':orange,2)+dot(marker,power,mini?5:7,orange,'white',2.5);
    return svg('0 0 '+W+' '+H,'Illustrative power by solar time. '+now.power.toFixed(1)+' kilowatts at '+time(s.time)+'.',out);
  }
  function layers(model) {
    let out='',ticks='';
    // Three aligned planes share the field drawing's axes.
    const corners=[[-16,-9],[16,-9],[16,9],[-16,9]].map(p=>ground(...p));
    const lower=corners.map(([x,y])=>[x,y+36]);
    for(const pt of corners)out+=path('M'+point(pt)+'v-832',line,1.7,'none','stroke-dasharray="8 8"');
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      out+=poly([corners[i],corners[j],lower[j],lower[i]],'#c6dbff',blue,2.5);
    }
    out+=poly(corners,'#eff5ff',blue,2.5);
    for(let j=-8;j<=8;j+=2)ticks+='M'+point(ground(-15,j))+'L'+point(ground(15,j));
    for(let j=-15;j<=15;j+=2)ticks+='M'+point(ground(j,-8))+'L'+point(ground(j,8));
    out+=path(ticks,'#b9d1f9',1.3);
    for(const row of model.site.rows)for(const bank of row.banks) {
      const edges=[[bank.u,0],[bank.end,0],[bank.end,model.site.depth],[bank.u,model.site.depth]];
      out+=poly(edges.map(([u,v])=>ground(...model.site.xyz(u,bank.v+v))),'#b9d2ff',blue,1.7,'stroke-dasharray="9 6"');
    }
    out+='<g transform="translate(0 -396)">'+array(model,false,'layers')+'</g>';
    out+=`<g transform="translate(0 -790)">${poly(corners,'#f9fbff',blue,2.6,'fill-opacity=".89"')}${path(ticks,'#b7cef0',1.6)}</g>`;
    const curve=model.curve;
    const pts=curve.points.map(p=>ground((p.t-720)/32,0,p.power*9/curve.peak));
    const data='M'+pts.map(point).join('L');
    out+='<g transform="translate(0 -790)">'+path(data+'Z','none',0,'#98c0ff','fill-opacity=".6"')+path(data,blue,6);
    const marker=ground((model.s.time-720)/32,0,model.now.power*9/curve.peak);
    out+=path('M'+point(marker)+'v'+f(model.now.power*9/curve.peak*23.32),orange,4)+dot(...marker,13,orange,'white',5)+'</g>';
    out+=path('M118 -662Q-85 -128 434 12',orange,3,'none','stroke-dasharray="12 8"')+dot(103,-519,49,orange)+dot(103,-519,64,'none',orange,3);
    return svg('0 75 665 714','Example design. From bottom to top, the buildable area, tilted rows and the daily power trace.','<g transform="translate(13 478) scale(.484)">'+out+'</g>');
  }
  function detail() {
    let out=moduleDefs('detail');
    const q=(x,y,z)=>[302+120*x-69*y,542-31*x-71*y-115*z];
    const tilt=35*rad;
    const at=(x,l,h=0)=>q(x,l*cos(tilt),foot+l*sin(tilt)+h);
    const shape=(x1,x2,l1,l2,h)=>[[x1,l1],[x2,l1],[x2,l2],[x1,l2]].map(([x,l])=>at(x,l,h));
    const base=[[-1.68,-.42],[1.68,-.42],[1.68,2.18],[-1.68,2.18]].map(a=>q(...a,0));
    out+=poly(base,'#eef5ff',line,1.4,'stroke-dasharray="8 5"');
    for(let i=-3;i<=3;i++)out+=path('M'+point(q(i/2,-.42,0))+'L'+point(q(i/2,2.18,0)),'#b9cff1');
    for(const x of [-1.15,1.15])for(const t of [0,length])out+=path('M'+point(at(x,t,.64))+'L'+point(q(x,t*cos(tilt),0)),line,1.3,'none','stroke-dasharray="5 4"');
    for(const x of [.83,-.83]) {
      const feet=[.3,1.9].map(l=>q(x,l*cos(tilt),0));
      const posts=[.3,1.9].map(l=>at(x,l,-.12));
      const rail='M'+point(at(x,0,-.11))+'L'+point(at(x,length,-.11));
      const strut='M'+point(feet[0])+'L'+point(posts[1])+'M'+point(feet[1])+'L'+point(posts[0]);
      out+=path(strut,blue,6)+path(strut,'#e0edff',3);
      for(let j=1;j>=0;j--) {
        const [a,b]=feet[j];
        out+=path('M'+xy(a-18,b)+'l28 -7 9 8-28 7Z',blue,1.5,'#99bff9');
        const post='M'+point(feet[j])+'L'+point(posts[j]);
        out+=path(post,blue,12)+path(post,'#fff',9)+path(post,'#91b6ed',4)+dot(...feet[j],3,blue);
      }
      out+=path(rail,blue,14)+path(rail,'#a7c9ff',11)+path(rail,'white',5);
      for(const pt of posts)out+=dot(...pt,5,'white',blue,2);
    }
    for(const l of [.44,1.72]) {
      const rail='M'+point(at(-1.22,l))+'L'+point(at(1.22,l));
      out+=path(rail,blue,14)+path(rail,'#b7d1fc',10)+path(rail,'white',3);
    }
    const [p,r,t,u]=shape(-width,width,0,length,.55);
    const lower=([x,y])=>[x,y+12];
    out+=poly([p,r,lower(r),lower(p)],'#cfe3ff',blue,2)+poly([p,u,lower(u),lower(p)],'#8db9fb',blue,2);
    out+=`<g transform="${transform(p,r,u,230,220)}"><rect width="230" height="220" fill="url(#detailpv)"/><rect width="230" height="220" fill="url(#detailglint)"/></g>`;
    out+=poly([p,r,t,u],'none',blue,2);
    const end=at(.48,1.17,.55);
    out+=path('M498 65L'+point(end),orange,2.5,'none','stroke-dasharray="7 5"')+dot(...end,5,orange,'white',1.5)+dot(498,65,26,orange)+dot(498,65,35,'none',orange,1.4);
    return svg('-61 0 632 652','Exploded example of two solar modules above the mounting rails and braced supports.',out);
  }
  return {time,field,topView,section,chart,layers,detail};
})();
