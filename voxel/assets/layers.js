/* A small orthographic renderer for stacked extrusion paths.
   Coordinates are in model space. Positive y points toward the viewer. */
(() => {
  const TAU = Math.PI * 2;
  const elevation = 0.535;
  const rise = Math.sqrt(1 - elevation * elevation);

  const limit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));


  function ring(samples, radius, cx = 0, cy = 0, inside = false, phase = 0) {
    const contour = [];
    for (let i = 0; i < samples; i++) {
      const u = i / samples;
      const angle = u * TAU + phase;
      const r = typeof radius === 'function' ? radius(u) : radius;
      contour.push({x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), r});
    }
    contour.inside = inside;
    return contour;
  }
  function holes(n, offset, r, phase) {
    return Array.from({length:n}, (_,i) => {
      const a=i*TAU/n+phase;
      return ring(80,r,offset*Math.cos(a),offset*Math.sin(a),true);
    });
  }
  // A tooth has a flat land and a rounded transition at both ends of the flank.
  function tooth(t) {
    const f = limit((Math.abs(t - Math.round(t)) - 0.117) / .265);
    const ease = .22;
    return 1 - (f < ease ? f*f/(2*ease) : f > 1-ease ?
      1-ease - (1-f)**2/(2*ease) : f - ease/2) / (1-ease);
  }
  const shapes = [
    {
      name:"Helical gear", id:"gear", height:1.2, mm:36, lip:6, label:["Hub up","Hub down"],
      path(t) {
        if(t>5/6)return [ring(256,.402), ring(192,.295,0,0,true)];
        const phase = .08 + .68*t;
        return [
          ring(14*56, u => .802 + .198 * tooth(u*14), 0, 0, false, phase),
          ring(192, .295, 0, 0, true),
          ...holes(6,.554,.112,.17)
        ];
      }
    },
    {
      name:"Fluted vessel", id:"vessel", height:1.4, mm:42, lip:40.2, label:["Base down","Rim down"],
      path(t) {
        const phase = -1.32*t;
        const r = .64 + .21*Math.sin(t*Math.PI*1.42) - .06*t + .19*t**6;
        const wave = u => r + .055*Math.cos(u*TAU*16);
        const shell = ring(576,wave,0,0,false,phase);
        return t <= 1.8/42 ? [shell] : [shell,ring(576, u=>wave(u)-.073,0,0,true,phase)];
      }
    },
    {
      name:"Pipe flange", id:"flange", height:1, mm:30, lip:22.2, label:["Base down","Base up"],
      path(t) {
        const r = .52 + .15*(1-limit((t-.26)/.34))**2;
        const rim = t<=.26 ? [ring(256,.99), ...holes(8,.806,.083,.17)] : [ring(256,r)];
        return [...rim, ring(180, .403,0,0,true)];
      }
    }
  ];

  class LayerView {
    constructor(canvas, width) {
      this.canvas=canvas;
      this.ctx=canvas.getContext('2d');
      this.w=canvas.width=canvas.height=width;
      this.scale=width/2.28;
      this.cx=width*.5;
      this.cy=width*.718;
      this.pixels=this.ctx.createImageData(width,width);
      this.data=new Uint32Array(this.pixels.data.buffer);
      this.history=new Uint32Array(Math.max(width*110,120000));
      this.texture=document.createElement('canvas');
      this.texture.width=this.texture.height=width;
      this.seed=42;
      this.brush();
    }
    brush() {
      const ctx=this.texture.getContext('2d');
      const pixels=ctx.createImageData(this.w,this.w);
      const n=this.w, size=this.scale;
      for(let i=0;i<n*n;i++){
        const x=(i%n-n*.5)/size, y=(Math.floor(i/n)-n*.32)/size;
        const grain=this.noise()*10;
        const line= Math.cos((y+x*.37)*530)*3.8 + Math.sin((y+x*.37)*1060)*1.8;
        const light=limit(.6-.3*x-.32*y);
        const c=grain+line;
        pixels.data[i*4]=251 + c + 4*light;
        pixels.data[i*4+1]=49 + c + 47*light;
        pixels.data[i*4+2]=9 + c + 40*light;
        pixels.data[i*4+3]=255;
      }
      ctx.putImageData(pixels,0,0);
    }
    noise() {
      this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;
      return this.seed/4294967296-.5;
    }
    choose(id, count, flip=false) {
      this.count=count;
      this.flip=flip;
      this.shape=shapes[id];
      this.index=id;
      this.step=0;
      this.ctx.clearRect(0,0,this.w,this.w);
      // A layer stores only the pixels it replaced. Scrubbing backwards
      // restores those pixels without rebuilding the entire model.
      this.undo=[];
      this.data.fill(0);
      this.loop=this.contours(0);
    }
    contours(step) {
      const t=step/this.count;
      const z=t*this.shape.height;
      // Sample the centre of each slab, including at a change of section.
      const sample=(Math.max(1,step)-.5)/this.count;
      const loops=this.shape.path(this.flip ? 1-sample : sample);
      for(const loop of loops){
        // Inversion is a half-turn around X. Reflect Y as well as Z
        // to preserve the handedness of the teeth and flutes.
        if(this.flip){
          for(const p of loop)p.y=-p.y;
          loop.reverse();
        }
        for(let i=0;i<loop.length;i++){
          const point=loop[i];
          const prev=loop[(i+loop.length-1)%loop.length];
          const next=loop[(i+1)%loop.length];
          const tx=next.x-prev.x, ty=next.y-prev.y;
          const len=(loop.inside?-1:1)/Math.sqrt(tx*tx+ty*ty);
          const nx=ty*len, ny=-tx*len;
          const twist=this.index===0?.68:this.index===1?-1.32:0;
          const nz=twist*(point.y*nx-point.x*ny);
          const dir=limit((-.68*nx+.35*ny+.58*nz)/Math.sqrt(1+nz*nz)*.67+.47);
          const rim=Math.pow(limit(.945*nx+.32*ny),10);
          const gloss=Math.pow(limit(-.57*nx+.82*ny),18)+.55*rim;
          const ao = this.index===0 ? (point.r < .5 ? .9 : limit((point.r-.8)*5)) : this.index===1 ? limit(.55+.46*Math.cos(i/loop.length*TAU*16)) : limit(((this.flip?1-t:t)-.255)*8);
          const fill = loop.inside ? .16 + .74*dir : (.58+.42*ao)*(.23+.84*dir)+.17*rim;
          point.light = fill + gloss*.18;
          point.gloss = gloss;
          point.px=this.cx+point.x*this.scale;
          point.py=this.cy+(point.y*elevation-z*rise)*this.scale;
        }
      }
      return loops;
    }
    // Scan each wall between two adjacent contours, back to front by layer.
    walls(lower,upper,layer) {
      const n=this.w;
      const out=this.data;
      const history=this.history;
      let offset=0;
      const jitter=this.noise()*.046;
      const pitch=this.shape.height*this.scale*rise/this.count;
      const strength=Math.min(1, pitch*.42) * (devicePixelRatio<1.5 ? .52 : .9);
      const edge=1-.22*Math.exp(-layer/7);
      for(let j=0;j<upper.length;j++) {
        const loop=upper[j], base=lower[j];
        if(!base || base.inside!==loop.inside || base.length!==loop.length) continue;
        const inner=loop.inside;
        for(let i=0;i<loop.length;i++){
          const k=(i+1)%loop.length;
          const a=base[i], b=base[k], c=loop[k], d=loop[i];
          const dx=b.px-a.px, dy=b.py-a.py;
          const ux=d.px-a.px, uy=d.py-a.py;
          const area=dx*uy-dy*ux;
          if(inner ? area>=0 : area<=0) continue;
          const minX=Math.max(0,Math.ceil(Math.min(a.px,b.px,c.px,d.px)-.48));
          const maxX=Math.min(n-1,Math.floor(Math.max(a.px,b.px,c.px,d.px)+.48));
          const minY=Math.max(0,Math.ceil(Math.min(a.py,b.py,c.py,d.py)-.48));
          const maxY=Math.min(n-1,Math.floor(Math.max(a.py,b.py,c.py,d.py)+.48));
          const det=1/area;
          for(let y=minY;y<=maxY;y++){
            for(let x=minX;x<=maxX;x++){
              const fx=x-a.px, fy=y-a.py;
              const q=(dx*fy-dy*fx)*det;
              const u=(fx*uy-fy*ux)*det;
              if(q<-.085 || q>1.085 || u<-.095 || u>1.095)continue;
              const sheen=a.gloss+u*(b.gloss-a.gloss);
              const depth=inner ? .66+.34*Math.exp((layer-this.count)/32) : 1;
              const v = q - Math.floor(q);
              const seam=.975-.215*Math.cos(v*TAU-.11)+.04*Math.sin(v*TAU*2);
              const thread=1+(seam-1)*strength;
              const noise=this.noise();
              const light=limit((a.light+u*(b.light-a.light)+jitter)*edge*depth,0,1.3);
              const s=19*sheen*light**2;
              const r=(27+228*Math.min(1,light*1.27))*thread + noise*18;
              const g=(6+58*light*light+s)*thread + noise*8;
              const blue=(5+17*light*light+s)*thread + noise*7;
              const at=y*n+x;
              history[offset++]=at;
              history[offset++]=out[at];
              out[at]=(255<<24) | (Math.min(255,blue+1)<<16) | (Math.min(255,g)<<8) | Math.min(255,r);
            }
          }
        }
      }
      this.undo.push(history.slice(0,offset));
    }
    face(loops) {
      const path=new Path2D();
      for(const loop of loops){
        path.moveTo(loop[0].px,loop[0].py);
        for(const p of loop)path.lineTo(p.px,p.py);
        path.closePath();
      }
      const ctx=this.ctx;
      ctx.save();
      ctx.clip(path,'evenodd');
      ctx.drawImage(this.texture,0,0);
      ctx.lineJoin='round';
      // The fine shell lines trace the perimeter of the deposited top skin.
      for(let i=3;i>0;i--){
        ctx.lineWidth=this.scale*.012*i;
        ctx.strokeStyle='rgba(129,27,3,.16)';
        ctx.stroke(path);
        ctx.lineWidth=this.scale*(.012*i-.0034);
        ctx.strokeStyle='#ff5729';
        ctx.stroke(path);
      }
      ctx.strokeStyle='#ff9662';
      ctx.lineWidth=this.scale*.004;
      ctx.stroke(path);
      ctx.restore();
    }
    // A section of the top remains visible where a floor or a shoulder ends.
    // Preserve the exposed surface so the next layer can be removed again.
    shelf(z) {
      const vessel = this.index===1;
      const ctx=this.ctx;
      ctx.putImageData(this.pixels,0,0);
      this.face(this.loop);
      const origin=this.cy-z/this.count*this.shape.height*rise*this.scale;
      const occlusion=ctx.createRadialGradient(0,0,.38*this.scale,0,0,.85*this.scale);
      occlusion.addColorStop(0,vessel?'rgba(83,7,1,.22)':'rgba(78,5,0,.64)');
      occlusion.addColorStop(.58,vessel?'rgba(74,6,1,.58)':'rgba(78,5,0,.56)');
      occlusion.addColorStop(1,'rgba(97,13,0,0)');
      ctx.save();
      ctx.globalCompositeOperation="source-atop";
      ctx.translate(this.cx,origin);
      ctx.scale(1,elevation);
      ctx.fillStyle=occlusion;
      ctx.fillRect(-this.w,-this.w,this.w*2,this.w*2);
      ctx.restore();
      const flat=new Uint32Array(ctx.getImageData(0,0,this.w,this.w).data.buffer);
      const changes=[];
      for(let i=0;i<flat.length;i++) if(flat[i]!==this.data[i])changes.push(i,this.data[i]);
      this.undo.push(Uint32Array.from(changes));
      this.data.set(flat);
    }
    // Sparse, removable ribs. They occupy the example's overhang region
    // and stop at the underside. The vessel core sits inside its shell.
    support(step) {
      if (!this.flip || !step) return;
      const top=Math.min(step/this.count,this.shape.lip/this.shape.mm);
      const h=top*this.shape.height*rise;
      const ctx=this.ctx;
      const r=[.89,.32,.934][this.index];
      ctx.save();
      ctx.translate(this.cx,this.cy);
      ctx.scale(this.scale,this.scale);
      for(let i=0;i<78;i++){
        const x=(i/39-1)*r;
        const y=elevation*Math.sqrt(r*r-x*x);
        const light=38+Math.round(40*(1-x));
        ctx.fillStyle='rgb('+[light,light+3,light+4]+')';
        ctx.fillRect(x,y-h,.014,h);
        ctx.fillStyle='#c9cac7';
        ctx.fillRect(x,y-h,.003,h);
      }
      ctx.restore();
    }
    draw(step) {
      if(this.step===step && this.showingRibs===this.supported) return;
      this.showingRibs=this.supported;
      if(step<this.step) {
        while (this.step>step) {
          const changes=this.undo.pop();
          for(let i=changes.length-2;i>=0;i-=2) this.data[changes[i]]=changes[i+1];
          this.step--;
        }
        this.loop=this.contours(step);
      }
      for(let z=this.step+1;z<=step;z++){
        this.seed=z;
        const next=this.contours(z);
        if(next.length!==this.loop.length) this.shelf(z-1);
        else this.walls(this.loop,next,z);
        this.loop=next;
        this.step=z;
      }
      this.ctx.putImageData(this.pixels,0,0);
      if(step) {
        this.face(this.loop);
        if(this.flip && this.supported){
          // Composite the support behind the printed skin. In a hollow
          // vessel only the top of the support core would be visible.
          this.ctx.save();
          this.ctx.globalCompositeOperation='destination-over';
          this.support(step);
          this.ctx.restore();
        }
      }
    }
  }
  window.VoxelLayers={LayerView,shapes};
})();
