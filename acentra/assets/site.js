'use strict';

const one = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const menu = one('.menu');
const setOpen = open => {
  menu.setAttribute('aria-expanded', String(open));
  menu.firstElementChild.textContent = open ? 'Close' : 'Menu';
};
menu.hidden = false;
menu.addEventListener('click', () => setOpen(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setOpen(false);
    menu.focus();
  }
});
matchMedia('(max-width: 760px)').addEventListener('change', () => setOpen(false));

// One example model across the map, simulator and individual routing decisions.
// An order lists the compatible builds, most preferred first.
const jobs = [
  {name: 'Training', need: 32, order: [0, 2], task: 'Train a new model from examples.'},
  {name: 'Inference', need: 6, order: [1, 0, 2, 3], task: 'Generate a reply to a request.'},
  {name: 'Fine-tuning', need: 8, order: [2, 0, 1], task: 'Adapt a model to a specific task.'},
  {name: 'Batch scoring', need: 12, order: [3, 2, 0], task: 'Score a set of records independently.'}
];
const machines = [
  {name: 'Cloud GPU', memory: 48, local: false, art: 'cloud', color: 'blue'},
  {name: 'AI accelerator', memory: 24, local: false, art: 'accelerator', color: 'red'},
  {name: 'On-site GPU', memory: 40, local: true, art: 'gpu', color: 'green'},
  {name: 'CPU cluster', memory: 16, local: true, art: 'cluster', color: 'yellow'}
];
const defaults = () => ({mix: [1, 1, 1, 1], off: [], local: false, job: 0});
function readSettings() {
  const q = new URLSearchParams(location.search);
  const state = defaults();
  if (/^[0-3]$/.test(q.get('job'))) state.job = Number(q.get('job'));
  state.off = machines.map((_, i) => i).filter(i => q.get('off')?.includes(i));
  if (one('.sim')) {
    if (/^[0-4]{4}$/.test(q.get('mix'))) state.mix = [...q.get('mix')].map(Number);
    state.local = q.get('local') === '1';
  }
  return state;
}
function query({mix, off, local, job}) {
  const q = new URLSearchParams();
  if (mix.join('') !== '1111') q.set('mix', mix.join(''));
  if (off.length) q.set('off', off.join(''));
  if (local) q.set('local', '1');
  if (job) q.set('job', job);
  return q.size ? '?' + q : '';
}
function carry(link, settings) {
  link.setAttribute('href', link.getAttribute('href').split('?')[0] + settings);
}
function allocate({mix, off, local}) {
  const free = machines.map(m => m.memory);
  const routes = [];
  mix.forEach((count, type) => {
    const job = jobs[type];
    for (let n = 1; n <= count; n++) {
      const failures = machines.map((m, i) => {
        if (off.includes(i)) return 'Offline';
        if (local && !m.local) return 'Off site';
        if (!job.order.includes(i)) return 'No compatible build';
        if (free[i] < job.need) return free[i] + ' GB free';
        return '';
      });
      const dest = job.order.find(i => !failures[i]) ?? -1;
      routes.push({type, n, dest, failures, free: [...free]});
      if (dest !== -1) free[dest] -= job.need;
    }
  });
  return {routes, free};
}
function pick(group, index) {
  all('button', group).forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
}
function picker(group, callback) {
  group.hidden = false;
  all('button', group).forEach((button, i) => {
    button.addEventListener('click', () => {
      pick(group, i);
      callback(i);
    });
  });
}
function list(items) {
  return new Intl.ListFormat('en', {type: 'conjunction'}).format(items);
}
function failuresText(route) {
  const job = jobs[route.type];
  const fits = job.order.filter(i => !route.failures[i]);
  const reasons = job.order.filter(i => route.failures[i]).map(i => {
    const why = route.failures[i];
    return 'the ' + machines[i].name + (why.endsWith('free') ? ' has only ' : ' is ') + why.toLowerCase();
  });
  if (route.dest < 0) return 'This job must wait because ' + list(reasons) + '.';
  if (fits[0] === job.order[0]) return 'The first choice has enough room.';
  const skipped = reasons.slice(0, job.order.indexOf(route.dest));
  return 'The route changes because ' + list(skipped) + '.';
}

// Each moving job uses a pair of physical tracks. A change of provider swaps
// the outgoing half at the hub. Pausing keeps the same positions on the map.
function traffic() {
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = one('.motion');
  const network = one('.network');
  let paused = media.matches;
  let visible = true;
  let frame, last, model;
  let trains = [];
  let elapsed = 0;
  function move(t) {
    let pos = (t.offset + elapsed / 6500) % 1 * t.length;
    const segment = pos < t.split ? t.start : t.end;
    if (segment === t.end) pos -= t.split;
    const p = segment.getPointAtLength(pos);
    const a = segment.getPointAtLength(Math.max(0, pos - 1));
    const angle = Math.atan2(p.y - a.y, p.x - a.x) * 180 / Math.PI;
    t.node.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + angle + ')');
  }
  function tick(time) {
    elapsed += last === undefined ? 0 : Math.min(time - last, 60);
    last = time;
    trains.forEach(move);
    frame = requestAnimationFrame(tick);
  }
  function playback() {
    cancelAnimationFrame(frame);
    last = undefined;
    pause.classList.toggle('paused', paused);
    one('span', pause).textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' job traffic');
    if (!paused && visible && trains.length) frame = requestAnimationFrame(tick);
  }
  function draw(routes, changed = []) {
    const prior = trains;
    model = routes;
    const svg = all('.rails').find(el => el.clientWidth);
    if (!svg) return;
    all('.vehicles').forEach(g => g.replaceChildren());
    const track = (i, side) => one('[data-track="' + i + '"] .' + side + ' .rail', svg);
    const small = svg.classList.contains('phone');
    // Compensate for non-square scales in the responsive track viewBox.
    const scale = svg.getScreenCTM();
    all('.stop', svg).forEach(stop => {
      const cx = stop.cx.baseVal.value;
      const fix = Math.min(1.6, scale.d / scale.a);
      stop.setAttribute('transform', 'translate(' + cx + ' 0) scale(' + fix + ' 1) translate(' + -cx + ' 0)');
    });
    const layer = one('.vehicles', svg);
    pause.disabled = !routes.some(r => r.dest >= 0);
    trains = routes.filter(r => r.dest >= 0).map(({type, dest, n}) => {
      const start = track(type, 'in');
      const end = track(dest, 'out');
      const split = start.getTotalLength();
      const node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      node.innerHTML = '<g transform="scale(' + (small ? .67 : 1) + ')">' +
        '<path d="M-18 -9H11L21 0 11 9H-18Q-22 9 -22 5V-5Q-22 -9 -18 -9Z" stroke="white" stroke-width="3" stroke-linejoin="round" fill="#0a0b0e"/>' +
        '<path d="M-13 -4V4M-6 -4V4M2 -4L6 0 2 4" fill="none" stroke="white" stroke-width="2.5"/></g>';
      layer.append(node);
      const id = type + '-' + n;
      // Relaunch a diverted job just before the junction, so the change
      // is visible even if its last trip was almost over.
      const previous = prior.find(t => t.id === id);
      const original = ([.22, .76, .11, .66][type] + (n - 1) * .24) % 1;
      const diverted = !paused && changed.some(r => r.type === type && r.n === n);
      const offset = diverted ? 1 + .34 - (elapsed / 6500) % 1 : previous?.offset ?? original;
      return {id, start, end, node, split, length: split + end.getTotalLength(), offset};
    });
    trains.forEach(move);
    playback();
  }
  const setMotion = () => {
    paused = media.matches;
    pause.hidden = media.matches;
    playback();
  };
  setMotion();
  media.addEventListener('change', setMotion);
  pause.addEventListener('click', () => { paused = !paused; playback(); });
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    playback();
  }).observe(network);
  new ResizeObserver(() => { if (model) draw(model); }).observe(network);
  return draw;
}

function inspect(route) {
  const {type, dest, failures} = route;
  const job = jobs[type], m = machines[dest];
  const art = one('.device img');
  art.hidden = !m;
  one('.hold').hidden = !!m;
  one('.device').className = 'device ' + (m?.color || 'waiting');
  if (m) art.src = './assets/' + m.art + '.svg';
  one('.selection').textContent = job.name + (m ? ' on the ' + m.name : ' is waiting');
  one('.readout').textContent = job.need + ' GB required';
  one('.checklist h3').textContent = m ? 'Why this route?' : 'Why is it waiting?';
  one('.task').textContent = job.name + ' needs a compatible build and ' + job.need + ' GB of free memory. ' + failuresText(route);
  all('.results li span').forEach((el, i) => {
    el.textContent = failures[i] || (dest === i ? 'Selected' : 'Also fits');
  });
  pick(one('.inspect .choices'), type);
}

function dispatch() {
  const sim = !!one('.sim');
  const animate = traffic();
  let state = readSettings();
  let model;
  function show(change) {
    const before = model;
    model = allocate(state);
    const {routes, free} = model;
    const routed = routes.filter(r => r.dest >= 0);
    const waiting = routes.length - routed.length;
    const changes = change === undefined ? [] : routes.filter((r, i) => before.routes[i].dest !== r.dest);
    const blocked = routes.find(r => r.dest < 0);
    const diverted = routes.find(r => r.dest !== jobs[r.type].order[0]);
    const focus = blocked || changes[0] || diverted;
    if (changes.length) state.job = (blocked || changes[0]).type;
    const qs = query(state);
    all('a[href*="simulator/"]').forEach(a => carry(a, qs));
    if (location.protocol.startsWith('http')) history.replaceState(null, '', location.pathname + qs + location.hash);
    const report = routes.map(r => jobs[r.type].name + (r.dest < 0 ? ' waiting' : ' to ' + machines[r.dest].name));
    one('[data-routes]').textContent = report.join('. ');
    one('.score strong').textContent = routed.length + '/' + routes.length;
    let message = sim ? 'All jobs have a route.' : 'Switch off a destination to see where the jobs go.';
    if (!routes.length) message = 'Add a job to start routing.';
    else if (waiting === 1) message = jobs[blocked.type].name +
      (state.mix[blocked.type] > 1 ? ' ' + blocked.n : '') + ' is waiting.';
    else if (waiting) message = waiting + ' jobs are waiting.';
    else if (focus) message = jobs[focus.type].name + (state.mix[focus.type] > 1 ? ' ' + focus.n : '') +
      ' goes to the ' + machines[focus.dest].name + '.';
    else if (state.off.length) message = 'All jobs still have a route.';
    one('.score p span').textContent = message;
    const explain = one('.explain');
    explain.hidden = !focus;
    if (focus) {
      explain.textContent = waiting > 1 && sim ? 'Show waiting jobs' : 'See why';
      explain.onclick = () => {
        if (!sim) {
          state.job = focus.type;
          show();
        } else {
          all('.record').forEach((el, i) => {
            el.open = waiting ? routes[i].dest < 0 : routes[i] === focus;
          });
        }
      };
    }
    all('.terminal').forEach((button, i) => {
      const off = state.off.includes(i);
      const count = routed.filter(r => r.dest === i).length;
      const m = machines[i];
      button.setAttribute('aria-checked', String(!off));
      one('.load', button).textContent = off ? 'Offline' : sim
        ? (m.memory - free[i]) + ' / ' + m.memory + ' GB' : count + (count === 1 ? ' job' : ' jobs');
      const inputs = routes.filter(r => r.type === i);
      const first = inputs[0];
      all('[data-track="' + i + '"]').forEach(track => {
        one('.out', track).classList.toggle('closed', off);
        const incoming = one('.in', track);
        incoming.classList.toggle('empty', !inputs.length);
        incoming.classList.toggle('waiting', first?.dest === -1);
        incoming.style.setProperty('--line', 'var(--' + (machines[first?.dest]?.color || m.color) + ')');
      });
    });
    animate(routes, changes);
    if (sim) manifest(state, model);
    else inspect(routes[state.job]);
  }
  all('.terminal').forEach((button, i) => {
    button.disabled = false;
    button.addEventListener('click', () => {
      state.off = state.off.includes(i) ? state.off.filter(id => id !== i) : [...state.off, i];
      show(i);
    });
  });
  if (!sim) picker(one('.inspect .choices'), i => { state.job = i; show(); });
  else {
    all('.stepper').forEach((el, i) => {
      el.hidden = false;
      all('button', el).forEach(button => button.addEventListener('click', () => {
        state.mix[i] = Math.max(0, Math.min(4, state.mix[i] + Number(button.dataset.delta)));
        state.job = i;
        show();
      }));
    });
    const local = one('.local');
    local.hidden = false;
    local.addEventListener('click', () => { state.local = !state.local; show(); });
    const reset = one('.reset');
    reset.hidden = false;
    reset.addEventListener('click', () => { state = defaults(); show(); });
    all('[data-scenario]').forEach(button => {
      button.hidden = false;
      button.addEventListener('click', () => {
        state = defaults();
        if (button.dataset.scenario === 'empty') state.mix.fill(0);
        if (button.dataset.scenario === 'busy') state.mix = [2, 3, 2, 2];
        if (button.dataset.scenario === 'cloud') state.off = [0, 1];
        show();
      });
    });
  }
  show();
}

if (one('.network')) dispatch();

// A record is a snapshot taken before the next job consumes memory.
function manifest(state, {routes}) {
  const container = one('.manifest');
  const key = r => r.type + '-' + r.n;
  const chosen = routes.find(r => r.type === state.job) || routes[0];
  const expanded = new Set(all('details[open]', container).map(el => el.id));
  const previous = container.dataset.selected;
  const select = chosen && key(chosen);
  container.dataset.selected = select || '';
  one('.local').setAttribute('aria-checked', String(state.local));
  all('.stepper').forEach((el, i) => {
    one('strong', el).textContent = state.mix[i];
    one('[data-delta="-1"]', el).disabled = state.mix[i] === 0;
    one('[data-delta="1"]', el).disabled = state.mix[i] === 4;
  });
  container.replaceChildren();
  if (!routes.length) {
    container.textContent = 'The queue is empty. Use the plus controls on the map to add work.';
    return;
  }
  for (const route of routes) {
    const {type, n, dest, failures, free} = route;
    const job = jobs[type], machine = machines[dest];
    const item = document.createElement('details');
    item.className = 'record ' + (machine?.color || 'waiting');
    item.id = 'route-' + key(route);
    item.open = previous === select ? expanded.has(item.id) : key(route) === select;
    const input = one('[data-source="' + type + '"] .icon');
    const label = job.name + (state.mix[type] > 1 ? ' ' + n : '');
    const results = machines.map((m, i) => {
      const result = failures[i] || (i === dest ? 'Selected' : 'Also fits') + ' · ' + free[i] + ' GB free';
      return '<li class="' + m.color + '"><strong>' + m.name + '</strong><span>' + result + '</span></li>';
    }).join('');
    item.innerHTML = '<summary>' + input.outerHTML + '<strong>' + label + '</strong><span>' +
      job.need + ' GB</span><b class="line-label">' + (machine?.name || 'Waiting') + '</b>' +
      one('.stepper .i-plus').outerHTML + '</summary><div class="reason"><p>' +
      job.task + ' ' + failuresText(route) + '</p><ul class="results">' + results + '</ul></div>';
    container.append(item);
  }
}

// Single-job checks use an idle network. Carry the chosen job and location
// rule into the simulator without adding any competing work.
function singleJob(type, local = false) {
  const state = defaults();
  state.mix = jobs.map((_, i) => Number(i === type));
  state.local = local;
  state.job = type;
  carry(one('.carry'), query(state));
  return allocate(state).routes[0];
}
if (one('.routes')) {
  const lines = all('.branch-art .rail');
  const cases = [
    'Training can use either GPU. Both have a compatible build and at least 32 GB free.',
    'Inference fits all four machines. This build prefers the AI accelerator, with the cloud GPU first in reserve.',
    'Fine-tuning prefers the on-site GPU. The cloud GPU and the accelerator can also run this build.',
    'Batch scoring prefers the CPU cluster. Either GPU can take the batch if the CPU worker is busy.'
  ];
  const sources = ['train','infer','tune','batch'];
  // Make the selector use the same job symbols as the network.
  const shapes = ['<path d="m2 7 10-5 10 5-10 5zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
    '<path d="m13 2-9 12h7l-1 8 10-13h-8z"/>',
    '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
    '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>'];
  function selectRoute(i) {
    const {dest, failures} = singleJob(i);
    const input = one('.branch-job');
    one('strong', input).textContent = jobs[i].name;
    one('span', input).textContent = jobs[i].need + ' GB';
    one('svg', input).innerHTML = shapes[i];
    one('svg', input).setAttribute('class', 'icon i-' + sources[i]);
    one('.route-info p').textContent = cases[i];
    all('.branch').forEach((el, j) => {
      for (const part of [el, lines[j]]) part.classList.toggle('miss', !!failures[j]);
      one('.verdict', el).textContent = failures[j] ? 'No build' : dest === j ? 'First choice' : 'Fallback';
    });
    carry(one('.stops a'), i ? '?job=' + i : '');
  }
  picker(one('.routes .choices'), selectRoute);
  selectRoute(0);
}

if (one('.builder')) {
  const labels = [
    ['Examples', 'Model weights', 'Training adjusts the model’s weights as it works through examples.'],
    ['Request', 'Reply', 'Inference uses a fixed model to turn a request into a reply.'],
    ['New examples', 'Updated weights', 'Fine-tuning can leave part of a model fixed and adjust the remaining weights.'],
    ['Records', 'Scores', 'Each record can take a separate path through the same fixed model.']
  ];
  const local = one('.local');
  let type = readSettings().job;
  let restricted = false;
  function describe(i) {
    type = i;
    pick(one('.builder .choices'), i);
    local.setAttribute('aria-checked', String(restricted));
    const route = singleJob(i, restricted);
    const fits = jobs[i].order.filter(j => !route.failures[j]).map(j => machines[j].name);
    one('.graph img').src = '../../assets/graph-' + i + '.svg';
    one('[data-in]').textContent = labels[i][0];
    one('[data-out]').textContent = labels[i][1];
    one('.graph figcaption').textContent = labels[i][2];
    one('.ticket h2').textContent = jobs[i].name;
    one('.ticket p').textContent = jobs[i].task;
    one('[data-memory]').textContent = jobs[i].need + ' GB';
    one('[data-model]').textContent = i % 2 ? 'Fixed' : 'Changes';
    one('.suitable strong').textContent = fits.length + (fits.length === 1 ? ' possible route' : ' possible routes');
    one('.suitable p').textContent = list(fits);
  }
  local.hidden = false;
  local.addEventListener('click', () => { restricted = !restricted; describe(type); });
  picker(one('.builder .choices'), describe);
  describe(type);
}

if (one('.machines')) {
  const options = all('.equipment');
  function equipment(i) {
    options.forEach((item, j) => { item.hidden = i !== j; });
    all('table tr').forEach(row => {
      [...row.cells].forEach((cell, j) => cell.classList.toggle('current', j === i + 1));
    });
  }
  all('.machines .choices button').forEach((button, i) => {
    button.setAttribute('aria-controls', options[i].id);
  });
  picker(one('.machines .choices'), equipment);
  equipment(0);
}

if (one('.replay')) {
  const controls = all('.outage button');
  let interval = 4;
  let outage = 10;
  function replay() {
    const checkpoint = Math.floor(outage / interval) * interval;
    const lost = outage - checkpoint;
    one('.outage strong').textContent = outage;
    controls[0].disabled = outage === 1;
    controls[1].disabled = outage === 11;
    all('.cells').forEach((lane, row) => {
      all('span', lane).forEach((el, i) => {
        const step = i + 1;
        el.className = row === 0
          ? step <= checkpoint ? 'done' : step <= outage ? 'lost' : 'blank'
          : step <= checkpoint ? 'blank' : step <= outage ? 'redo' : 'next';
        if (!row && step <= checkpoint && !(step % interval)) el.classList.add('save');
        const state = {done: 'saved work', lost: 'lost work', blank: 'unused', redo: 'repeat', next: 'remaining'};
        el.setAttribute('aria-label', 'Step ' + step + ', ' + state[el.classList[0]]);
      });
    });
    one('.cost h2').textContent = lost === 0 ? 'No steps to repeat' : lost + (lost === 1 ? ' step' : ' steps') + ' to repeat';
    one('.cost p').textContent = checkpoint
      ? 'The last checkpoint is at step ' + checkpoint + '. The on-site GPU starts at step ' + (checkpoint + 1) + '.'
      : 'No checkpoint was saved. The on-site GPU starts at step 1.';
  }
  picker(one('.interval .choices'), i => { interval = (i + 1) * 2; replay(); });
  controls.forEach((button, i) => {
    button.hidden = false;
    button.addEventListener('click', () => { outage += i ? 1 : -1; replay(); });
  });
  replay();
}
