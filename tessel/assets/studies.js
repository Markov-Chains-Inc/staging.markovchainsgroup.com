function onChoice(key,change) {
  document.querySelectorAll('[data-'+key+']').forEach(button=>button.addEventListener('click',()=>{
    highlight(button);
    change(Number(button.dataset[key]));
  }));
}

if(page==='process') {
  const preview=document.querySelector('.built');
  newSession();
  preview.setAttribute('data-live','');
  preview.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');
    if (button) play(button);
  });
  onChoice('process',index=>{
    document.querySelector('.comparison').dataset.mode=index;
    newSession();
    preview.innerHTML=phone(config,state,root);
    say(['Sketch','Sketch and screen','Working screen'][index]);
  });
}

if(page==='type') {
  const sample=document.querySelector('.adaptive');
  const bookmark=document.querySelector('#save');
  onChoice('size',index=>{
    sample.style.fontSize=[100,150,200][index]+'%';
    say('Text size '+[100,150,200][index]+' percent');
  });
  bookmark.addEventListener('click',()=>{
    const saved=bookmark.getAttribute('aria-pressed')==='false';
    bookmark.setAttribute('aria-pressed',String(saved));
    bookmark.querySelector('span').textContent=saved?'Saved':'Save';
    document.querySelector('.target').classList.toggle('filled',saved);
    say(saved?'Riverside loop saved':'Riverside loop removed');
  });
}

if(page==='undo') {
  const clock=document.querySelector('.clock-test');
  const panel=document.querySelector('.clock-buttons');
  const status=document.querySelector('.now');
  const period=60000;
  let left,deadline,running;
  function draw() {
    clock.querySelector('.time').textContent=timeText(left);
    clock.querySelector('.remaining').setAttribute('stroke-dasharray',left/period+' 1');
  }
  function update() {
    left=Math.max(0,deadline-Date.now());
    draw();
    if(!left) timer('done');
  }
  function timer(action) {
    const hadFocus=panel.contains(document.activeElement);
    if(running) {
      clearInterval(running);
      running=null;
      left=Math.max(0,deadline-Date.now());
      if(!left && action!=='reset') action='done';
    }
    let label, buttons, index=0;
    switch(action) {
      case 'reset':
      case 'done':
        left=action==='reset'?period:0;
        label=left?'Ready to start':'Session complete';
        buttons=[['start',left?'Start timer':'Start again','play']];
        break;
      case 'start':
      case 'resume':
        if(action==='start') left=period;
        deadline=Date.now()+left;
        running=setInterval(update,150);
        index=1;
        buttons=[['pause','Pause','pause'],['end','End']];
        label='Session running';
        break;
      case 'end':
        buttons=[['undo','Undo','reset'],['start','New session']];
        label='Ended with '+timeText(left)+' left';
        index=2;
        break;
      case 'pause':
      case 'undo':
        label=action==='undo'?'Time restored · paused':'Paused';
        buttons=[['resume','Resume','play'],['end','End']];
        index=1;
    }
    draw();
    panel.innerHTML=buttons.map(([item,title,img],i)=>`<button class="${i?'plain':'primary'}" type="button" data-timer="${item}">${img?icon(img):''}${title}</button>`).join('');
    document.querySelectorAll('.timeline li').forEach((li,i)=>li.classList.toggle('on',i===index));
    status.textContent=label;
    say(label);
    if(hadFocus) panel.querySelector('button').focus({preventScroll:true});
  }
  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button) timer(button.dataset.timer);
  });
  document.querySelector('#reset').addEventListener('click',()=>timer('reset'));
  timer('reset');
}

if(page==='sync') {
  const device=document.querySelectorAll('[data-pack]');
  const receipt=document.querySelectorAll('.receipt li span');
  const bridge=document.querySelector('.bridge');
  let online=true;
  let local=new Set(), server=new Set();
  function sync() {
    if(online) server=new Set(local);
    let pending=0;
    device.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(local.has(i)));
      receipt[i].innerHTML=server.has(i)?icon('check'):'—';
      if(local.has(i)!==server.has(i)) pending++;
    });
    document.querySelector('.receipt p').textContent=server.size+' of 4 packed';
    bridge.classList.toggle('disconnected',!online);
    bridge.querySelector('div').innerHTML=icon(online?'link':'offline');
    bridge.querySelector('p').textContent=online?'Up to date':pending?pending+' waiting':'Offline';
    const message=pending ? 'Only this device knows about '+(pending===1?'one change.':pending+' changes.')+' Go online to sync.' :
      online?'Both copies match. Go offline and check an item.':'Both copies match. Changes will stay on this device until you reconnect.';
    document.querySelector('.report').textContent=message;
    say(message);
  }
  device.forEach((button,i)=>button.addEventListener('click',()=>{
    if(local.has(i)) local.delete(i);
    else local.add(i);
    sync();
  }));
  onChoice('connect',index=>{online=!index; sync()});
  document.querySelector('#reset').addEventListener('click',()=>{
    local.clear();
    document.querySelector('[data-connect="0"]').click();
  });
}
