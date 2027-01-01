'use strict';
(() => {
  const find = q=>document.querySelector(q);
  const all = q=>Array.from(document.querySelectorAll(q));
  const menu=find('.menu'), nav=find('#primary');
  const mobile=matchMedia('(max-width: 760px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function menuState(open) {
    menu.setAttribute('aria-expanded',String(open));
    nav.hidden=mobile.matches && !open;
  }
  menu.hidden=false;
  menuState(false);
  menu.onclick=()=>menuState(nav.hidden);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && mobile.matches && !nav.hidden) {
      menuState(false);
      menu.focus();
    }
  });
  mobile.addEventListener('change',()=>menuState(false));

  const params = new URLSearchParams(location.search);
  const values = {};
  for(const key of Solar.keys) if(params.has(key)) values[key]=Number(params.get(key));
  let state=Solar.normalize(values);
  let view=params.get('view')==='plan'?'plan':'field';
  let row=Number.parseInt(params.get('row'),10)||2;
  let model=Solar.model(state), reference=model;
  // A pinned comparison is local to the design URL. Preserve it when
  // following a study and returning with different settings.
  const referenceKeys=['pitch','tilt','bearing','day','limit'];
  const saved=(params.get('base')||'').split(',').map(Number);
  let pinned=saved.length===referenceKeys.length && saved.every(Number.isFinite);
  if(pinned)reference=Solar.model(Solar.normalize(Object.fromEntries(referenceKeys.map((key,i)=>[key,saved[i]]))));
  const links=all('a[href$="/"]:not([href^="http"])').map(a=>[a,a.getAttribute('href')]);
  const sliders=all('input[type=range]');
  const output=all('[data-val]');
  const switches=all('[data-option]');
  const pictures=all('[data-art]');
  const play=find('.play'),reset=find('.reset'),pin=find('.pin');
  const field=find('.scene');
  const isWall=document.body.classList.contains('wall');
  let lastWrite=0,writeTimer;
  function share(commit=true) {
    const query=new URLSearchParams();
    for(const k of Solar.keys) if(state[k]!==Solar.defaults[k])query.set(k,state[k]);
    if(pinned)query.set('base',referenceKeys.map(k=>reference.s[k]).join(','));
    if(row!==2)query.set('row',row);
    if(view==='plan')query.set('view','plan');
    const suffix=query.size?'?'+query.toString():'';
    for(const [a,href] of links)a.setAttribute('href',href+suffix);
    if(!commit)return;
    clearTimeout(writeTimer);
    if(window.location.search===suffix || !/^https?:$/.test(location.protocol))return;
    // Update links immediately, but coalesce rapid slider drags into one history edit.
    const write=()=>{
      lastWrite=performance.now();
      history.replaceState(null,'',location.pathname+suffix+location.hash);
    };
    if(performance.now()-lastWrite>380)write();
    else writeTimer=setTimeout(write,390);
  }
  function showSlider(input,value,reading) {
    input.value=value;
    input.disabled=false;
    input.setAttribute('aria-valuetext',reading);
    input.style.setProperty('--pct',100*(value-input.min)/(input.max-input.min)+'%');
  }
  function dayName(day) {
    return ['December solstice','Equinox','June solstice'][day+1];
  }
  const kw=n=>n.toFixed(1)+' kW';
  const kwh=n=>n.toFixed(1)+' kWh';
  const pitch=n=>n.toFixed(1)+' m';
  const percent=n=>(n*100).toFixed(1)+'%';
  const degrees=n=>n+'°';
  function readings(alt) {
    const {s,now,curve,site}=model;
    const ref=reference.s,delta=curve.energy-reference.curve.energy;
    const [start,end]=Solar.hours(s.day);
    return {
      pitch:pitch(s.pitch), tilt:degrees(s.tilt), bearing:degrees(s.bearing),
      limit:s.limit+' kW',time:Art.time(s.time),start:Art.time(start),end:Art.time(end),
      season:dayName(s.day),elevation:degrees(now.beam.elevation.toFixed(1)),
      power:kw(now.power),shade:percent(now.shade),rows:site.rows.length,modules:site.modules,
      energy:kwh(curve.energy),clip:kwh(curve.clip),lost:kwh(curve.lost),peak:kw(curve.peak),
      rated:(.45*site.modules).toFixed(1)+' kWp',depth:site.depth.toFixed(2)+' m',
      gap:(s.pitch-site.depth).toFixed(2)+' m',
      altPitch:alt&&pitch(alt.s.pitch),altEnergy:alt&&kwh(alt.curve.energy),
      ref:kwh(reference.curve.energy),refPitch:pitch(ref.pitch),refTilt:degrees(ref.tilt),
      refBearing:degrees(ref.bearing),refDay:dayName(ref.day),refLimit:ref.limit+' kW',
      delta:(delta>=.05?'+':'')+kwh(Math.abs(delta)<.05?0:delta)
    };
  }
  let alt=null;
  function render(commit=true) {
    if(find('[data-art=compare]') && (!alt || ['pitch','tilt','bearing','limit','day'].some(key=>
      (key==='pitch'?(state.pitch>=4.1?3.5:4.5):state[key])!==alt.s[key]))) {
      alt=Solar.model({...state,pitch:state.pitch>=4.1?3.5:4.5});
    }
    const data=readings(alt);
    for(const el of output) {
      const value=String(data[el.dataset.val]);
      if(el.textContent!==value)el.textContent=value;
    }
    for(const input of sliders) {
      if(input.id==='time') [input.min,input.max]=Solar.hours(state.day);
      showSlider(input,state[input.id],data[input.id]);
    }
    for(const btn of switches) {
      const k=btn.parentElement.dataset.choice;
      btn.setAttribute('aria-pressed',String(String(k==='view'?view:state[k])===btn.dataset.option));
    }
    if(find('.custom'))find('.custom').hidden=!!find('.toggle.pitch [aria-pressed=true]');
    if(field) {
      field.classList.toggle('plan-mode',view==='plan');
      field.parentElement.classList.toggle('in-plan',view==='plan');
    }
    for(const frame of pictures) {
      const key=frame.dataset.art;
      const small=frame.clientWidth<560;
      if(field?.contains(frame) && key!==view)continue;
      let picture;
      if(key==='layers')picture=Art.layers(model);
      else if(key==='field')picture=Art.field(model,mobile.matches || (document.body.classList.contains('designer') && field.parentElement.clientWidth<730),field.parentElement.clientWidth/frame.clientWidth);
      else if(key==='plan')picture=Art.topView(model,small);
      else if(key==='section')picture=Art.section(model,small);
      else picture=Art.chart(model,key,key==='compare'?alt:key==='design'?reference:null,small);
      frame.innerHTML=picture;
    }
    if(field)inspectRow(row);
    share(commit);
  }
  function inspectRow(index) {
    const {site,now}=model;
    row=Math.min(Math.max(1,index),site.rows.length);
    const {banks}=site.rows[row-1];
    const panels=banks.reduce((total,bank)=>total+bank.n,0);
    const area=now.patches.reduce((total,patch)=>total+
      (banks.includes(patch.bank)?(patch.end-patch.u)*patch.top:0),0);
    const fraction=area/(panels*Solar.width*Solar.length);
    const info=find('.row-data');
    info.setAttribute('aria-live',playing?'off':'polite');
    info.textContent='Row '+row+' · '+panels+(panels===1?' panel':' panels')+' · '+percent(fraction)+' shaded';
    for(const g of field.querySelectorAll('[data-row]'))g.classList.toggle('selected',Number(g.dataset.row)===row);
  }
  if(field) {
    find('.inspect').hidden=false;
    function choose(index) {
      pause();
      inspectRow(index);
      share();
    }
    field.onclick=event=>{
      const table=event.target.closest('[data-row]');
      if(table)choose(Number(table.dataset.row));
    };
    for(const button of all('[data-step]'))button.onclick=()=>{
      const count=model.site.rows.length;
      choose(1+(row-1+Number(button.dataset.step)+count)%count);
    };
  }
  let playing=false,frameId;
  function pause() {
    if(!playing)return;
    playing=false;
    cancelAnimationFrame(frameId);
    play.setAttribute('aria-label','Play the day');
    play.classList.remove('on');
    share();
  }
  function update(k,value,commit=true) {
    const previous=model;
    field?.classList.remove('placing');
    state=Solar.normalize({...state,[k]:value});
    if(k==='time')model={...previous,s:state,now:Solar.sample(state,previous.site,state.time,true)};
    else model=Solar.model(state);
    render(commit);
  }
  function change(k,value) {
    field?.classList.remove('placing');
    pause();
    if(k==='view') {
      view=value;
      render();
    } else update(k,+value);
  }
  if(isWall) {
    share(false);
    wallStudy();
    return;
  }
  for(const button of all('[data-choice],.reset,.pin,.play'))button.hidden=false;
  for(const input of sliders)input.oninput=()=>change(input.id,input.value);
  for(const btn of switches)btn.onclick=()=>change(btn.parentElement.dataset.choice,btn.dataset.option);
  if(pin)pin.onclick=()=>{
    pause();
    pinned=true;
    reference=model;
    render();
    pin.textContent='Reference set';
    setTimeout(()=>{pin.textContent='Set current as reference';},1600);
  };
  if(reset)reset.onclick=()=>{
    pause();
    state={...Solar.defaults};
    view='field';
    pinned=false;
    row=2;
    model=Solar.model(state);
    reference=model;
    render();
  };
  function motionPolicy(){
    if(play)play.hidden=reduced.matches;
    if(reduced.matches)pause();
  }
  motionPolicy();
  reduced.addEventListener('change',motionPolicy);
  if(play)play.onclick=()=>{
    if(playing)return pause();
    const [start,end]=Solar.hours(state.day);
    if(state.time===end)update('time',start);
    playing=true;
    play.setAttribute('aria-label','Pause the day');
    play.classList.add('on');
    let last=performance.now();
    const advance=now=>{
      if(!playing)return;
      if(now-last>=30) {
        const advanceBy=Math.min(4,Math.floor((now-last)/15));
        last+=advanceBy*15;
        if(now-last>65)last=now;
        update('time',state.time+advanceBy,false);
        if(state.time===end)return pause();
      }
      frameId=requestAnimationFrame(advance);
    };
    frameId=requestAnimationFrame(advance);
  };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden)pause(); });
  window.addEventListener('pageshow',event=>{
    if(event.persisted)render(false);
  });
  let resizeFrame;
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>render(false));
  });
  render(false);
  if(field && !reduced.matches) {
    field.classList.add('placing');
    setTimeout(()=>field.classList.remove('placing'),1100);
  }

  function wallStudy() {
    const byId=id=>document.getElementById(id);
    const inputs = ['height','elevation','distance'].map(byId);
    const metres = n => n.toFixed(1) + ' m';
    const draw = (id, commands) => byId(id).setAttribute('d',commands);
    const move = (id, x, y) => byId(id).setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    function project() {
      const [height, elevation, distance] = inputs.map(input => Number(input.value));
      const theta = elevation*Solar.rad;
      const length = height/Math.tan(theta);
      const small = mobile.matches;
      // A single scale preserves the angle at every input setting.
      const scale = Math.min(96, 215/height, 676/length, 650/distance);
      const top = 355 - height*scale;
      const end = 200 + length*scale;
      const row = 200 + distance*scale;
      const lead = Math.min(148 / Math.cos(theta), (top-34) / Math.sin(theta));
      const sunX = 200 - lead*Math.cos(theta);
      const sunY = top - lead*Math.sin(theta);
      const radius = Math.min(78,length*scale*.72);
      for (const input of inputs) {
        const value = input.id === 'elevation' ? elevation + '°' : metres(Number(input.value));
        showSlider(input,input.value,value);
        byId(input.id+'-value').value = value;
      }
      draw('section-wall', 'M172 355V' + top + 'H200V355Z');
      move('dimension',0,top);
      draw('height-line','M131 ' + top + 'V355M124 355H162');
      // At grazing angles the height bracket is too short for two labels.
      const short = top > (small?227:261) || (sunX<128 && top-sunY<22);
      byId('dimension').querySelector('text').style.display = short?'none':'';
      byId('height-text').setAttribute('y', Math.min(top + (short?47:small?82:57),344));
      byId('height-text').textContent = metres(height);
      draw('sun-beam','M'+(sunX+32*Math.sin(theta))+' '+(sunY-32*Math.cos(theta))+'l'+(Math.cos(theta)*155)+' '+(Math.sin(theta)*155));
      draw('ray', 'M'+sunX+' '+sunY+'L'+end+' 355');
      byId('study-sun').setAttribute('cx',sunX);
      byId('study-sun').setAttribute('cy',sunY);
      draw('wedge', 'M200 '+top+'V355H'+end+'Z');
      draw('cast', 'M200 355H'+end);
      draw('angle-arc','M'+(end-radius)+' 355A'+radius+' '+radius+' 0 0 1 '+(end-radius*Math.cos(theta))+' '+(355-radius*Math.sin(theta)));
      move('target',row,0);
      byId('target').querySelector('text').setAttribute('text-anchor', row < 300 ? 'start' : row>770?'end':'middle');
      draw('gap','M200 379V404M'+row+' 379V404M200 395H'+row);
      byId('gap-text').textContent = metres(distance);
      byId('gap-text').setAttribute('x',Math.max(267,(200+row)/2));
      let marks = '';
      for (let x=200; x<918; x+=scale) marks += 'M'+x+' 355v-9';
      byId('section-ticks').firstElementChild.setAttribute('d',marks);
      const delta = length-distance;
      const between = Math.abs(delta).toFixed(2) + ' m';
      byId('length').value = length.toFixed(2) + ' m';
      byId('reach').textContent = Math.abs(delta)<.005 ? 'The shadow reaches the row line.' :
        delta>0 ? 'The shadow extends ' + between + ' past the row line.' :
        'The shadow stops ' + between + ' short of the row line.';
    }
    for (const input of inputs) input.oninput=project;
    reset.addEventListener('click', () => {
      for (const input of inputs) input.value = input.defaultValue;
      project();
    });
    reset.hidden = false;
    project();
    mobile.addEventListener('change',project);
  }
})();
