// Each event records the change to the commitment and the actual payment.
// Sum the prefix of the list so scrubbing works equally well in reverse.
(() => {
  const events=[
    [1,'','Opening balance','The building starts with $2,000 for shared work. Forty homes share actual payments equally.'],
    [2,'riser','High night flow','Flow on the level six riser reaches 8 L/min at 02:00. The manager requests an inspection.'],
    [3,'riser','Worn seal','The technician confirms the seal is worn. The coupling is sound. A second issue opens for slow lift doors.'],
    [4,'riser','Seal approved','The board approves a seal up to $240. The manager sets the money aside and books day 6.',240],
    [5,'lift','Lift repair approved','The board approves $180 to replace one worn roller on the level eight doors.',180],
    [6,'riser','Seal fitted','The technician replaces the seal. The manager waits for the next night’s readings.'],
    [7,'riser','Flow verified','At 02:00 the riser reads 2 L/min again. The manager pays $200 and releases the remaining $40.',-240,200],
    [8,'lift','Lift checked','After a roller replacement, the doors open in four seconds. The manager pays $160 and releases $20.',-180,160],
    [12,'pump','Pump service','Pressure is steady. A planned inspection of the booster pump finds wear on one belt.'],
    [14,'pump','Belt approved','The board approves up to $160 to fit a new belt.',160],
    [17,'pump','Pressure checked','A technician checks the pump after fitting the belt. Pressure holds and the manager pays $140.',-160,140],
    [20,'slab','Balcony check','Sealant has started to lift along the slab edge on level ten. The joint width is stable.'],
    [22,'slab','Patch approved','The board authorises a local repair up to $200. The visit is booked for day 24.',200],
    [25,'slab','Joint sealed','The patch passes inspection. A $160 payment leaves $1,340 available.',-200,160],
    [30,'panel','Handover','The lighting timer still needs a decision. Its proposed $180 limit carries into next month. No money has been committed.']
  ];
  const parts={
    riser:['R-06','Level 06','water',-28,2],lift:['L-08','Level 08','lifts',31,8],
    pump:['P-01','Lobby','water',-13,10],slab:['S-10','Level 10','structure',-46,14],
    panel:['E-02','Level 02','electrical',18,1],'':['Building','40 homes','all',-39,12]
  };
  const $=s=>document.querySelector(s), slider=$('#day'),model=OkaModel.for($('.calendar .scene'));
  const pad=n=>String(n).padStart(2,'0'), money=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:n%1?2:0});
  const jump=$('.jump');
  jump.hidden=$('.track').hidden=false;
  const buttons=events.map(([day,,title])=>{
    const b=document.createElement('button');
    b.innerHTML='<span>'+pad(day)+'</span>'+title;
    b.setAttribute('aria-label','Day '+day+', '+title);
    b.onclick=()=>{
      show(day);
      if(matchMedia('(max-width:970px)').matches){
        slider.focus({preventScroll:true});
        $('.track').scrollIntoView({block:'start'});
      }
    };
    jump.append(b);
    return b;
  });
  const arrows=document.querySelectorAll('[data-step]');
  function show(day){
    slider.value=day;
    slider.setAttribute('aria-valuetext','Day '+day);
    $('.advance output').textContent='Day '+pad(day);
    arrows[0].disabled=day===1;
    arrows[1].disabled=day===30;
    let index=0,held=0,paid=0;
    events.forEach(([start,,,,reserve=0,bill=0],i)=>{
      if(day>=start){index=i;held+=reserve;paid+=bill}
    });
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    const active=buttons[index];
    if(jump.scrollHeight>jump.clientHeight){
      const top=active.offsetTop-jump.scrollTop;
      if(top<0)jump.scrollTop=active.offsetTop;
      else if(top+active.offsetHeight>jump.clientHeight)
        jump.scrollTop=active.offsetTop+active.offsetHeight-jump.clientHeight;
    }
    const [date,id,title,text]=events[index], [code,where,system,angle,hour]=parts[id];
    $('.caption').textContent=code+' · '+where;
    $('.log-entry h2').textContent=title;
    $('.log-entry p').textContent=text;
    $('.log-entry .stamp span').textContent=(day>date?'Last change · ':'')+'Day '+pad(date);
    $('.log-entry .stamp span+span').textContent=code;
    const balance=[2000,held,paid,2000-held-paid,paid/40];
    document.querySelectorAll('.daily dd').forEach((el,i)=>el.textContent=money(balance[i]));
    $('.daily a').href='../twin/'+(id?'#'+id:'');
    $('.daily a').textContent=id?'Open '+code+' in the workspace':'Open the workspace';
    const alert=id==='riser'&&day<7||id==='lift'&&day<8||id==='panel';
    model.set({system,angle,hour,part:id,spread:alert?30:0,alert,floor:id==='pump'?1:id==='panel'?2:11});
  }
  slider.oninput=()=>show(+slider.value);
  arrows.forEach(b=>b.onclick=()=>show(+slider.value+Number(b.dataset.step)));
  show(({report:2,approval:4,repair:6,payment:7,trap:4,stairs:8,courtyard:20})[location.hash.slice(1)]||2);
})();
