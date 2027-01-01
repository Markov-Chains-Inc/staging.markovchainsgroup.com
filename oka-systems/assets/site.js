(() => {
  const menu=document.querySelector('.menu');
  const nav=document.getElementById('navigation');
  const details=nav.querySelector('details');
  function show(open){
    menu.setAttribute('aria-expanded',String(open));
    nav.classList.toggle('expanded',open);
    if(!open)details.open=false;
  }
  menu.hidden=false;
  menu.addEventListener('click',()=>show(!nav.classList.contains('expanded')));
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(details.open){details.open=false;details.querySelector('summary').focus()}
    else if(nav.classList.contains('expanded')){show(false);menu.focus()}
  });
  for(const event of ['click','focusin'])document.addEventListener(event,e=>{
    if(!details.contains(e.target))details.open=false;
    if(!e.target.closest('.mast'))show(false);
  });
  matchMedia('(max-width: 900px)').addEventListener('change',()=>show(false));
  document.querySelectorAll('[data-viewer]').forEach(viewer=>{
    const model=OkaModel.for(viewer.querySelector('.scene'));
    const layers=viewer.querySelectorAll('[data-layer]');
    const range=viewer.querySelector('.offset input');
    viewer.querySelectorAll('.legend,.offset,.orbit').forEach(el=>el.hidden=false);
    function change(layer){
      model.set({layer});
      layers.forEach(b=>b.setAttribute('aria-pressed',String(layer===b.dataset.layer)));
    }
    layers.forEach(b=>b.onclick=()=>change(model.state.layer===b.dataset.layer?'all':b.dataset.layer));
    viewer.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>model.turn(+b.dataset.turn));
    if(range){
      function separate(smooth){
        change('all');
        model.set({spread:+range.value},smooth);
        range.setAttribute('aria-valuetext',+range.value?range.value+'% separated':'Aligned');
      }
      range.oninput=()=>separate(false);
      viewer.querySelectorAll('[data-spread]').forEach(b=>b.onclick=()=>{range.value=b.dataset.spread;separate(true)});
    }
  });
})();

(() => {
  const $=s=>document.querySelector(s);
  const modelOf=id=>OkaModel.for($('[data-scene="'+id+'"]'));
  const pad=n=>String(n).padStart(2,'0');
  function toggle(group,choose){
    group.hidden=false;
    const buttons=[...group.querySelectorAll('button')];
    buttons.forEach((b,i)=>b.addEventListener('click',()=>{
      buttons.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
      choose(i);
    }));
  }
  const hour=$('#sample-hour');
  if(hour){
    const sim=modelOf('leak');
    hour.hidden=false;
    hour.oninput=()=>{
      const h=+hour.value, time=pad(h)+':00';
      const expected=[4,3,2,2,2,3,6][h], difference=h>0&&h<6?6:0;
      $('#actual').textContent=expected+difference;
      $('#expected').textContent=expected;
      $('#difference').textContent=difference?'+6':'0';
      $('#sample').setAttribute('transform','translate('+h*80+' 0)');
      $('#sample circle').setAttribute('cy',[66,17,26,26,26,17,46][h]);
      hour.setAttribute('aria-valuetext',time+', '+(expected+difference)+' litres per minute, expected '+expected);
      $('.readout').innerHTML='<span>R-06</span> Level 06 · '+time;
      sim.set({hour:h,alert:!!difference});
    };
    hour.oninput();
    toggle($('.comparison .switches'),i=>{
      $('.compare-note').innerHTML=i?'Day 07 · 02:00 <strong>2 L/min · Matches model</strong>':'Day 02 · 02:00 <strong>8 L/min · 6 above expected</strong>';
      modelOf('repaired').set({spread:i?0:55,alert:!i,system:i?'all':'water'},true);
    });
  }

  const book=$('[data-pages]');
  if(book){
    const name=book.dataset.pages, model=modelOf(name);
    const states={
      systems:[
        ['Structure · Level 10',{system:'structure',part:'slab',angle:-47,alert:false}],
        ['Water · Level 06',{system:'water',part:'riser',angle:-22,alert:true}],
        ['Electrical · Level 02',{system:'electrical',part:'panel',angle:20,alert:true}],
        ['Lifts · Level 08',{system:'lifts',part:'lift',angle:-57,alert:true}]],
      maintenance:[
        ['Day 02 · Riser branch',{angle:-19,spread:0,focus:false,alert:true,floor:6}],
        ['Day 03 · Worn seal',{angle:-43,spread:0,focus:true,alert:true,floor:6}],
        ['Day 06 · Seal replaced',{angle:6,spread:20,focus:false,alert:true,floor:6}],
        ['Day 07 · Normal flow',{angle:-19,spread:0,focus:false,alert:false,floor:11}]],
      decisions:[
        ['R-06 · Seal only',{angle:31,focus:false,floor:11}],
        ['R-06 · Full joint',{angle:-32,focus:true,floor:6}]],
      people:[
        ['Manager · Service riser',{angle:-51,system:'water',layer:'all',floor:6,focus:false}],
        ['Resident · Shared building',{angle:26,system:'all',layer:'building',floor:11,focus:false}],
        ['Technician · Connection',{angle:-24,system:'water',layer:'twin',floor:6,focus:true}]]
    };
    const panels=book.querySelectorAll('[data-panel]');
    function swap(i){
      const [title,state]=states[name][i];
      $('.caption').textContent=title;
      panels.forEach((p,j)=>p.hidden=i!==j);
      model.set(state);
    }
    toggle(book.querySelector('.switches'),swap);
    panels.forEach((p,i)=>p.hidden=!!i);
  }

  if($('.account')){
    let joint=false,area=false;
    function split(){
      const total=joint?440:200, share=total*(area?.03:.025);
      $('.share-value').textContent='$'+share.toFixed(2);
      $('#share-note').textContent=area?
        'A 72 m² home has 3% of the total floor area and pays 3% of the $'+total+' bill.':
        'Each of the 40 homes pays one fortieth of the $'+total+' bill.';
      $('.units').classList.toggle('weighted',area);
      modelOf('money').set({pitch:area?61:44,angle:joint?-24:-54});
    }
    toggle($('.bill .switches'),i=>{
      joint=!!i;
      $('#invoice-label').textContent=joint?'New coupling':'Seal replacement';
      const rows=joint?[480,240,200,440,40]:[240,40,160,200,40];
      document.querySelectorAll('.bill dd').forEach((cell,n)=>cell.textContent='$'+rows[n]);
      $('.bill a').href='../decisions/'+(joint?'#coupling':'');
      split();
    });
    toggle($('.allocation .switches'),i=>{area=!!i;split()});
  }
  if(location.hash==='#coupling')$('.switches button:last-child')?.click();
})();
