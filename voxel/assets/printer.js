/* The home machine and planner share the example solids and the same layer index.
   The query string is also a bookmark for the current planner setup. */
(() => {
  const {LayerView,shapes}=window.VoxelLayers;
  const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const planner=document.body.classList.contains('planner');
  const params=new URLSearchParams(location.search);
  const buttons=all('.switches button'), phases=all('.phases button');
  const pitches=all('.pitch button'), orientations=all('.flip button');
  const canvas=one('.print'), studio=one('.studio'), slide=one('#layers'), play=one('.play');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,max)=>Math.max(0,Math.min(max,n));
  const pressed=(group,i)=>group.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  const view=new LayerView(canvas,matchMedia('(max-width: 650px)').matches?700:1000);
  let id=Math.max(0,shapes.findIndex(s=>s.id===params.get('part')));
  let flip=planner && params.get('face')==='down';
  let pitch=planner && [.1,.2,.3].includes(+params.get('pitch')) ? +params.get('pitch') : .2;
  let count,layer,stage=2,shape,manual=false,running=false,frame,origin;
  let resume=planner&&params.has('layer');
  const info=[
    {
      base:'With the broad face down, each tooth starts on the bed. The hub grows from the top face.',
      flipped:'Turn the gear hub down and the teeth start in mid-air. Temporary ribs hold them up during printing.',
      region:'Under the teeth', alt:'The base of each tooth may carry marks where the ribs break away.',
      check:'Clear the ribs, then try the gear on its shaft. It should slide on without catching.',
      slice:[['Outer walls','Each pass follows the teeth. The outline turns a little with each layer to form the helix.'],['Hole walls','Loops around the centre keep the shaft opening clear.'],['Infill','A lattice carries the top layers without filling the whole gear with plastic.']]
    },{
      base:'Start with the solid foot. The walls follow a gradual curve and the mouth stays open.',
      flipped:'Print the vessel rim down and the base becomes a roof. A core can support it, but the narrow neck limits access.',
      region:'Inside the vessel', alt:'A solid piece of support wider than the neck could be trapped. Plan a way to break it up or turn the vessel over.',
      check:'Break the support into pieces small enough to pass through the neck. Check that the foot rests flat.',
      slice:[['Flutes','The outer line follows the ridges as they twist up the vessel.'],['Inner wall','The inside follows those curves to keep the wall thickness even.'],['Open centre','Above the solid foot the middle stays empty. The nozzle only traces the shell.']]
    },{
      base:'The wide flange sits flat. The pipe rises from the centre and the bolt holes run straight up.',
      flipped:'Turn the flange base up and the rim extends past the pipe. Temporary ribs carry the ring until it cools.',
      region:'Below the rim', alt:'Support can roughen the underside of the rim. Keep the bolt holes clear when removing the ribs.',
      check:'Clear the ribs from under the rim. Line up the bolt holes and check the flange sits flush against its mate.',
      slice:[['Outer walls','The longest loops define the outside diameter of the flange.'],['Hole walls','Eight small loops leave room for bolts. The centre stays open for the pipe.'],['Infill','A lattice between the holes gives the top of the flange a surface to bridge.']]
    }
  ];

  let bookmark;
  function link() {
    const setup='?part='+shape.id+'&layer='+layer+'&pitch='+pitch.toFixed(2)+'&face='+(flip?'down':'up');
    if(!planner) all('[data-planner]').forEach(a=>a.setAttribute('href','./planner/'+setup));
    else if(!running && location.protocol!=='file:'){
      clearTimeout(bookmark);
      bookmark=setTimeout(()=>history.replaceState(null,'',setup),120);
    }
  }
  function toolhead(fraction){
    // The nozzle travels on the inside perimeter of the selected section.
    const t=layer/count;
    const angle=-.37+fraction*2*Math.PI;
    const radius=id===0?.326:.427;
    let x=.5+Math.cos(angle)*radius/2.28;
    let y=.718+(Math.sin(angle)*radius*.535-t*shape.height*Math.sqrt(1-.535**2))/2.28;
    if(id===1){
      const p=view.loop[0][Math.floor(((fraction+.18)%1)*view.loop[0].length)];
      x=.5+p.x*(1-.03/p.r)/2.28;
      y=.718+(p.y*(1-.03/p.r)*.535-t*shape.height*.845)/2.28;
    }
    studio.style.setProperty('--x',(416+(x-.5)*462)/8+'%');
    studio.style.setProperty('--y',(82+y*462)/5.6+'%');
  }
  function render(n,fraction=0){
    layer=clamp(Math.round(n),count);
    slide.value=layer;
    slide.setAttribute('aria-valuetext',layer+' of '+count+', '+(layer*pitch).toFixed(1)+' millimetres');
    studio.style.setProperty('--level',layer/count);
    studio.classList.toggle('empty',!layer);
    one('.meter b').textContent=String(layer).padStart(3,'0');
    canvas.setAttribute('aria-label',shape.name+', '+(stage===0?'model':stage===1?'slices':'layer '+layer+' of '+count));
    if(stage===2 || stage===3){
      view.supported=flip && stage!==3;
      view.draw(layer);
      if(!planner)toolhead(fraction);
    } else {view.choose(id,count,flip);blueprint();}
    if(planner)one('.gauge span').textContent=(layer*pitch).toFixed(1)+' mm';
    if(reduced.matches)state(false);
    link();
  }
  function blueprint(){
    const ctx=view.ctx, w=view.w;
    ctx.clearRect(0,0,w,w);
    ctx.lineJoin='round';
    const intervals=stage===0?6:24;
    let last;
    for(let i=0;i<=intervals;i++){
      const loops=shape.path(flip ? 1-i/intervals : i/intervals);
      const face=new Path2D(),lines=new Path2D();
      for(const [j,loop] of loops.entries()){
        for(const [k,p] of loop.entries()){
          const x=w*(.5+p.x/2.28), y=w*(.718+(p.y*(flip?-.535:.535)-i/intervals*shape.height*.845)/2.28);
          if(k===0) face.moveTo(x,y); else face.lineTo(x,y);
          if(!stage && last && last.length===loops.length && k%Math.round(loop.length/28)===0){
            lines.moveTo(...last[j][k].pos);lines.lineTo(x,y);
          }
          p.pos=[x,y];
        }
        face.closePath();
      }
      ctx.fillStyle=stage===0?'#e6e7e4db':'#43342f95';
      ctx.strokeStyle=stage===0?'#282825':'#ff693a';
      ctx.lineWidth=w*.0025;
      ctx.stroke(lines);
      ctx.fill(face,'evenodd');ctx.stroke(face);
      last=loops;
    }
  }
  function phase(i) {
    stage=i;
    pressed(phases,i);
    studio.dataset.stage=i;
  }
  function state(on){
    running=on;
    play.classList.toggle('playing',on);
    play.title=on?'Pause print':resume&&layer<count?'Resume print':'Play print';
    if(reduced.matches){
      play.classList.toggle('restart',layer===count);
      play.title=layer===count?'Return to first layer':'Advance '+Math.min(10,count-layer)+' layers';
    }
    play.setAttribute('aria-label',play.title);
  }
  function stop(hold=true){
    cancelAnimationFrame(frame);
    manual=true;
    resume=hold;
    state(false);
    if(shape)link();
  }
  function scrub(n){
    stop();
    phase(2);
    render(n);
  }
  function choose(i,ratio){
    id=i;
    shape=shapes[i];
    count=Math.round(shape.mm/pitch);
    view.choose(id,count,flip);
    slide.max=count;
    pressed(buttons,i);
    all('.part-name').forEach(node=>node.textContent=shape.name);
    one('.total').textContent=count;
    studio.dataset.part=shape.id;
    studio.classList.toggle('flipped',flip);
    if(planner) readings();
    else story();
    phase(stage);
    render(ratio*count);
    state(false);
  }

  function run(){
    if(running){stop();return}
    if(reduced.matches){
      scrub(layer===count ? 1 : layer+10);
      return;
    }
    manual=true;
    const from=resume && layer<count ? layer : 0;
    phase(2);
    state(true);
    const start=performance.now();
    function step(now){
      if(!running)return;
      const position=from+Math.max(0,now-start)*count/7500;
      render(position, reduced.matches ? 0 : (position/count*5)%1);
      if(layer===count){
        stop(false);
        if(!planner){
          phase(3);
          render(count);
        }
      }
      else frame=requestAnimationFrame(step);
    }
    frame=requestAnimationFrame(step);
  }

  // A radial section through the part shows which surfaces have material
  // beneath them. Draw the same underside on both the planner and home.
  function section(inverted){
    const y=206-shape.mm*4;
    const h=shape.mm*4, lip=shape.lip*4;
    const profiled=()=>{
      if(id===0)return 'M35 0H48V24H120V144H35Z';
      if(id===2)return 'M48 0H62V50Q62 71 80 89H119V120H48Z';
      const edge=Array.from({length:61},(_,j)=>{
        const t=1-j/60, r=.64+.21*Math.sin(t*Math.PI*1.42)-.06*t+.19*t**6;
        return [r*120,j*h/60];
      });
      const outside=edge.map(p=>p.join(' ')).join('L');
      const inside=edge.slice(0,58).reverse().map(([x,z])=>(x-9)+' '+z).join('L');
      return 'M'+outside+'H-1V160H'+(edge[57][0]-9)+'L'+inside+'Z';
    };
    const ribs=id===1?'M-39 0H39V160H-39Z':id===0?'M49 0H120V24H49ZM-49 0H-120V24H-49Z':'M64 0H118V89H81Q64 70 64 50ZM-64 0H-118V89H-81Q-64 70 -64 50Z';
    const outline=profiled();
    const flipY=inverted?'translate(0 '+h+') scale(1 -1)':'';
    const supports=inverted?'<g class="ribs"><path transform="translate(0 '+h+') scale(1 -1)" d="'+ribs+'" fill="url(#ribs)" stroke="#444540" stroke-width=".9"/><path d="M'+(id===1?32:113)+' '+(h-lip/2)+'H150l15 -15h8" stroke="#494b46" fill="none"/><circle cx="'+(id===1?32:113)+'" cy="'+(h-lip/2)+'" r="3" fill="#222320"/><text x="178" y="'+(h-lip/2-11)+'" font-family="monospace" font-size="14" fill="#222320">'+(id===1?'Core':'Ribs')+'</text></g>':'';
    one('.cut').innerHTML=`<svg viewBox="0 0 480 245" role="img" aria-label="${shape.name}, sectional drawing, ${inverted?info[id].region.toLowerCase()+' supported':'self-supporting'}">
      <defs>
      <pattern id="threads" width="8" height="${pitch*15}" patternUnits="userSpaceOnUse">
        <rect width="8" height="5" fill="#ff501c"/><path d="M0 0H8" stroke="#aa2304" stroke-width=".9"/>
      </pattern>
      <pattern id="ribs" width="6" height="8" patternUnits="userSpaceOnUse">
        <rect width="6" height="8" fill="#d4d4ce"/><rect width="3" height="8" fill="#50524d"/>
      </pattern>
      <pattern id="section-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#a4a59e" stroke-width=".65"/></pattern>
      <pattern id="bed-lines" width="7" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V9" stroke="#171815" stroke-width="1.6"/></pattern>
      </defs>
      <path d="M25 16H455V231H25Z" fill="url(#section-grid)"/>
      <path d="M36 206H444V218H36Z" fill="url(#bed-lines)"/><path d="M36 206H444" stroke="#111210" stroke-width="2"/>
      <g stroke="#171815" fill="none" stroke-width="1">
        <path d="M71 206V${y}h38M71 206h38 M66 ${y+6}l10 -12m-10 ${h+12}l10 -12 M240 13V226" stroke-dasharray="5 3"/>
        <path d="M67 ${y+5}l8 -10m-8 ${h+10}l8 -10"/>
      </g>
      <text transform="translate(59 ${y+h/2}) rotate(-90)" font-family="monospace" font-size="14" text-anchor="middle">${shape.mm} mm</text>
      <g transform="translate(240 ${y})">
        ${supports}
        <g class="section-part">
        <g transform="${flipY}" fill="url(#threads)" stroke="#902104" stroke-width="1.1">
          <path d="${outline}"/><path d="${outline}" transform="scale(-1 1)"/>
          ${id===0?'<path d="M97 24V144M-97 24V144M50 24H75V144H50ZM-50 24H-75V144H-50Z" fill="var(--paper)"/>':id===2?'<path d="M87 89H106V120H87ZM-87 89H-106V120H-87Z" fill="var(--paper)"/>':''}
        </g>
        </g>
      </g>
    </svg>`;
    one('.view-name').textContent=(planner?'':' / ')+shape.label[+inverted]+' / Section';
  }

  function readings(){
    const data=info[id];
    orientations.forEach((b,i)=>b.textContent=shape.label[i]);
    pressed(orientations,+flip);
    pressed(pitches,[.1,.2,.3].indexOf(pitch));
    one('.formula').textContent=shape.mm+' mm ÷ '+pitch.toFixed(2)+' mm';
    one('.count').textContent=count;
    one('.support-info').textContent=data[flip?'flipped':'base'];
    one('.support-label').textContent=flip?data.region:'None';
    one('.roughness').textContent=pitch.toFixed(2)+' mm';
    one('.advice').textContent=flip?data.alt:'Turn the part over to see where it would need support and which surfaces could pick up marks.';
    one('#opposite').textContent='Compare '+shape.label[+!flip].toLowerCase();
    one('.finish-text').textContent=pitch===.2?'At 0.20 mm, steps on a slope are twice as tall as at 0.10 mm. The print takes half as many layers.':pitch===.1?'The smallest steps here follow the slope most closely. The nozzle has twice as many layers to trace as at 0.20 mm.':'The steps are most visible here. Each one is three times as tall as at 0.10 mm, so the build needs a third as many layers.';
    const size=100*pitch;
    one('.strands').innerHTML=Array.from({length:Math.round(220/size)},(_,i)=>{
      const y=12+i*size;
      return `<rect x="-10" y="${y}" width="${88+(y-12+size/2)*368/221}" height="${size}" rx="${size*.44}" fill="url(#bead)"/>`;
    }).join('');
    section(flip);
  }

  function story(){
    const data=info[id];
    one('#cleanup-text').textContent=data.flipped;
    one('.check-text').textContent=data.check;
    one('.turn').setAttribute('aria-pressed',flip);
    one('.turn span').textContent=flip?'Flip back':'Flip part';
    one('.turn').setAttribute('aria-label',one('.turn span').textContent+'. '+shape.name+' is '+shape.label[+flip].toLowerCase());
    one('.cleanup figure').classList.remove('removed');
    one('.result-part')?.remove();
    one('#clear').textContent='Remove support';
    one('#clear').setAttribute('aria-pressed','false');
    one('.cut').removeAttribute('aria-hidden');
    section(true);
    // Take the appropriate section through teeth, vessel wall or flange.
    const loops=shape.path([.44,.33,.12][id]);
    const path=loop=>'M'+loop.map(p=>(p.x*225).toFixed(2)+' '+(p.y*225).toFixed(2)).join('L')+'Z';
    const outer=path(loops[0]), holes=loops.slice(1).map(path).join('');
    const lines=d=>[0,1,2,3].map(i=>'<path d="'+d+'" stroke-width="'+(14-i*4)+'" stroke="currentColor"/><path d="'+d+'" stroke-width="'+(12-i*4||.1)+'" stroke="#1c1c1a"/>').join('');
    one('.outer').innerHTML=lines(outer);
    one('.bores').innerHTML=lines(holes);
    one('.lattice').innerHTML=id===1?'<path d="'+holes+'" transform="scale(.93)" stroke="currentColor" stroke-width="2" stroke-dasharray="5 4"/>':'<path d="'+outer+holes+'" fill="url(#weave)" fill-rule="evenodd"/>';
    one('.paths').setAttribute('aria-label',shape.name+' section with '+data.slice.map(pair=>pair[0].toLowerCase()).join(', '));
    all('.key dl>div').forEach((node,i)=>{
      node.querySelector('dt button').textContent=data.slice[i][0];
      node.querySelector('dd').textContent=data.slice[i][1];
    });
  }
  function setup(){
    buttons.forEach((b,i)=>b.addEventListener('click',()=>{stop(false);choose(i,layer?layer/count:.8)}));
    studio.classList.toggle('no-motion',reduced.matches);
    reduced.addEventListener('change',()=>{
      studio.classList.toggle('no-motion',reduced.matches);
      stop();
    });
    play.addEventListener('click',run);
    slide.addEventListener('input',()=>scrub(+slide.value));
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      stop();origin={y:e.clientY,layer};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(origin && canvas.hasPointerCapture(e.pointerId))scrub(origin.layer+(origin.y-e.clientY)*count/(canvas.clientHeight*.58));
    });
    canvas.addEventListener('lostpointercapture',()=>origin=null);
    if(planner){
      const orient=side=>{stop();flip=side;choose(id,1)};
      orientations.forEach((b,i)=>b.addEventListener('click',()=>orient(!!i)));
      one('#opposite').addEventListener('click',()=>orient(!flip));
      pitches.forEach(b=>b.addEventListener('click',()=>{stop();pitch=+b.dataset.mm;choose(id,layer/count)}));
    }else{
      phases.forEach((b,i)=>b.addEventListener('click',()=>{
        stop(false);
        phase(i);
        if(i===2 && !reduced.matches)run();
        else render(i===2?count*.8:count);
      }));
      one('.turn').addEventListener('click',()=>{
        stop(true);
        flip=!flip;
        phase(2);
        choose(id,layer/count || .8);
      });
      one('#clear').addEventListener('click',e=>{
        const removed=one('.cleanup figure').classList.toggle('removed');
        if(removed && !one('.result-part')){
          const result=document.createElement('canvas');
          result.className='result-part';
          result.setAttribute('role','img');
          result.setAttribute('aria-label',shape.name+' after support removal');
          const clean=new LayerView(result,760);
          clean.choose(id,count,true);
          clean.draw(count);
          one('.cut').after(result);
        }
        one('.view-name').textContent=removed?' / Finished part':' / '+shape.label[1]+' / Section';
        one('.cut').setAttribute('aria-hidden',removed);
        one('.result-part').setAttribute('aria-hidden',!removed);
        e.currentTarget.textContent=removed?'Restore support':'Remove support';
        e.currentTarget.setAttribute('aria-pressed',removed);

      });
      window.addEventListener('scroll',()=>{
        if(manual||reduced.matches||window.scrollY>studio.clientHeight)return;
        cancelAnimationFrame(frame);
        frame=requestAnimationFrame(()=>{
          if(!manual)render(count*(.8+.2*clamp(window.scrollY/(studio.clientHeight*.47),1)));
        });
      },{passive:true});
    }
    const start=params.get('layer');
    choose(id,planner && start!==null && Number.isFinite(+start) ? clamp(+start,shapes[id].mm/pitch)*pitch/shapes[id].mm : planner?1:.8);
    studio.classList.add('ready');
  }
  document.addEventListener('DOMContentLoaded',setup);
})();
