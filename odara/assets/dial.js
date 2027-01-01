(() => {
  const get = selector => document.querySelector(selector);
  const plate = get('.plate'), wheel = get('.wheel');
  const reveal = get('#reveal'), query = new URLSearchParams(location.search);
  const bench = !!get('#reset');
  const limits = {diameter:[24,44,36], height:[8,16,12], count:[5,21,9], sweep:[90,300,240,15], split:[0,100,50]};
  const values = {};
  for (const [key,[min,max,normal,step=1]] of Object.entries(limits)) {
    const v = Number(query.get(key));
    values[key] = (bench || ['diameter','count','split'].includes(key)) && query.has(key) &&
      Number.isInteger(v) && v >= min && v <= max && v%step === 0 ? v : normal;
  }
  const selected = Number(query.get('position'));
  values.position = Number.isInteger(selected) && selected>0 && selected<=values.count ? selected : 1+Math.round((values.count-1)/4);
  let fraction = (values.position-1)/(values.count-1);
  let kept = {...values};
  const inputs = [...document.querySelectorAll('.adjust input')];
  const labels = [...document.querySelectorAll('[data-read]')];
  const toBench = [...document.querySelectorAll('a[href$="workbench/"]')].map(a=>[a,a.getAttribute('href')]);
  // Links follow every edit. Debounce address bar updates during a drag.
  let writeTimer;
  function save(){
    const suffix = '?' + new URLSearchParams(values);
    for (const [link,route] of toBench) link.setAttribute('href',route+suffix);
    clearTimeout(writeTimer);
    if (location.protocol.startsWith('http') && location.search !== suffix) {
      writeTimer = setTimeout(()=>{
        history.replaceState(null,'',location.pathname+suffix+location.hash);
      },120);
    }
  }
  function compare(){
    plate.style.setProperty('--split',(10+.8*values.split)+'%');
    plate.dataset.end=values.split===0?'section':values.split===100?'sketch':'';
    reveal.value = values.split;
    reveal.setAttribute('aria-valuetext',values.split+'% sketch, '+(100-values.split)+'% engineering');
  }
  function readings({diameter:d,height,count,sweep,position}) {
    const gap=(40-d)/2, step=sweep/(count-1);
    const angle=Number(step.toFixed(2))+'°';
    const travel=(Math.PI*d*step/360).toFixed(1)+' mm';
    const short=gap>0 ? gap+' mm free on each side' : gap===0 ? 'No space on either side' : -gap+' mm overlap on each side';
    const result='The '+d+' mm dial '+(gap>0?'leaves '+gap+' mm on each side.':gap===0?'touches both edges. There’s no room for variation.':'overlaps each edge by '+(-gap)+' mm. Narrow the grip or move the edges apart.');
    return {diameter:d+' mm',width:d+' mm',height:height+' mm',count,sweep:sweep+'°',short,result,
      clearance:Math.abs(gap)+' mm',clearLabel:gap<0?'overlap on each side':'free on each side',gap:gap+' mm',
      rise:height===8?'The top of the dial sits flush with the edges.':'The grip stands '+(height-8)+' mm above the edges.',
      travel,angle,setting:'Setting '+position+' of '+count,
      math:count+' settings leave '+(count-1)+' gaps. Divide '+sweep+'° by '+(count-1)+' to get '+angle+' per step. That fraction of a full turn carries a point on the rim '+travel+'.'};
  }
  function draw(){
    const {diameter:d,height:h,count,sweep,position} = values;
    const current=readings(values);
    inputs.forEach(input=>{
      input.value = input.id==='width' ? d : values[input.id];
      input.setAttribute('aria-valuetext',current[input.id]);
    });
    for (const el of labels) {
      const next=String(current[el.dataset.read]);
      if(el.textContent!==next) el.textContent=next;
    }
    const angle = ((position-1)/(count-1)-.5)*sweep;
    get('.drawing').innerHTML = Drawing.object(d,h,angle);
    wheel.innerHTML = Drawing.scale(d,sweep,count,position-1);
    wheel.setAttribute('aria-valuemax',count);
    wheel.setAttribute('aria-valuenow',position);
    wheel.setAttribute('aria-valuetext',current.setting);
    get('[data-step="-1"]').setAttribute('aria-disabled',position===1);
    get('[data-step="1"]').setAttribute('aria-disabled',position===count);
    const panel = get('.elevation');
    panel.innerHTML=Drawing.fit(d,h);
    panel.setAttribute('aria-label','Front view between two raised edges 40 mm apart. '+current.result);
    get('.drawing').setAttribute('aria-label','Sketch and cutaway of the dial, '+d+' mm across and '+h+' mm tall. '+current.setting+'.');
    compare();
  }
  function turn(number) {
    const position=Math.min(values.count,Math.max(1,number));
    if (values.position===position) return;
    values.position=position;
    fraction=(position-1)/(values.count-1);
    draw();
    save();
  }
  reveal.addEventListener('input',()=>{
    values.split=reveal.valueAsNumber;
    compare();
    save();
  });
  inputs.forEach(input=>input.addEventListener('input',()=>{
    values[input.id==='width'?'diameter':input.id]=input.valueAsNumber;
    if(input.id==='count') values.position=1+Math.round(fraction*(values.count-1));
    draw();
    save();
  }));
  for (const button of document.querySelectorAll('[data-step]')) {
    button.addEventListener('click',()=>turn(values.position+Number(button.dataset.step)));
  }
  wheel.setAttribute('role','slider');
  wheel.setAttribute('aria-label','Dial setting');
  wheel.setAttribute('aria-valuemin','1');
  wheel.tabIndex=0;
  wheel.addEventListener('keydown',e=>{
    const n=values.position;
    const keys={ArrowUp:n+1,ArrowRight:n+1,ArrowDown:n-1,ArrowLeft:n-1,
                Home:1,End:values.count,PageUp:n+3,PageDown:n-3};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();turn(keys[e.key]);}
  });
  function point(e){
    const box=wheel.getBoundingClientRect();
    const x=e.clientX-box.left-box.width/2, y=e.clientY-box.top-box.height/2;
    if(Math.hypot(x,y)<box.width*.07) return;
    const angle=Math.atan2(x,-y)*180/Math.PI;
    if(Math.abs(angle)<=values.sweep/2+12) turn(1+Math.round((angle/values.sweep+.5)*(values.count-1)));
  }
  wheel.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary) return;
    wheel.setPointerCapture(e.pointerId);
    point(e);
  });
  wheel.addEventListener('pointermove',e=>{if(wheel.hasPointerCapture(e.pointerId))point(e);});
  if (bench) {
    const status=get('#feedback');
    function pin(){
      kept={...values};
      const reference=readings(kept);
      for(const el of document.querySelectorAll('[data-kept]'))el.textContent=reference[el.dataset.kept];
    }
    function restore(snapshot){
      Object.assign(values,snapshot);
      fraction=(values.position-1)/(values.count-1);
      draw();
      save();
    }
    pin();
    get('#keep').addEventListener('click',()=>{
      pin();
      status.textContent='Current version kept for this visit.';
    });
    get('#restore').addEventListener('click',()=>{
      restore(kept);
      status.textContent='Kept version restored.';
    });
    get('#reset').addEventListener('click',()=>{
      restore({diameter:36,height:12,count:9,sweep:240,position:3,split:50});
      status.textContent='Example reset. Your kept version is unchanged.';
    });
  }
  draw();
  document.querySelectorAll('[data-js]').forEach(el=>el.hidden=false);
  if(!bench && location.search) save();
})();
