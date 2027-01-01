(() => {
  const canvas = document.getElementById('strata');
  const holder = canvas.parentNode;
  const buttons = [...holder.querySelectorAll('.bore')];
  let well = 1;
  const read = id => document.getElementById(id);
  function select(index) {
    well = index;
    const {name,samples} = wells[index];
    const reading = samples[60];
    buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(index === i)));
    read('well-id').textContent = name;
    read('depth').textContent = reading.depth.toLocaleString('en-US') + ' m';
    read('gamma').textContent = reading.gr + ' API';
    read('resistance').textContent = reading.rt + ' Ω·m';
  }
  buttons.forEach((button,i) => {
    button.disabled = false;
    button.addEventListener('click', () => select(i));
  });
  document.querySelectorAll('a[href$="log-explorer/"]').forEach(link => link.addEventListener('click', () => {
    try { sessionStorage.setItem('kupru-example', well); } catch {}
  }));
  select(well);

  // Stratigraphic boundaries. Each layer has a different fold geometry.
  const boundaries = [
    [.16,.125,.29,.49,.56,.51,.37,.17,.105,.17,.29],
    [.26,.25,.38,.54,.60,.57,.425,.25,.155,.21,.33],
    [.34,.34,.49,.57,.655,.72,.58,.36,.235,.31,.43],
    [.56,.51,.58,.68,.73,.79,.64,.46,.37,.43,.485],
    [.635,.59,.67,.78,.79,.82,.74,.53,.43,.49,.595],
    [.73,.76,.85,.86,.825,.86,.825,.715,.575,.59,.72],
    [.95,.9,.98,.965,.95,.98,.89,.79,.695,.735,.86],
    [1.06,1.07,1.075,1.16,1.18,1.14,1.02,.945,.84,.885,.97],
    [1.28,1.3,1.24,1.35,1.28,1.27,1.2,1.14,1.03,1.12,1.25]
  ];
  function profile(points,x) {
    const n = Math.floor(x * 10);
    const [a,b,c,d] = [-1,0,1,2].map(i => points[Math.max(0,Math.min(10,n+i))]);
    const t = x * 10 - n;
    return b + t * .5 * ((c-a) + t * ((2*a-5*b+4*c-d) + t * (3*(b-c)+d-a)));
  }

  function engrave() {
    const ctx = canvas.getContext('2d');
    const w = holder.clientWidth, h = holder.clientHeight;
    const mobile = w < 761;
    const ratio = Math.min(2.25,Math.max(devicePixelRatio, 1.5));
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.scale(ratio,ratio);
    let seed = 29382;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const {sin,cos} = Math;
    const step = Math.max(1, w / 1360);
    const count = Math.ceil(w / step);
    const scale = Math.min(h / 460, 1.45);
    const metal = ['#7e422b','#c86a39','#e99154','#faae70','#ffd6a2'];
    const curves = boundaries.map((digits,k) => {
      const line = [];
      for (let i=0;i<=count;i++) {
        const x = i / count;
        const v = (w < 720 ? 750 : 1140) * x;
        const taper = mobile ? .55 : 1;
        // Ripples at several wavelengths keep the fine beds from repeating.
        const ripple = sin(v*.039+k*1.3)*5.6 + sin(v*.112+k*.52)*1.9 +
          sin(v*.21+k*.9)*1.2 + cos(v*.43+k*.8)*.8 + .45*sin(v*1.2);
        line.push(h * profile(digits,x) + taper * scale * ripple);
      }
      return line;
    });
    // The faint survey grid continues behind the folded beds.
    ctx.lineWidth = .7;
    for(let i=0;i<5;i++) {
      ctx.fillStyle = 'rgba(212,180,141,.12)';
      const y = h*i/5;
      if (i) ctx.fillRect(0,y,w,.7);
      else {
        const margin = w > 1100 ? w*.27 : w*.16;
        ctx.fillRect(0,y,margin,.7);ctx.fillRect(w-margin,y,margin,.7);
      }
      for (let j=0;j<6;j++) {
        if (!i && j > 0 && j < 5) continue;
        const x = w * (.05 + j*.18);
        ctx.fillStyle='rgba(241,214,185,.33)';
        ctx.fillRect(x-3,y,7,.8);ctx.fillRect(x,y-3,.8,7);
      }
    }
    // Stippled sediment above the first horizon.
    for (let i=0;i<w*11;i++) {
      const x = rand()*w;
      const u = rand();
      const y = curves[0][Math.floor(x/step)] - u*u*h*.12;
      const size = .35+rand()*.9;
      ctx.fillStyle = metal[Math.floor(rand()*5)];
      ctx.globalAlpha = rand() * (1-u)*.8;
      ctx.fillRect(x,y,size,size);
    }
    ctx.globalAlpha = 1;
    const bands = [
      [18,.89,.12],[9,.54,.83],[27,.77,.24],[12,1,.1],
      [15,.53,.73],[19,.88,.18],[18,.48,.75],[20,.65,.22]
    ];
    bands.forEach(([n,light,grit],k) => {
      const top=curves[k],base=curves[k+1];
      const lines=Math.max(5,Math.round(n*scale));
      // Vary the density of the copper grain with the depth of each seam.
      for(let i=0;i<count;i++) {
        const x=i*step;
        const depth=base[i]-top[i];
        const density=depth*grit*.42*step;
        for (let s=0;s<density;s++) {
          const u=rand();
          const y=top[i]+depth*u;
          const weight=rand();
          ctx.globalAlpha=rand()*.7*(1.23-u*.75);
          ctx.fillStyle=metal[Math.floor(4.99*weight)];
          ctx.fillRect(x+rand()*step,y,.4+weight*.85,.35+rand()*.9);
        }
      }
      ctx.globalAlpha=1;
      for(let j=0;j<lines;j++){
        const u=j/lines;
        const major = j===0 || (k===3 && j===2);
        const beam = ctx.createLinearGradient(0,0,w,0);
        const flicker=rand();
        for(let s=0;s<=14;s++) {
          const shine=.5+.5*sin(s*1.33 + u*5.2+k*1.3+.8*sin(s*3+k));
          const grade=major?Math.round(2+shine*2):Math.max(0,Math.min(4,Math.round(3.65*shine-1+flicker*1.6)));
          beam.addColorStop(s/14,metal[grade]);
        }
        const fade=(major? .95 : light*(.52+rand()*.5)) * (1-k*.049);
        ctx.globalAlpha=fade;
        ctx.lineWidth=major?1.3:(.5+rand()*.65);
        ctx.strokeStyle=beam;
        ctx.beginPath();
        for(let i=0;i<=count;i++) {
          const x=i*step, y=top[i]*(1-u)+base[i]*u;
          const bend=sin(Math.PI*u)*(sin(x*.027+u*4.8+k*2)*3.9+sin(x*.091+u*7+k)*1.8+sin(x*.179+k+u*6)*.8);
          const r=(rand()-.5)*(.75+grit*2);
          ctx.lineTo(x, y+scale*(bend+r));
        }
        ctx.stroke();
      }
      ctx.globalAlpha=1;
    });
    // Downhole traces are enlarged beside the vertical well paths.
    const origin = holder.getBoundingClientRect();
    buttons.forEach((button,i) => {
      const rect = button.getBoundingClientRect();
      const x=rect.left-origin.left+rect.width/2;
      const y=rect.top-origin.top+(mobile?26:36);
      const length=rect.height-(mobile?26:36);
      const span=mobile?21:36;
      const data=wells[i].samples;
      const trace = new Path2D();
      data.forEach((point,j) => {
        const dx=(point.gr-58)/92 * span;
        trace.lineTo(x+dx, y+length*j/(data.length-1));
      });
      ctx.lineWidth=3.5;ctx.strokeStyle='#160e09ba';ctx.stroke(trace);
      ctx.lineWidth=1.1;ctx.strokeStyle='#ffdfb2';ctx.stroke(trace);
    });
    holder.classList.add('drawn');
  }
  let timer;
  engrave();
  let size = holder.offsetWidth + ':' + holder.offsetHeight;
  const observer = new ResizeObserver(() => {
    const next = holder.offsetWidth + ':' + holder.offsetHeight;
    if (size === next) return;
    size = next;
    clearTimeout(timer);
    timer=setTimeout(engrave,120);
  });
  observer.observe(holder);
})();
