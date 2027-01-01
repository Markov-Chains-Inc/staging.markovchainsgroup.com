(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const menu = one('.toggle');
  const header = one('.mast');
  function toggleMenu(show) {
    menu.setAttribute('aria-expanded', String(show));
    header.classList.toggle('expanded', show);
  }
  menu.addEventListener('click', () => toggleMenu(!header.classList.contains('expanded')));
  header.classList.add('enhanced');
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && header.classList.contains('expanded')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!header.contains(e.target) && header.classList.contains('expanded')) toggleMenu(false);
  });
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) toggleMenu(false);
  });

  const drawing = one('.paths-grid');
  if (drawing) {
    const keys=all('dt', drawing).map((term, index) => {
      const button=document.createElement('button');
      button.textContent=term.textContent;
      term.replaceChildren(button);
      button.addEventListener('click', () => highlight(index));
      return button;
    });
    function highlight(index) {
      drawing.dataset.path=String(index);
      keys.forEach((button,i) => button.setAttribute('aria-pressed',String(i===index)));
    }
    highlight(0);
  }

  const options=one('.thickness');
  if (options) {
    const heights=all('button', options);
    function slice(button) {
      const mm=button.dataset.mm;
      const pitch=Number(mm)*100;
      // Take the width of a quadratic arch at each layer midpoint.
      const half=y => 260*Math.sqrt(Math.min(135,y)/135);
      const steps=[];
      for(let y=0;y<240;y+=pitch) {
        const left=260-half(y+pitch/2);
        steps.push([left,y+40],[left,y+40+pitch]);
      }
      const right=steps.slice().reverse().map(([x,y]) => [520-x,y]);
      const polygon=[...steps,...right];
      one('#terrace').setAttribute('d','M'+polygon.map(p=>p.join(' ')).join('L')+'Z');
      one('#layer-lines').setAttribute('height',pitch);
      one('#layer-lines rect').setAttribute('height',pitch-1.5);
      heights.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      one('.result strong').textContent=Math.round(30/Number(mm));
      one('.result span').textContent='30 mm ÷ '+mm+' mm';
    }
    options.classList.add('enhanced');
    heights.forEach(button=>button.addEventListener('click',()=>slice(button)));
    slice(heights[1]);
  }
  document.body.classList.add("active");
})();

// Additional bench checks on the detail pages.
(() => {
  const one=s=>document.querySelector(s);
  const all=s=>Array.from(document.querySelectorAll(s));
  const link=one('#slice-link');
  if(link){
    function forward(){
      link.setAttribute('href','../../planner/?part=flange&pitch='+one('.thickness [aria-pressed=true]').dataset.mm);
    }
    forward();
    one('.thickness').addEventListener('click',forward);
  }
  const diameter=one('#hole-size');
  if(diameter){
    function fit(){
      const n=Number(diameter.value), value=(n/10).toFixed(1)+' mm';
      one('#diameter').textContent=value;
      diameter.setAttribute('aria-valuetext',value);
      one('#bore').setAttribute('r',96+(n-80)*5.5);
      one('.fit-result').textContent=n===80?'Both diameters are 8.0 mm. There is no nominal clearance for a sliding fit.':'An '+value+' hole leaves '+Number(((n-80)/20).toFixed(2))+' mm on each side of a centred 8.0 mm pin.';
    }
    diameter.addEventListener('input',fit);fit();
  }
  function group(selector,change){
    const controls=all(selector);
    controls.forEach((button,i)=>button.addEventListener('click',()=>{
      controls.forEach(b=>b.setAttribute('aria-pressed',b===button));
      change(i);
    }));
  }
  group('.gap .options button',i=>{
    const width=[96,88,62][i], height=[28,48,60][i];
    all('.tracks rect').forEach((line,k)=>{
      line.setAttribute('width',width);
      line.setAttribute('height',height);
      line.setAttribute('x',64+88*k-width/2);
      line.setAttribute('y',221-height);
      line.setAttribute('rx',height/2);
    });
    one('.gap-nozzle').style.transform='translateY('+[20,0,-29][i]+'px)';
    one('.gap-reading').textContent=[
      'The nozzle presses too hard. Plastic can push up along the sides of each line and leave ridges.',
      'The lines flatten enough to meet. A continuous first layer helps the base stay in contact with the bed.',
      'Round strands leave gaps. With little contact against the bed, a corner can lift and spoil the mounting face.'
    ][i];
  });
  group('.flex-test .options button',i=>{
    const y=[130,177,257][i], x=[496,486,446][i];
    all('.sample-strip path').forEach(p=>p.setAttribute('d','M72 100H140Q300 100 '+x+' '+y));
    one('.load-arrow').style.transform='translate('+(x-486)+'px,'+(y-177)+'px)';
    one('.bend').textContent=[
      'PLA tends to resist bending. That can help when checking the spacing of two holes in a rigid part.',
      'PETG can suit a clip that bends slightly as it snaps into place. Test repeated flexing at the root of the clip.',
      'TPU can bend much further. For a soft grip, try the wall thickness that gives the right amount of squeeze.'
    ][i];
  });
  const pin=one('#insert');
  if(pin)pin.addEventListener('click',()=>{
    const seated=one('.assembly').classList.toggle('inserted');
    pin.setAttribute('aria-pressed',seated);
    pin.textContent=seated?'Withdraw pin':'Insert pin';
    one('#alignment').textContent=seated?'Pin seated':'Pin alignment';
  });
  const split=one('#split');
  if(split){
    const compare=()=>{
      one('.reveal').style.setProperty('--portion',split.value+'%');
      split.setAttribute('aria-valuetext',split.value+'% model, '+(100-split.value)+'% print');
    };
    split.addEventListener('input',compare);
    compare();
  }
})();
