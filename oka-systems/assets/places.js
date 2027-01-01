(() => {
  'use strict';
  const explorer=document.querySelector('.explorer');
  const campus=document.querySelector('.campus');
  const root=explorer||campus;
  const scene=root.querySelector('.scene');
  const model=OkaModel.for(scene);
  const pressed=(selector,match)=>root.querySelectorAll(selector).forEach(el=>el.setAttribute('aria-pressed',String(match(el))));
  const range=root.querySelector('.offset input');
  function register(layer,offset){
    pressed('[data-layer]',el=>el.dataset.layer===layer);
    range.value=offset;
    range.setAttribute('aria-valuetext',offset?offset+'% separated':'Aligned');
    return {layer,spread:offset};
  }
  if(explorer){
    const list=root.querySelector('.places-list');
    const profiles=root.querySelectorAll('[data-profile]');
    list.hidden=false;
    function select(slug){
      const layer=model.state.layer,offset=model.state.spread;
      if(slug!==model.slug) model.property(slug);
      model.set(register(layer,offset));
      pressed('[data-place]',b=>b.dataset.place===slug);
      profiles.forEach(p=>p.hidden=p.dataset.profile!==slug);
    }
    list.addEventListener('click',e=>{
      const b=e.target.closest('[data-place]');
      if(b)select(b.dataset.place);
    });
    select('california');
    return;
  }

  const parts=OkaWork.california.parts;
  const picker=document.querySelector('#campus-part');
  const scope=root.querySelector('.site-zoom');
  const block=root.querySelector('.status-block');
  const accounts={gardens:'Homes and shops',bays:'Homes and shops',retail:'Shops only',residential:'Homes only'};
  for(const [id,part] of Object.entries(parts))picker.add(new Option(part.name+' · '+part.code,id));
  scope.hidden=picker.parentElement.hidden=false;
  function distance(name,smooth=false){
    const id=picker.value,part=parts[id];
    pressed('[data-scope]',b=>b.dataset.scope===name);
    const site=name==='site',building=name==='building';
    const state={...register('all',0),focus:site?false:building?'building':true,
      system:site||building?'all':part.system,floor:site||building?6:part.floor,
      part:id,alert:!!part.excess(part.hour)};
    model.set(state,smooth);
  }
  function inspect(){
    const id=picker.value,o=parts[id];
    const expected=o.expected(o.hour),diff=o.excess(o.hour);
    const status=o.review?'For approval':o.priority?o.priority+' priority':'Planned service';
    block.querySelector('h2').textContent=o.place;
    block.querySelector('.site-code').textContent=o.code+' · '+status;
    block.querySelector('p').textContent=o.note;
    const [actual,target,payer]=block.querySelectorAll('dd');
    actual.textContent=Number((expected+diff).toFixed(1))+' '+o.unit;
    actual.classList.toggle('above',!!diff);
    target.textContent=expected+' '+o.unit;
    payer.textContent=accounts[o.allocation];
    block.querySelector('a').href='../../twin/#california-'+id;
    distance('site');
  }
  picker.addEventListener('change',inspect);
  scope.querySelectorAll('button').forEach(button=>button.onclick=()=>distance(button.dataset.scope,true));
  inspect();
  model.changed=false;
})();
