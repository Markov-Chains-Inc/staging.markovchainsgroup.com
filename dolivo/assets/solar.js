// The example uses metres, local solar minutes and bearings clockwise from north.
'use strict';
const Solar = (() => {
  const {cos, sin, acos, asin, PI, hypot, max, min, floor} = Math;
  const rad = PI / 180;
  const defaults = {pitch:4.5, tilt:35, bearing:180, day:-1, time:540, limit:60};
  const ranges = {pitch:[2.4,6,.1], tilt:[5,55,1], bearing:[135,225,1], day:[-1,1,1], time:[240,1200,1], limit:[10,80,1]};
  const keys = Object.keys(ranges);
  const width = 1.15, length = 2.2, foot = .75, aisle = 1.8;
  const latitude = 35 * rad;
  function hours(day) {
    const span = 4 * acos(-Math.tan(latitude)*Math.tan(day*23.44*rad))/rad;
    const minutes = (Math.ceil(span / 5)-1)*5;
    return [720-minutes,720+minutes];
  }
  function normalize(values) {
    const s = {};
    for(const key of keys) {
      const [lo,hi,step] = ranges[key];
      const value = Number.isFinite(values[key]) ? values[key] : defaults[key];
      s[key] = +max(lo,min(hi,Math.round(value/step)*step)).toFixed(1);
    }
    const [start,end] = hours(s.day);
    s.time = min(end,max(start,s.time));
    return s;
  }
  // Clip a strip at both the low and high edges of the modules. A whole
  // module fits iff its four corners are inside the 30 × 16 m rectangle.
  function layout(s) {
    const angle = (s.bearing-180)*rad;
    const c = cos(angle), a = sin(angle), ct = cos(s.tilt*rad), st = sin(s.tilt*rad);
    const depth = length*ct;
    const extent = 15*Math.abs(a) + 8*c;
    const count = 1 + floor((2*extent-depth+1e-8)/s.pitch);
    const rows = [];
    let modules = 0;
    for(let i=0;i<count;i++) {
      const v = (i-(count-1)/2)*s.pitch - depth/2;
      let low=-Infinity, high=Infinity;
      for(const edge of [v,v+depth]) {
        low = max(low,(-15-edge*a)/c);
        high = min(high,(15-edge*a)/c);
        if(Math.abs(a)>1e-8) {
          const end1 = (edge*c-8)/a, end2 = (edge*c+8)/a;
          low = max(low,min(end1,end2));
          high = min(high,max(end1,end2));
        }
      }
      const banks = [];
      for(const sign of [-1,1]) {
        const inner = max(aisle/2,sign===1?low:-high);
        const outer = sign===1?high:-low;
        const n = floor((outer-inner+1e-8)/width);
        if(n>0) {
          const u = sign===1?inner:-inner-n*width;
          banks.push({u,v,n,end:u+n*width});
          modules+=n;
        }
      }
      if(banks.length) rows.push({v,banks});
    }
    const xyz = (u,v,z=0) => [c*u+a*v,-a*u+c*v,z];
    const panel = (bank,u,l) => xyz(u,bank.v+l*ct,foot+l*st);
    return {rows,modules,depth,ct,st,c,a,xyz,panel};
  }
  function sun(s,time) {
    const h = (time-720)*rad/4, d = s.day*23.44*rad;
    const x = -cos(d)*sin(h);
    const y = cos(latitude)*sin(d)-sin(latitude)*cos(d)*cos(h);
    const z = sin(latitude)*sin(d)+cos(latitude)*cos(d)*cos(h);
    return {x,y,z,elevation:asin(z)/rad};
  }
  function sample(s,site,time=s.time,draw=false) {
    const beam = sun(s,time);
    const {x,y,z} = beam;
    const along = site.c*x-site.a*y, across = site.a*x+site.c*y;
    const incidence = z*site.ct - across*site.st;
    const patches = [];
    let area=0;
    if(incidence>0 && z>0) {
      // Project each upstream bank along -sun onto the receiving plane.
      // Its footprint starts at the low edge. Merge overlapping rectangles
      // from different rows before measuring the union of the shadows.
      site.rows.forEach((row,i) => {
        for(const bank of row.banks) {
          const blocks = [];
          for(let j=i-1;j>=0;j--) {
            const front = site.rows[j], distance = row.v-front.v;
            const top = length - distance*z/incidence;
            if(top<=0) break;
            const shift = -distance*site.st*along/incidence;
            for(const other of front.banks) {
              const left = max(bank.u,other.u+shift), right = min(bank.end,other.end+shift);
              if(right>left) blocks.push({left,right,top});
            }
          }
          if(!blocks.length) continue;
          const edges = blocks.flatMap(b=>[b.left,b.right]).sort((a,b)=>a-b);
          for(let k=1;k<edges.length;k++) {
            const u = edges[k-1], end = edges[k];
            if(end<=u) continue;
            let top = 0;
            for(const b of blocks) if(b.left<=u && b.right>=end) top = max(top,b.top);
            if(!top) continue;
            area += (end-u)*top;
            if(draw) patches.push({bank,u,end,top});
          }
        }
      });
    }
    const shade = area/(site.modules*width*length);
    // An illustrative clear-day profile. Independent direct and sky terms.
    const rated = site.modules*.45;
    const direct = z>0 ? .9*Math.exp(-.14*(1/z-1))*max(0,incidence) : 0;
    const sky = .12*max(0,z)*(1+site.ct)/2;
    const before = rated*(direct+sky)*.96;
    const available = rated*(direct*(1-shade)+sky)*.96;
    return {beam,patches,shade,incidence,across,before,available,power:min(available,s.limit)};
  }
  function dayCurve(s,site=layout(s)) {
    let energy=0,clip=0,lost=0,peak=0;
    const points = [];
    for(let t=240;t<=1200;t+=5) {
      const {power,available,before} = sample(s,site,t);
      points.push({t,power,available,before});
      // At 04:00 and 20:00 the sun is below the horizon for all three days.
      energy += power/12;
      clip += (available-power)/12;
      lost += (before-available)/12;
      peak = max(peak,power);
    }
    return {points,energy,clip,lost,peak};
  }
  function model(s) {
    const site = layout(s);
    return {s,site,now:sample(s,site,s.time,true),curve:dayCurve(s,site)};
  }
  return {defaults,ranges,keys,normalize,layout,sample,hours,dayCurve,model,rad,width,length,foot,aisle};
})();
