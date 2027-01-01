// Two projections from the same dimensions. All coordinates below are drawing units.
const Drawing = (() => {
  const ink = '#310f2c', lime = '#d0f64a', light = '#ecff98', paper = '#fff5ec', pink = '#f8dce6', rose = '#e7b9d2';
  const rad = Math.PI / 180;
  const f = n => +n.toFixed(2);
  const repeat = (n, render) => Array.from({length:n}, (_,i) => render(i)).join('');
  const path = (d, w=1, fill='none', more='') => '<path d="'+d+'" stroke-width="'+w+'" fill="'+fill+'" '+more+'/>';
  const oval = (x,y,rx,ry,w=1,fill='none',more='') =>
    '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" stroke-width="'+w+'" fill="'+fill+'" '+more+'/>';
  const group = (transform, parts, more='') => '<g transform="'+transform+'" '+more+'>'+parts+'</g>';
  const text = (x,y,value,sz=18,anchor='middle') =>
    '<text x="'+x+'" y="'+y+'" font-size="'+sz+'" text-anchor="'+anchor+'" stroke="none" fill="currentColor">'+value+'</text>';
  const flower = radius => group('scale('+radius/35+')', oval(0,0,14,14,0,'currentColor')+
    repeat(8,i=>path('M-5 0Q-4 -16 -8.6 -34Q0 -37 8.6 -34Q4 -16 5 0Z',0,'currentColor','transform="rotate('+i*45+')"')));
  const hatch = (name,pitch,w,rotation,color=ink) =>
    '<pattern id="'+name+'" patternUnits="userSpaceOnUse" width="'+pitch+'" height="8" patternTransform="rotate('+rotation+')"><path d="M1 -1V9" stroke="'+color+'" stroke-width="'+w+'"/></pattern>';
  const cross = (x,y) => path('M'+(x-9)+' '+y+'h18M'+x+' '+(y-9)+'v18',1.1);
  const svg = (box,parts) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" fill="none">'+parts+'</svg>';
  const point = (r,a) => [f(r*Math.sin(a*rad)),f(-r*Math.cos(a*rad))];
  const arc = (r,start,end) => 'M'+point(r,start)+'A'+r+' '+r+' 0 '+(end-start>180?1:0)+' 1 '+point(r,end);
  const dim = (x1,x2,y,label) => group('translate(0 '+y+')',path('M'+x1+' 0H'+x2,1.2)
    +path('M'+x1+' 0l16 -3v6zM'+x2+' 0l-16 -3v6z',1,'currentColor')+text((x1+x2)/2,-9,label,21));
  const shade='url(#etched)',fine='url(#tone)',solid='url(#depth)';
  function object(d,h,angle) {
    const r = 8*d, q=.405, v=f(q*r), H=14*h, a=-H/2+7, b=a+H, top=a-v, bottom=b+v;
    const edge=(y,rr=r)=>'M-'+rr+' '+y+'a'+rr+' '+f(rr*q)+' 0 0 0 '+2*rr+' 0';
    const side=(y,z,rr=r)=>edge(y,rr)+'V'+z+'a'+rr+' '+f(rr*q)+' 0 0 1 -'+2*rr+' 0Z';
    const ellipse=(y,rx,w=1,fill='none',extra='')=>oval(0,y,rx,f(rx*q),w,fill,extra);
    const extrude=(y,z,rr,fill,texture)=>path(side(y,z,rr),2,fill)+path(side(y,z,rr),1,texture)+ellipse(y,rr,2,paper);
    const defs = '<defs>'+hatch('etched',5.8,1.3,42)+hatch('tone',3.8,.8,-42)+hatch('depth',3.3,1.7,36)
      +hatch('pencil',4.2,1.6,-61)+hatch('white',5,2.8,28,paper)
      +'<clipPath id="face"><ellipse cy="'+a+'" rx="'+r+'" ry="'+v+'"/></clipPath>'
      +'<clipPath id="ribs">'+path(side(a+9,b-9))+'</clipPath>'
      +'<clipPath id="port">'+path('M0 '+a+'L'+f(r*.79)+' '+f(a+v*.613)+'v'+H+'A'+r+' '+v+' 0 0 1 0 '+(b+v)+'Z')+'</clipPath></defs>';
    // Fixed pencil strokes retain their character as the envelope changes.
    const ghost = (y,rx,ry,i) => {
      const t = (i*37)%26;
      return group('rotate('+((i-2.2)*.46)+' 0 '+y+')',oval(i-2,y+i-3,rx+t*.45,ry+t*.13,.7+i%3*.45,'none','stroke-dasharray="'+(110+i*48)+' '+t+' '+t*3+' '+t*4+'"'),'opacity=".67"');
    };
    const registers = cross(-398,-213)+cross(398,-213)+cross(398,212)+cross(-398,212);
    const shadow = oval(12,b+25,r+28,v+5,0,'url(#pencil)')+oval(4,b+19,r-2,v,1.5,ink)
      +repeat(22,i=>{
        const y=bottom-63+i*5,x=Math.sqrt(Math.abs(1-((y-b-15)/(v+45))**2))*r;
        return path('M'+f(-x-44*Math.sin(i*3))+' '+y+'l'+f(1.4*x)+' -'+(6+i%9),1+i%4*.5);
      });
    const skLines = group('',repeat(4,i=>ghost(a,r,v,i)+ghost(b,r,v,i))+
      path('M-'+(r+90)+' '+(a+24)+'L'+(r+52)+' '+(a-25)+'M-'+(r+77)+' '+(b+5)+'l'+(2*r+143)+' -11M-'+(r+37)+' '+(top+22)+'l'+(2*r+90)+' -34M-'+(r+31)+' '+(bottom+8)+'l'+(2*r+100)+' -18',1)
      +repeat(2,i=>group('scale('+(i?-1:1)+' 1)',path('M'+(r+11)+' '+(a-62)+'l-14 '+(H+147)+'m15 -45l-20 -'+(H+114)+'m-30 24l109 -48m-86 23l53 -17',1.1))))
      +path('M0 -267V251',1,'none','stroke-dasharray="24 4 3 4"');
    // Each flute is projected around the cylinder. Narrow flutes at the
    // silhouette and off-register highlights give the marker drawing depth.
    const ribs = sketch => group('',repeat(48,i=>{
      const at = t => f(-r*Math.cos(Math.PI*(i+t)/48));
      const x=at(0),w=at(1)-x,y=f(v*Math.sin(Math.PI*(i+.5)/48)+a);
      const dx=f(Math.sin(i*7)*1.4),dy=sketch?i%6:1;
      return group('translate('+x+' '+y+')',
        path('M0 0L'+(sketch?dx:0)+' '+H,sketch?2:1.2)
        +path('M1 '+dy+'l'+f(w*.38)+' 2v'+(H-4)+'l-'+f(w*.38)+' 2Z',0,sketch?ink:rose,'opacity="'+f(sketch?.28+.58*Math.abs(x/r):.5)+'"')
        +path('M'+f(.59*w)+' 4l'+(sketch?-dx:0)+' '+(H-6),sketch?w*.16:.85,'none',sketch?'stroke="'+light+'"':'')
        +(sketch?path('M'+f(.18*w)+' '+(i%8)+'l'+dx+' '+(H-15-i%7),1):''));
    }),'clip-path="url(#ribs)"');
    const needle = (sketch) => group('translate(0 '+a+') scale(1 '+q+') rotate('+angle+')',
      path('M-9 -'+(r-15)+'h18l4 '+(r*.37)+'q-13 6 -26 0z',2.5,sketch?ink:shade)
      +oval(0,0,59,59,2)+oval(0,0,54,54,1.3)
      +flower(41));
    const sketchFace = ellipse(a,r,4,lime)
      +group('',repeat(14,i=>path('M-'+(r+70-i*6)+' '+(a+v-12*i)+'l'+(r*2)+' -110',8+i%6,'none','stroke="'+(i%4?light:paper)+'" opacity="'+(i%4?.32:.45)+'"'))
      +path('M-'+(r+10)+' '+(a+70)+'l'+r*1.3+' -198m-'+r*1.2+' 231l'+r*1.4+' -245',6,'none','stroke="'+paper+'"')
      +path('M-'+r+' '+a+'q30 '+v+' '+r+' '+v+'q-'+(r*.8)+' -20 -'+r+' -'+v,1,paper),'clip-path="url(#face)"')
      +ellipse(a,r-13,2, 'none','stroke="'+paper+'"')+ellipse(a,r-21,1.4)
      +group('rotate(-1.1 0 '+a+')',ellipse(a+1,r-19,.9,'none','stroke-dasharray="180 42 300 6"'))
      +needle(true)+ghost(a,r-5,v-4,1);
    const turn = group('translate(-360 '+Math.min(-226,top-26)+') rotate(-8)',path('M3 19L28 15M21 1C-2 43 8 48 28 23M35 17C15 51 36 37 48 15L43 33Q44 34 51 30M61 14L54 32Q67 8 75 14M85 13L77 31C99 0 105 5 94 26Q92 33 107 22',2.9)
      +path('M19 48Q65 37 123 36M57 46L88 44',1.8));
    const sketch = registers+skLines+turn+shadow+path(side(a,b),4,lime)
      +path(side(a,b),.5,'url(#pencil)','opacity=".55"')+ribs(true)
      +path(edge(a+8),3)+path(edge(b-7),2.5)+path(edge(b-3),2)
      +sketchFace
      +path('M-'+(r+8)+' '+(a-15)+'q-4 -'+(v*.6)+' '+(r*.56)+' -'+v+'m-24 -4l32 2 -21 20',2.6)
      +path('M-'+(r+15)+' '+(a+6)+'q-6 -'+(v*.75)+' '+(r*.44)+' -'+v,1.3)
      +path('M-'+(r+48)+' '+(b-26)+'l76 -31m-63 35l45 -21m-34 24l68 -34m-47 30l24 -13',1.6);
    const dimensionY = Math.max(-265,top-41);
    const guides=group('',registers+path('M-445 '+a+'H445M-445 '+b+'H445M-445 '+top+'H445M-445 '+bottom+'H445',.7)
      +path('M0 -270V255M-49 -253V281M49 -253V281M-'+r+' '+(dimensionY-9)+'V'+(b+58)+'M'+r+' '+(dimensionY-9)+'V'+(b+58),1.1)
      +ellipse(a,r+22,.9)+ellipse(b,r+24,.9)+ellipse(b,r+44,.8,'none','stroke-dasharray="11 4 2 4"')
      +path('M-'+(r+60)+' '+(a+v+24)+'L'+(r+60)+' '+(a-v-24)+'M-'+(r+60)+' '+(a-v-24)+'L'+(r+60)+' '+(a+v+24),.8)
      +group('translate(0 '+a+') scale(1 '+q+')',repeat(81,i=>path('M'+point(r+22,i*3-120)+'L'+point(r+(i%5?32:51),i*3-120),i%5?1.3:2.8))),'opacity=".76"');
    const body=path(side(a,b),2.6,paper)+ribs(false)+path(edge(b-8),1.4)+path(edge(a+9),1.5)
      +ellipse(a,r,2.5,paper)+ellipse(a,r-10,1.1)+ellipse(a,r-21,1.1)+ellipse(a,r-24,.8)+needle(false);
    // Expose the front quadrant of the shell. The bearing and shaft keep
    // their diameter when the outside grip is resized.
    const end=f(.79*r), dy=f(.613*v), wall=23;
    const under=extrude(b+34,b+58,99,rose,solid)+extrude(b+25,b+38,113,paper,fine)
      +extrude(b-10,b+25,74,paper,shade)+ellipse(b+26,86,1.3);
    const cut=group('',path('M-4 '+a+'h'+r+'v'+(H+v)+'H-4Z',0,pink)
      +path('M0 '+(a+13)+'l'+end+' '+dy+'v'+(H-13)+'l-'+end+' -'+dy+'Z',1.7,paper)
      +path('M0 '+(a+13)+'l'+end+' '+dy+'v'+(H-13)+'l-'+end+' -'+dy+'Z',1.7,fine)
      +ellipse(b+4,r,1,paper)+ellipse(b+4,r-26,1)+ellipse(b+4,r-37,1)
      +extrude(b-26,b+2,135,paper,shade)+ellipse(b-26,121,1.3)+ellipse(b-26,107,1.5)
      +repeat(10,i=>oval(f(Math.cos(i*.628)*114),f(b-26+46*Math.sin(i*.628)),5,2.6,1,ink))
      +extrude(b-38,b-23,89,rose,solid)+extrude(b-45,b-35,83,paper,fine)
      +extrude(a+13,b-39,48,paper,fine)
      +repeat(9,i=>path('M'+(i*4+6)+' '+(a+5)+'v'+(H-32-i*1.6),.8))
      +extrude(a+18,a+H*.37,76,paper,solid)
      +path('M0 '+a+'l'+end+' '+dy+'v'+H+'l-'+wall+' -7v-'+(H-26)+'L79 '+(a+44)+'v'+f(H*.37-16)+'l-31 -9V'+(a+34)+'L0 '+(a+21)+'Z',2, paper)
      +path('M0 '+a+'l'+end+' '+dy+'v'+H+'l-'+wall+' -7v-'+(H-26)+'L79 '+(a+44)+'v'+f(H*.37-16)+'l-31 -9V'+(a+34)+'L0 '+(a+21)+'Z',1.8,shade)
      +path('M0 '+(a+6)+'l'+end+' '+dy,1)
      +path('M0 '+(a+v)+'h'+r+'v'+H+'h-'+r+'Z',0,'url(#tone)','opacity=".19"'),'clip-path="url(#port)"');
    const ghostLines = group('',ellipse(a,r,1.1)+ellipse(a+9,r,1)+ellipse(b,r,1.4)+ellipse(b-8,r,1)+ellipse(a,r-21,.9)
      +path('M0 '+(a-33)+'V'+(b+v+29)+'M0 '+a+'L'+end+' '+(a+dy)+'V'+(b+dy)+'L0 '+b,1.3),'stroke-dasharray="9 5 2 5"');
    const measure=dim(-r,r,dimensionY,'')+text(r*.52,dimensionY-10,'Ø '+d,22)
      +path('M'+(r-8)+' '+a+'H'+(r+70)+'M'+(r-8)+' '+b+'H'+(r+70),1.4)
      +group('translate('+(r+54)+' 0) rotate(-90)',dim(-b,-a,0,h+''))
      +path('M48 '+(b-45)+'L'+(r-53)+' '+(bottom+21)+'H'+(r+51),1.3)
      +oval(48,b-45,4,4,1,ink)+text(r+49,bottom+12,'Ø 6',21,'end');
    const engineering=guides+under+body+cut+ghostLines+measure;
    const zoom=Math.min(1,234/bottom);
    return svg('-450 -300 900 600',defs+'<g class="pencil">'+group('scale('+zoom+')',sketch)+'</g><g class="section">'+group('scale('+zoom+')',engineering)+'</g>');
  }
  function scale(d,sweep,count,index) {
    const gap=sweep/(count-1), r=d*4.65, first=-sweep/2, angle=first+index*gap;
    const start=index===count-1?angle-gap:angle, end=start+gap;
    const station = i => group('rotate('+(first+i*gap)+')',
      path('M0 -219V-240',i===index?5:2.5)+path('M0 -213V-'+(r+3),.9,'none','stroke-dasharray="4 5"')
      +oval(0,-245,1.6,1.6,1,'currentColor'));
    const guide = path('M-267 0H267M0 -268V268',.8,'none','stroke-dasharray="13 5 2 5"')
      + oval(0,0,256,256,.8)+oval(0,0,216,216,.8)
      + repeat(120,i=>path('M0 -251V-'+(i%5?255:262),1,'none','transform="rotate('+i*3+')"'))
      +path(arc(217,first,-first),1.75)+repeat(count,station)
      +cross(-226,218)+cross(226,218)+cross(-226,-218)+cross(226,-218);
    const body=oval(0,0,r,r,2,'var(--stock)')+oval(0,0,r-12,r-12,1)
      +repeat(80,i=>path('M0 -'+r+'v12',1.6,'none','transform="rotate('+i*4.5+')"'))
      +oval(0,0,r-19,r-19,1)+oval(0,0,r-22,r-22,.8)+oval(0,0,r-42,r-42,.7,'none','stroke-dasharray="3 4"')
      +path(arc(r-28,start,end)+'L0 0Z',1,'var(--mark)','opacity=".21"')
      +path(arc(r-5,start,end),11,'none','stroke="var(--mark)"')
      +path('M0 0L'+point(r,start)+'M0 0L'+point(r,end),1.3,'none','stroke="var(--mark)"');
    const hand=group('rotate('+angle+')',path('M-8 0L-4 -'+(r-12)+'L0 -'+(r+6)+'L4 -'+(r-12)+'L8 0Z',1,'var(--mark)','stroke="var(--mark)"')
      +path('M0 -'+(r+8)+'V-249',3.7,'none','stroke="var(--mark)"')
      +oval(0,-244,7,7,2,'var(--mark)','stroke="var(--mark)"'))
      +oval(0,0,38,38,1.5,'var(--stock)')+oval(0,0,33,33,.8)+flower(24);
    return svg('-280 -280 560 560',guide+body+hand);
  }

  // The same knob seen in elevation between two raised edges on a panel.
  function fit(d,h) {
    const r=d*6, y=-(h+1)*12, side=240;
    const rib = path('M240 0V-103l5 -5h33l5 5V0Z',2,pink)+path('M240 0V-103l5 -5h33l5 5V0Z',1,'url(#rib)')
      +path('M240 -115V-242M240 -108V25',1.2)
      +path('M283 -80H366M283 -27H366',.8);
    const stem=path('M-36 -80H36V54H-36Z',2,paper)+path('M-36 -80H36V54H-36Z',1,'url(#rib)');
    const width = r-side;
    const half= path('M0 '+y+'H'+(r-12)+'l12 12V-17l-6 5H0',2,lime)
      +path('M0 '+(y+14)+'H'+r+'M0 -20H'+r,1.4)
      +repeat(Math.round(d*.7),i=>path('M'+f(i*6/.7)+' '+(y+16)+'V-21',2.5));
    const clearance = f(-width/12)+' mm';
    return svg('-390 -300 780 428','<defs>'+hatch('rib',5,1.2,-45)+'</defs>'
      +path('M-390 0H390V31H-390Z',1.6,'url(#rib)')+rib+group('scale(-1 1)',rib)+stem
      +group('scale(-1 1)',half)+half+path('M0 -264V97',1,'none','stroke-dasharray="16 5 3 5"')
      +path('M-'+r+' '+(y-51)+'v54M'+r+' '+(y-51)+'v54',1)+dim(-r,r,y-38,'Ø '+d+' mm')
      +dim(-side,side,82,'40 mm')+path('M-240 25V98M240 25V98',1)
      +path('M'+Math.min(r,side)+' -106h'+Math.abs(width)+'v93h-'+Math.abs(width)+'Z',2,width>0?ink:rose)
      +path('M'+(side+width/2)+' -54L300 -149H383',1.5)+oval(side+width/2,-54,4,4,1,ink)
      +text(340,-161,clearance,20)+cross(-344,-227)+cross(344,90)+cross(-344,90));
  }
  return {object,scale,fit};
})();
