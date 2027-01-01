'use strict';
const $ = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.add('js');
const menu = $('.menu');
const openMenu = open => menu.setAttribute('aria-expanded', open);
menu.addEventListener('click', () => openMenu(menu.getAttribute('aria-expanded') !== 'true'));
for (const event of ['click', 'focusin']) {
  document.addEventListener(event, e => {
    if (!e.target.closest('header')) openMenu(false);
  });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    openMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:960px)').addEventListener('change', () => openMenu(false));

const machines = {
  lab: { name: 'Lab', cores: 6, ram: 24, hours: 4 },
  studio: { name: 'Studio', cores: 4, ram: 12, hours: 4 },
  office: { name: 'Office', cores: 2, ram: 4, hours: 4 }
};
const keys = Object.keys(machines);
function carry(link, params) {
  const path = link.getAttribute('href').split('?')[0];
  link.setAttribute('href', path + (params ? '?' + new URLSearchParams(params) : ''));
}
const neighbourhood = $('.neighbourhood');
if (neighbourhood) {
  const locations = all('.place');
  const pause = $('.pause-map');
  function visit(key) {
    const machine = machines[key];
    // Two one-hour rounds, two cores and 4 GB per frame in this example.
    const frames = machine && 2 * Math.min(machine.cores / 2, Math.floor(machine.ram / 4));
    neighbourhood.dataset.active = key;
    locations.forEach(el => el.setAttribute('aria-pressed', el.dataset.room === key));
    $('#place-label').textContent = machine ? machine.name + ' shares' : 'Per frame';
    $('#place-value').textContent = machine ? machine.cores + ' cores · ' + machine.ram + ' GB' : '2 cores · 4 GB';
    $('#result-label').textContent = machine ? machine.name + ' returns' : 'Shared across';
    $('#result-value').textContent = machine ? frames + ' frames' : '3 computers';
    carry($('.branches .have-link'), machine ? {machine:key} : null);
    all('[data-carry]').forEach(a => carry(a, machine ? {machine:key} : {side:'need'}));
  }
  locations.forEach(el => {
    el.disabled = false;
    el.addEventListener('click', () => visit(el.dataset.room));
  });
  visit('studio');
  pause.addEventListener('click', () => {
    const stopped = neighbourhood.classList.toggle('paused');
    pause.setAttribute('aria-label', stopped ? 'Resume transfers' : 'Pause transfers');
  });
}

function setupPlayer(el) {
  const frame = $('.frame', el);
  const playback = $('.playback', el);
  const slider = $('input', el);
  let timer;
  let count = 12;
  function show(value) {
    const index = (value + count - 1) % count;
    const a = index / count * 2 * Math.PI;
    frame.style.setProperty('--x', 13 - 8 * Math.cos(a) + '%');
    frame.style.setProperty('--y', 12 - 12 * Math.sin(a) + '%');
    frame.style.setProperty('--r', -9 * Math.cos(a) + 'deg');
    slider.value = index + 1;
    $('output', el).textContent = String(index + 1).padStart(2, '0') + ' / ' + count;
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    playback.classList.remove('playing');
    playback.setAttribute('aria-label','Play animation');
  }
  playback.addEventListener('click', () => {
    if (timer) return stop();
    timer = setInterval(() => show(+slider.value + 1), 180);
    playback.classList.add('playing');
    playback.setAttribute('aria-label','Pause animation');
  });
  slider.addEventListener('input', () => { stop(); show(+slider.value); });
  $('.previous',el).addEventListener('click', () => { stop(); show(+slider.value - 1); });
  $('.following',el).addEventListener('click', () => { stop(); show(+slider.value + 1); });
  reduced.addEventListener('change', stop);
  document.addEventListener('visibilitychange', stop);
  return n => {
    stop();
    count = n;
    slider.max = n;
    show(1);
  };
}
const player = $('.player') && setupPlayer($('.player'));

// Both sides use the same limits and units. Each simulated hour is one scheduling round.
const ranges = {
  frames: [6, 12, 18, 24],
  cores: [1, 2, 4],
  ram: [2, 4, 8, 16],
  shared: [1, 2, 3, 4, 5, 6, 7, 8],
  memory: [2, 4, 8, 12, 16, 24, 32],
  hours: [1, 2, 3, 4, 5, 6, 7, 8]
};
const fields = {shared:'cores', memory:'ram', hours:'hours'};
const isMaker = !!$('.simulator');
const pad = n => String(n).padStart(2, '0');
const plural = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's');
const defaults = {side:'need', machine:'studio', frames:12, cores:2, ram:4};
let job, offers;
function configure(params) {
  job = {...defaults};
  if ($('.comparison')) job.ram = 8;
  offers = structuredClone(machines);
  if (!params) return;
  if (keys.includes(params.get('machine'))) {
    job.machine = params.get('machine');
    job.side = 'have';
  }
  for (const key of Object.keys(ranges)) {
    const value = Number(params.get(key));
    if (ranges[key].includes(value)) change(key, value);
  }
}
function change(key, value) {
  if (fields[key]) offers[job.machine][fields[key]] = value;
  else job[key] = value;
}
function slots(offer) {
  return Math.min(Math.floor(offer.cores / job.cores), Math.floor(offer.ram / job.ram));
}
function drawInputs() {
  const host = offers[job.machine];
  for (const group of all('[data-choice]')) {
    const key = group.dataset.choice;
    for (const button of all('button', group)) {
      button.disabled = false;
      button.setAttribute('aria-pressed', button.dataset.value === String(job[key]));
    }
  }
  for (const stepper of all('[data-setting]')) {
    const key = stepper.dataset.setting;
    const value = fields[key] ? host[fields[key]] : job[key];
    const controls = all('button', stepper);
    controls[0].disabled = value === ranges[key][0];
    controls[1].disabled = value === ranges[key].at(-1);
    $('output', stepper).textContent = value + (key === 'memory' || key === 'ram' ? ' GB' : '');
  }
  if (isMaker) {
    $('.job-pane').hidden = job.side !== 'need';
    $('.host-pane').hidden = job.side !== 'have';
    $('.unit').textContent = (job.side === 'have'
      ? job.frames + ' frames, ' + plural(job.cores, 'core') + ' and ' + job.ram + ' GB each. '
      : '') + 'Each frame takes one simulated hour. Changing a setting starts a new run.';
    return;
  }
  const image = $('.chosen-room');
  if (image) {
    image.src = image.getAttribute('src').replace(/[^/]+\.svg$/, job.machine + '.svg');
    image.alt = 'Computer in the ' + host.name.toLowerCase();
  }
  let query;
  if ($('.comparison')) {
    const spare = host.ram - job.ram;
    $('.verdict strong').textContent = spare > 0 ? 'Yes, with ' + spare + ' GB to spare.'
      : spare === 0 ? 'Yes, an exact fit.' : 'Short by ' + -spare + ' GB.';
    $('.verdict p').textContent = 'The ' + host.name.toLowerCase() + ' offers ' + host.ram + ' GB. This frame needs ' + job.ram + ' GB.';
    query = {machine:job.machine, ram:job.ram};
    all('main a[href*="marketplace/have/"]').forEach(a => carry(a, {machine:job.machine}));
    all('main a[href*="marketplace/need/"]').forEach(a => carry(a, {ram:job.ram}));
  } else if ($('.editor')) {
    const capacity = Object.values(offers).map(slots);
    const parallel = Math.min(job.frames, capacity.reduce((n,s) => n + s, 0));
    const matches = capacity.filter(Boolean).length;
    $('.estimate').textContent = plural(matches, 'machine') + ' could render ' + plural(parallel, 'frame') + ' at once.'
      + (job.frames > parallel * 4 ? ' Four hours would leave ' + plural(job.frames - parallel * 4, 'frame') + ' unfinished.' : '');
    $('.mini-strip').replaceChildren(...sequence(job.frames));
    player(job.frames);
    query = {side:'need', frames:job.frames, cores:job.cores, ram:job.ram};
  } else if ($('.offering')) {
    const hours = host.cores * host.hours;
    const grid = $('.core-grid');
    grid.replaceChildren(...Array.from({length:hours}, () => document.createElement('i')));
    grid.style.setProperty('--columns',host.hours);
    grid.style.setProperty('--cells', Math.min(22, 128 / host.cores) * host.hours + 'px');
    $('.capacity strong').textContent = plural(hours, 'core-hour');
    $('.capacity p').textContent = plural(host.cores,'core') + ' × ' + plural(host.hours,'hour');
    const possible = Math.min(12, slots(host) * host.hours);
    $('.offer-frames').replaceChildren(...sequence(possible));
    $('.contribution figcaption').textContent = 'Example · ' + (possible ? 'Up to ' + possible + ' of 12 frames in ' + plural(host.hours,'hour') :
      host.cores < 2 ? 'One core short of a frame' : 'Each frame needs 4 GB');
    query = {machine:job.machine, shared:host.cores, memory:host.ram, hours:host.hours};
  }
  if (query) {
    carry($('[data-example]'),query);
    all('nav .maker-link').forEach(a => carry(a,query));
  }
}
function sequence(n) {
  return Array.from({length:n}, (_,i) => {
    const frame = document.createElement('span');
    frame.className = 'frame';
    const a = i / n * Math.PI * 2;
    frame.style.cssText = '--x:'+(13-8*Math.cos(a))+'%;--y:'+(12-12*Math.sin(a))+'%;--r:'+(-9*Math.cos(a))+'deg';
    const plane = new Image();
    plane.alt = '';
    plane.src = (isMaker ? '../' : '../../') + 'assets/plane.svg';
    frame.append(plane);
    return frame;
  });
}
function edit(key, value) {
  change(key,value);
  drawInputs();
  if (isMaker) {
    if (key === 'side' || key === 'machine') highlight();
    else restart();
  }
}
for (const group of all('[data-choice]')) {
  group.addEventListener('click', event => {
    const control = event.target.closest('[data-value]');
    if (control) edit(group.dataset.choice, group.dataset.choice === 'ram' ? +control.dataset.value : control.dataset.value);
  });
}
for (const stepper of all('[data-setting]')) {
  const key = stepper.dataset.setting;
  all('button',stepper).forEach((button,i) => {
    button.addEventListener('click', () => {
      const value = fields[key] ? offers[job.machine][fields[key]] : job[key];
      edit(key,ranges[key][ranges[key].indexOf(value) + (i ? 1 : -1)]);
    });
  });
}

// One frame can be waiting, assigned, or returned. Lost work goes to the front
// of the next queue. A returned frame never needs to be rendered again.
let queue, returned, offline, rounds, current, elapsed, running, started, tick, inspected;
const duration = 5500;
const empty = () => Object.fromEntries(keys.map(key => [key, []]));
const numbers = tasks => tasks.map(pad).join(', ');
const assigned = round => Object.values(round.work).flat();
function allocate(hour, waiting) {
  const round = {work:empty(), lost:empty()};
  for (const key of keys) {
    const host = offers[key];
    if (!offline.has(key) && hour < host.hours) round.work[key] = waiting.splice(0,slots(host));
  }
  return round;
}
function forecast() {
  const waiting = [...queue];
  let next = current;
  const plan = [];
  while (assigned(next).length || Object.values(next.lost).flat().length) {
    plan.push(next);
    if (!waiting.length) break;
    next = allocate(rounds.length + plan.length, waiting);
  }
  return {plan, missing:waiting.length};
}
function highlight() {
  for (const row of all('.device')) row.classList.toggle('selected', job.side === 'have' && row.dataset.host === job.machine);
}
function restart() {
  pauseJob();
  elapsed = 0;
  inspected = null;
  started = false;
  offline = new Set();
  queue = Array.from({length:job.frames},(_,i) => i+1);
  returned = new Set();
  rounds = [];
  current = allocate(0,queue);
  player(job.frames);
  const film = sequence(job.frames).map((frame,i) => {
    const cell = document.createElement('button');
    const label = document.createElement('b');
    label.textContent = pad(i+1);
    cell.append(frame,label);
    cell.addEventListener('click', () => {
      inspected = inspected === i+1 ? null : i+1;
      drawRun();
    });
    return cell;
  });
  $('.reel').replaceChildren(...film);
  drawRun();
}
function pauseJob() {
  clearInterval(tick);
  running = false;
}
function startJob() {
  started = true;
  running = true;
  let last = performance.now();
  tick = setInterval(() => {
    const now = performance.now();
    elapsed += now-last;
    last = now;
    if (elapsed >= duration) advance();
    else progress();
  }, 80);
  drawRun();
}
function progress() {
  $('.clock div').style.width = (returned.size === job.frames ? 100 : elapsed / duration * 100) + '%';
}
function advance() {
  started = true;
  elapsed = 0;
  assigned(current).forEach(i => returned.add(i));
  rounds.push(current);
  current = allocate(rounds.length,queue);
  if (!assigned(current).length) pauseJob();
  drawRun();
}
function switchMachine(key) {
  pauseJob();
  const name = offers[key].name;
  let message;
  if (offline.delete(key)) {
    message = name + ' reconnected. ';
  } else {
    offline.add(key);
    const interrupted = current.work[key];
    message = name + ' disconnected. ';
    if (started && interrupted.length) {
      inspected = interrupted[0];
      current.lost[key] = interrupted;
      current.work[key] = [];
      queue.unshift(...interrupted);
      message += (interrupted.length > 1 ? 'Frames ' : 'Frame ') + numbers(interrupted) + ' went back to the queue. ';
    }
  }
  // Before a round starts all machines can be rematched immediately. During
  // an hour, other computers keep their assignments until the next boundary.
  if (!started || (!elapsed && !Object.values(current.lost).flat().length)) {
    queue = [...assigned(current),...queue];
    current = allocate(rounds.length, queue);
  }
  drawRun(message);
}
function renderHistory(plan,missing) {
  const rows = [...rounds,...plan];
  $('.history-intro').textContent = returned.size === job.frames
    ? 'All ' + job.frames + ' frames came back in ' + plural(rounds.length,'simulated hour') + '.'
    : rows.length ? (missing ? plural(missing,'frame') + ' would still need another offer.' :
      'With these machines, the last frame would return at the end of hour ' + rows.length + '.')
    : 'No work is scheduled. Reconnect a machine or adjust the limits.';
  $('table').hidden = !rows.length;
  const table = $('tbody');
  table.replaceChildren();
  rows.forEach((round, i) => {
    const tr = document.createElement('tr');
    tr.className = i < rounds.length ? 'done' : i === rounds.length ? 'live' : 'future';
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = i + 1;
    tr.append(label);
    for (const key of keys) {
      const td = document.createElement('td');
      if (round.lost[key].length) {
        const lost = document.createElement('s');
        lost.textContent = numbers(round.lost[key]);
        td.append(lost);
        td.setAttribute('aria-label','Interrupted frames ' + lost.textContent);
      } else td.textContent = numbers(round.work[key]) || '—';
      tr.append(td);
    }
    table.append(tr);
  });
  $('.legend').textContent = 'Numbers identify frames.' + (plan.length ? ' Orange marks the current hour.' : '') +
    (rows.some(round => Object.values(round.lost).flat().length) ? ' A crossed-out number means that attempt was interrupted.' : '');
}
function traceFrame(plan) {
  if (!inspected) return 'Select a frame to follow it.';
  const events = [];
  let found = false;
  [...rounds, ...plan].forEach((round, i) => {
    for (const key of keys) {
      const where = offers[key].name;
      if (round.lost[key].includes(inspected)) events.push(where + ' interrupted in hour ' + (i+1));
      if (!round.work[key].includes(inspected)) continue;
      found = true;
      const state = i < rounds.length ? ' returned it in hour ' :
        running && i === rounds.length ? ' rendering in hour ' : ' scheduled for hour ';
      events.push(where + state + (i+1));
    }
  });
  if (!found) events.push('Waiting for capacity');
  return 'Frame ' + pad(inspected) + ' · ' + events.join(' → ');
}
function drawRun(notice = '') {
  const done = returned.size === job.frames;
  const active = assigned(current);
  const lost = Object.values(current.lost).flat();
  const blocked = !done && !active.length && !lost.length;
  const {plan,missing} = forecast();
  const hour = rounds.length + 1;
  const hostRows = all('.device');
  highlight();
  hostRows.forEach(row => {
    const key = row.dataset.host;
    const host = offers[key];
    const left = host.hours - rounds.length;
    const down = offline.has(key);
    const tasks = current.work[key];
    row.classList.toggle('offline', !done && (down || left <= 0 || !slots(host)));
    $('.device-meta span',row).textContent = plural(host.cores,'core') + ' · ' + host.ram + ' GB · ' + host.hours + ' h';
    const contribution = rounds.reduce((sum,r) => sum+r.work[key].length,0);
    $('.assigned',row).textContent = done ? plural(contribution,'frame') + ' returned' :
      left <= 0 ? 'Time up' : down ? 'Offline' : host.cores < job.cores ? 'Too few cores' :
      host.ram < job.ram ? 'Too little RAM' : tasks.length ? numbers(tasks) : 'Idle';
    const cut = $('.cut',row);
    cut.disabled = done || left <= 0;
    cut.textContent = down ? 'Reconnect' : 'Disconnect';
    cut.setAttribute('aria-label',cut.textContent + ' ' + host.name);
  });
  all('.reel>button').forEach((cell,i) => {
    const returnedFrame = returned.has(i+1);
    const busy = active.includes(i+1);
    cell.className = returnedFrame ? 'returned' : busy ? 'assigned-frame' : '';
    cell.setAttribute('aria-pressed', inspected === i+1);
    cell.setAttribute('aria-label', 'Frame ' + (i+1) + (returnedFrame ? ' returned' : busy ? ' assigned' : ' waiting'));
  });
  $('.trace').textContent = traceFrame(plan);
  $('#phase').textContent = done ? 'Job returned' : blocked ? 'Waiting for capacity' :
    !started ? 'Frames matched' : (running ? 'Running' : 'Paused') + ' · Hour ' + hour;
  $('#total').textContent = returned.size + ' / ' + job.frames + ' returned';
  const run = $('.run');
  run.classList.toggle('playing',running);
  $('span',run).textContent = done ? 'Run again' : running ? 'Pause' : started ? 'Resume' : 'Run job';
  run.disabled = blocked;
  $('.step').disabled = blocked || done;
  progress();
  let status;
  if (done) status = 'All ' + job.frames + ' frames returned in ' + plural(rounds.length,'simulated hour') + '. Play the sequence below.';
  else if (blocked) status = plural(queue.length,'frame') + ' left. Reconnect an available machine or change the job or machine limits to start over.';
  else if (missing) status = 'At these limits, ' + missing + ' of ' + job.frames + ' frames would be left unfinished. Try more hours or a smaller job.';
  else if (started) status = returned.size + ' returned. ' + active.length + ' assigned this hour, ' + queue.length + ' queued. ' + (running ? 'Disconnect a machine to interrupt its work.' : 'Resume or step one hour.');
  else status = plural(active.length,'frame') + ' assigned in orange. The job would take ' + plural(plan.length,'simulated hour') + '.';
  $('.message').textContent = notice + status;
  $('.receipt').hidden = !done;
  if (done) {
    const retries = rounds.reduce((count,r) => count + Object.values(r.lost).flat().length, 0);
    $('.receipt p').textContent = retries
      ? 'The job took ' + plural(retries, 'extra attempt') + '. Each frame appears just once in the finished sequence. Select a frame above to check its path.'
      : 'The computers returned separate files. Putting them in frame order gives the animator one continuous shot.';
  }
  renderHistory(plan,missing);
}
if ($('[data-choice], [data-setting]')) {
  configure(new URLSearchParams(location.search));
  drawInputs();
}
if (isMaker) {
  restart();
  $('.run').addEventListener('click', () => {
    if (running) { pauseJob(); drawRun(); return; }
    if (returned.size === job.frames) restart();
    startJob();
  });
  $('.step').addEventListener('click', () => { pauseJob(); advance(); });
  $('.restart').addEventListener('click', restart);
  $('.reset').addEventListener('click', () => { configure(); drawInputs(); restart(); });
  all('.cut').forEach(button => button.addEventListener('click', () => switchMachine(button.closest('.device').dataset.host)));
  document.addEventListener('visibilitychange', () => {
    if (running && document.hidden) { pauseJob(); drawRun(); }
  });
}
