const menuButton = document.querySelector('.menu');
const menu = document.querySelector('#navigation');
const smallScreen = window.matchMedia('(max-width: 720px)');

function showMenu(open) {
  menuButton.hidden = !smallScreen.matches;
  menuButton.setAttribute('aria-expanded', String(open));
  menu.hidden = smallScreen.matches && !open;
}
showMenu(false);
smallScreen.addEventListener('change', () => showMenu(false));
menuButton.addEventListener('click', () => showMenu(menu.hidden));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && smallScreen.matches && !menu.hidden) {
    showMenu(false);
    menuButton.focus();
  }
});

const root = document.body.dataset.root;
const page = document.body.dataset.page;
const board = document.querySelector('#work') || document.querySelector('.comparison');
const say = message => document.querySelector('#reading').textContent = message;

// Only the idea and design choices travel with a link. App activity stays in this tab.
const params = new URLSearchParams(page==='builder'?location.search:'');
const readNumber = (key, max, fallback) =>
  Array.from({length:max+1},(_,i)=>String(i)).includes(params.get(key)) ? Number(params.get(key)) : fallback;
const config = {
  idea: Object.keys(ideas).includes(params.get('idea')) ? params.get('idea') : 'walk',
  option: readNumber('option',2,1), layout: readNumber('layout',1,0), review: readNumber('review',1,0),
  stage: page==='builder' ? readNumber('step',3,0) : 3
};
let state;
let interval;

function restoreFocus(target) {
  if (target) target.focus({preventScroll:true});
}
function highlight(control) {
  for(const b of control.parentNode.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b===control));
}
function newSession() {
  clearInterval(interval);
  state=session(config.idea,config.option);
}
function render(selector='') {
  if (page==='home') {
    board.classList.toggle("changed",!!selector);
    board.innerHTML=homeBoard(config,state,root);
    document.querySelector('#story').innerHTML=story(config,state,root);
  } else {
    board.innerHTML=builder(config,state,root);
  }
  const query=new URLSearchParams({idea:config.idea,option:config.option,layout:config.layout,review:config.review});
  document.querySelectorAll('[data-build]').forEach(a=>a.href=root+'anatomy/?'+query);
  if(selector) restoreFocus(document.querySelector(selector));
}
function exampleScreens() {
  return document.querySelectorAll('[data-live]');
}
function repaint(selector,live=document.activeElement.closest('[data-live]')||exampleScreens()[0]) {
  for(const screen of exampleScreens()) screen.innerHTML=phone(config,state,root);
  if(page==='home') document.querySelector('.outcome').innerHTML=outcome(config,state,root);
  if (selector) restoreFocus(live.querySelector(selector)||live.querySelector('[data-action]'));
  say(live.querySelector('.app-caption').innerText);
}
function tick() {
  state.ms=Math.max(0,state.until-Date.now());
  for (const live of exampleScreens()) {
    live.querySelector('.time').textContent=timeText(state.ms);
    live.querySelector('.remaining').setAttribute('stroke-dasharray',state.ms/state.total+' 1');
  }
  if (!state.ms) {
    clearInterval(interval);
    state.phase='done';
    repaint(document.activeElement.closest('[data-live]')?'[data-action]':null);
  }
}
function play(button) {
  const {action,item}=button.dataset;
  const {idea,review}=config;
  let focus='[data-action]';
  if (item!==undefined) {
    const index=Number(item);
    if(state.packed.includes(index)) state.packed=state.packed.filter(i=>i!==index);
    else state.packed.push(index);
    state.phase='ready';
    focus='[data-item="'+index+'"]';
  } else if(action==='reset') newSession();
  else if(action==='cancel') state.phase='ready';
  else if(action==='pause') {
    clearInterval(interval);
    state.ms=Math.max(0,state.until-Date.now());
    state.phase=state.ms?'paused':'done';
    focus='[data-action="resume"]';
  } else if(action==='advance') {
    if(++state.progress===3) state.phase='done';
  } else if(idea==='pack'&&state.packed.length<4) {
    state.phase='missing';
    focus='[data-item="'+[0,1,2,3].find(i=>!state.packed.includes(i))+'"]';
  } else if(action==='start'&&review) {
    state.phase='review';
    focus='[data-action="accept"]';
  } else {
    state.phase=idea==='pack'?'done':'active';
    if(idea==='focus') {
      state.until=Date.now()+state.ms;
      interval=setInterval(tick,200);
    }
  }
  repaint(focus,button.closest('[data-live]'));
}
function design(button) {
  const d=button.dataset;
  if(button.closest('[data-live]')) return play(button);
  if (button.matches('[aria-pressed="true"]') && (page==='home'||d.idea===undefined)) return;
  if (d.stage!==undefined) {
    config.stage=Number(d.stage);
    highlight(button);
    board.querySelectorAll('.stage').forEach((f,i)=>f.classList.toggle('selected',config.stage===i));
    return;
  }
  let focus;
  if(d.idea!==undefined||d.restart!==undefined) {
    if(d.idea!==undefined) config.idea=Object.keys(ideas)[Number(d.idea)];
    Object.assign(config,{option:1,review:0,layout:0,stage:page==='home'?3:0});
    focus='[data-idea][aria-pressed="true"]';
  } else if (d.step!==undefined) {
    config.stage=Number(d.step);
    focus='.steps [aria-pressed="true"]';
  } else if(d.resetApp!==undefined) {
    focus='[data-reset-app]';
  } else {
    const choice=['option','layout','review'].find(key=>d[key]!==undefined);
    if (!choice) return;
    config[choice]=Number(d[choice]);
    focus='[data-'+choice+'][aria-pressed="true"]';
  }
  newSession();
  render(focus);
  if(d.step!==undefined && smallScreen.matches) {
    const target=config.stage===3?board.querySelector('.build-art'):board.querySelector('.bench');
    target.scrollIntoView({block:config.stage===3?'center':'start'});
    if(config.stage===3) restoreFocus(target.querySelector('button'));
  }
  say(page==='builder'?board.querySelector('.decision').innerText:ideas[config.idea].name+', '+ideas[config.idea].options[config.option]);
}

if(page==='home'||page==='builder') {
  newSession();
  render();
  document.querySelector('main').addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button) design(button);
  });
}
document.documentElement.classList.add('js');
document.querySelectorAll('main button[disabled]').forEach(button=>button.disabled=false);
