// The three examples share a phone shell and the same set of design decisions.
const ideas = {
  walk: {
    name: 'Walk planner', icon: 'map', note: 'Find me a walk I can finish in 30 minutes.',
    prompt: 'How much time do you have?', options: ['15 min', '30 min', '45 min'],
    layouts: ['Map first', 'Time first'], action: 'Start walk',
    first: 'See the turns before you set off.', other: 'Check that the route fits your break.',
    review: 'Check the time and distance before starting.',
    help: 'Start the walk and step through the stops on the map. The route is fictional.',
    titles: ['Park loop', 'Riverside loop', 'Two bridges'],
    stops: [['Park gate','The square','East path','Park gate'],['Park gate','North pier','River bend','Park gate'],['Park gate','North bridge','South bridge','Park gate']],
    distance: [1.2, 2.4, 3.6],
    routes: [
      [[161,371],[113,341],[198,199],[254,235],[325,275],[231,413],[161,371]],
      [[161,371],[86,325],[212,123],[317,186],[401,174],[457,294],[423,377],[335,477],[285,448],[260,402],[211,400],[161,371]],
      [[161,371],[84,324],[216,119],[309,176],[491,87],[571,256],[563,374],[500,474],[410,561],[305,484],[161,371]]
    ], points: [[0,2,4,6],[0,4,6,11],[0,4,8,10]]
  },
  focus: {
    name: 'Focus timer', icon: 'clock', note: 'I want to focus on one thing for 25 minutes.',
    prompt: 'How long do you want to focus?', options: ['5 min', '25 min', '45 min'],
    layouts: ['Dial', 'Digits'], action: 'Start focus',
    first: 'Watch the ring shrink as time passes.', other: 'Read the remaining time in large type.',
    review: 'Take a moment to clear your desk before the clock starts.',
    help: 'Start the timer, pause it, then resume or reset it. Keep this page open for the countdown.'
  },
  pack: {
    name: 'Packing list', icon: 'bag', note: 'What do I need to pack for the weekend?',
    prompt: 'Where are you going?', options: ['Beach', 'Weekend', 'Hike'],
    layouts: ['Checklist', 'Progress'], action: 'Finish packing',
    first: 'Keep the items at the top of the screen.', other: 'Put the number of packed items first.',
    review: 'Look over the packed items once more before closing the list.',
    help: 'Check off each item. Try finishing early, then pack the rest and close the list.',
    lists: [['Towel','Sunscreen','Water','Sunglasses'],['T-shirt','Toothbrush','Charger','Socks'],['Water','Rain jacket','Map','Snacks']]
  }
};
const icons = {
  map:'<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  bag:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M9 7V4q0-1 1-1h4q1 0 1 1v3M8 8v12m8-12v12"/>',
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>', back:'<path d="M21 12H4m7-7-7 7 7 7"/>',
  reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  check:'<path d="M4 12l5 5L20 6"/>', tick:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  bookmark:'<path d="M5 4q0-1 1-1h12q1 0 1 1v17l-7-4-7 4Z"/>',
  go:'<path fill="currentColor" d="M3 10L21 3l-7 18-2-9Z"/>',
  play:'<path fill="currentColor" d="M6 4v16l13-8Z"/>', pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  pin:'<path d="M20 10q0 4-8 12Q4 14 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  link:'<path d="M3 9q9-8 18 0M6 13q6-6 12 0m-9 4q3-3 6 0m-3 3v.2"/>',
  offline:'<path d="M3 9q9-8 18 0M6 13q6-6 12 0m-9 4q3-3 6 0m-3 3v.2M3 3l18 18"/>',
  flag:'<path d="M5 21V4c5-5 9 4 15-1v11c-6 5-10-4-15 0"/>'
};
function icon(name) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
}
function choices(key, names, current, label, art = []) {
  return `<div class="choices" role="group" aria-label="${label}">${names.map((name,i) =>
    `<button type="button" data-${key}="${i}" aria-pressed="${current===i}">${art[i]?icon(art[i]):''}${name}</button>`).join('')}</div>`;
}
function picker(current) {
  return choices('idea', Object.values(ideas).map(i=>i.name), Object.keys(ideas).indexOf(current), 'Example idea', ['map','clock','bag']);
}
function paper(idea, root, option=1) {
  const app=ideas[idea];
  const note=app.note.replace(/30 minutes|25 minutes/,parseInt(app.options[option])+' minutes').replace('the weekend',['the beach','the weekend','a hike'][option]);
  return `<div class="paper"><img width="240" height="242" src="${root}assets/note-${idea}${option===1?"":option}.svg" alt="${note}"></div>`;
}
function draft(idea, root, option=1) {
  return `<img class="draft" src="${root}assets/sketch-${idea}${idea==="pack"||option===1?"":option}.svg" width="282" height="360" alt="Hand-drawn ${ideas[idea].name.toLowerCase()} screen with a single main action">`;
}
function diagram(idea, root) {
  return `<img class="flow" src="${root}assets/flow-${idea}.svg" width="321" height="298" alt="Two wireframes connected by the ${ideas[idea].action} action">`;
}
function walkMap(option, progress=0) {
  const {routes, points} = ideas.walk;
  const route=routes[option], stops=points[option];
  const [x,y]=route[stops[progress]];
  const d='M'+route.join('L');
  // Each leg is a separate path so only the newly completed leg draws in.
  const travelled=stops.slice(1,progress+1).map((end,i)=>{
    const leg='M'+route.slice(stops[i],end+1).join('L');
    return `<path class="${i===progress-1?'last-leg':''}" d="${leg}" pathLength="1" stroke="#111" stroke-width="11"/>`;
  }).join('');
  return `<div class="map map-${option}"><svg aria-hidden="true" viewBox="0 0 600 640" preserveAspectRatio="xMidYMid slice">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="${d}" stroke="white" stroke-width="24"/>
      <path class="route" d="${d}" stroke="#0070f3" stroke-width="14"/>
      ${travelled}
    </g>
    ${stops.slice(1,3).map(i=>`<circle cx="${route[i][0]}" cy="${route[i][1]}" r="13" fill="#111" stroke="white" stroke-width="6"/>`).join('')}
    <g transform="translate(${x} ${y})"><circle r="55" fill="#0070f3" opacity=".15"/><circle r="23" fill="#0070f3" stroke="white" stroke-width="8"/></g>
    <g transform="translate(${route[stops[1]].join(' ')})"><path fill="#111" stroke="white" stroke-width="4" d="M0 0Q-32 -32 -32 -52a32 32 0 1 1 64 0Q32 -32 0 0Z"/><circle cy="-52" r="11" fill="white"/></g>
  </svg></div>`;
}
function timeText(ms) {
  const s=Math.ceil(ms/1000);
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function dial(ms, total, digital=false) {
  const marks=Array.from({length:60},(_,i)=>`<path transform="rotate(${6*i} 120 120)" d="M120 26v${i%5?5:11}" stroke="${i%5?'#ccc':'#111'}" stroke-width="${i%5?1.4:2}"/>`).join('');
  return `<div class="dial ${digital?'digital':''}"><svg aria-hidden="true" viewBox="0 0 240 240" fill="none">
     ${marks}<circle cx="120" cy="120" r="109" stroke="#ededed" stroke-width="9"/>
     <circle class="remaining" cx="120" cy="120" r="109" pathLength="1" stroke-dasharray="${ms/total} 1" stroke="#0070f3" stroke-width="9" transform="rotate(-90 120 120)"/>
     </svg><span class="time" role="timer">${timeText(ms)}</span></div>`;
}
function checkList(items, checked, attr='item') {
  return '<div class="checklist">'+items.map((item,i)=>`<button type="button" data-${attr}="${i}" aria-pressed="${checked.includes(i)}"><span>${icon('check')}</span>${item}</button>`).join('')+'</div>';
}
function shell(inner, extra='') {
  return `<div class="device ${extra}"><div class="screen">
    <div class="statusbar" aria-hidden="true"><span>9:41</span><i></i><svg viewBox="0 0 46 12"><path d="M0 10V8h2v2zm3 0V6h2v4zm3 0V4h2v6zm3 0V2h2v8zM14 4q6-6 13 0l-1 1q-6-4-11 0zm2 2q5-4 9 0l-1 1q-3-2-7 0zm2 2q2-2 5 0l-2.5 2.5Z"/><rect x="30" y="2" rx="2" width="14" height="8" stroke="currentColor" fill="none"/><rect x="31.5" y="3.5" width="11" height="5" rx=".5"/><path d="M45 4h1v4h-1z"/></svg></div>
    ${inner}</div></div>`;
}
function session(idea,option) {
  const total = idea==='focus'?parseInt(ideas.focus.options[option])*60000:0;
  return {phase:'ready', progress:0, packed:[], total, ms:total};
}
function appButton(action,label,symbol,alt=false) {
  return `<button type="button" data-action="${action}" class="app-action${alt?' secondary':''}">${symbol?icon(symbol):''}${label}</button>`;
}
function phone(config, state, root) {
  const {idea, option, layout} = config;
  const app=ideas[idea], {progress,phase,ms,total,packed}=state;
  const done=phase==='done', review=phase==='review';
  let picture, title, summary, buttons;
  if(idea==='walk') {
    const distance=app.distance[option];
    picture=walkMap(option,progress);
    title=done?'Walk complete':phase==='active'?app.stops[option][progress]:app.titles[option];
    summary=phase==='active'? `Stop ${progress+1} of 4 · ${(distance*(3-progress)/3).toFixed(1)} km left` : app.options[option]+' <span>·</span> '+distance+' km';
    buttons=phase==='active'?appButton('advance',progress===2?'Finish walk':'Next stop',progress===2?'flag':'arrow'):appButton('start',app.action,'go');
  }
  if(idea==='focus') {
    picture=dial(ms,total,layout);
    title=done?'Time’s up':phase==='active'?'Focusing':phase==='paused'?'Paused':'Focus';
    summary=app.options[option]+' session';
    buttons=phase==='active'?appButton('pause','Pause','pause'):phase==='paused'?appButton('reset','Reset','',true)+appButton('resume','Resume','play'):appButton('start',app.action,'play');
  }
  if(idea==='pack') {
    picture=review||done?`<img src="${root}assets/bag.svg" width="370" height="268" alt="">`:'';
    title=done?'Ready to go':app.options[option];
    summary=phase==='missing'?(4-packed.length)+' left to pack':packed.length+' of 4 packed';
    if(!review&&!done) picture=checkList(app.lists[option],packed);
    buttons=appButton('start',app.action,'check');
  }
  if (done) buttons=appButton('reset','Start over','reset');
  if (review) {
    title={walk:'Start this walk?',focus:'Ready to focus?',pack:'All packed?'}[idea];
    if (idea==='pack') picture+='<p>'+app.lists[option].join(' · ')+'</p>';
    buttons=appButton('cancel','Back','',true)+appButton('accept',idea==='pack'?'Finish':'Start','check');
  }
  return shell(`<div class="app ${idea} ${layout?'alternate':''} ${phase}">
    <div class="app-art">${picture}</div>
    <div class="app-caption"><strong>${title}</strong><div>${summary}</div></div>
    <div class="app-actions">${buttons}</div>
    </div>`);
}
