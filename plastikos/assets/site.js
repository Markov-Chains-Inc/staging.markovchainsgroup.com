'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const base = new URL('.', document.currentScript.src);
const asset = name => new URL(name + '.webp', base).href;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const nav = $('#navigation');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.hidden = false;
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
$('header').addEventListener('focusout', e => {
  if (e.relatedTarget && !$('header').contains(e.relatedTarget)) setMenu(false);
});
matchMedia('(max-width: 850px)').addEventListener('change', () => setMenu(false));

const parts = {
  wheel: {
    name: 'Drawer knob',
    freeTitle: 'A clean release',
    freePart: 'The hole has to slide off the pin. A slight taper, called draft, gives the plastic more clearance as it moves away. A lip across the hole could trap it.',
    freeCheck: 'Once the part is out, the hole needs to fit a removable screw. Cooling changes the size, so that fit would need testing.',
    use: 'chest', extra: 'bolt',
    steps: [
      'The melt flows around a central pin and fills the six lobes.',
      'The mould opens. The hole left by the pin takes a screw.',
      'The lobes give fingers a grip. A screw holds the knob to the drawer.',
      'Unscrew a worn knob. A collector would have to accept small plastic fittings.'
    ],
    keep: 'Keep the drawer',
    repair: 'A loose knob might only need tightening. If it cracks, one screw lets you change just the knob. Glue would make that much harder.',
    issue: 'A small knob can slip through a sorting screen. Even a clean plastic part needs someone who can collect it in that shape.',
    injection: 'The mould rounds the grip and both faces. A central pin leaves a hole for the screw.',
    extrusion: 'A die could give a long profile the same lobes and hole. Each slice would still need its cut edges rounded.',
    fit: ['A hole for a screw', 'Smooth the cut edges'],
    question: 'What will fingers touch?',
    turn: 'A drawer pull needs a comfortable edge on both sides. Include the work of smoothing cut faces when comparing the two routes.',
    loose: 'Unscrew the metal fastener to separate it from the plastic. A worn knob can come off without damaging the drawer.',
    fixed: 'Bond the metal fastener into the knob and both materials come off together. Adhesive and metal can contaminate the plastic.',
    reuse: 'Tighten the screw or move the knob to another drawer with a matching fixing.',
    tests: {
      pp: 'Polypropylene can flex. Check whether the screw stays tight after repeated pulls.',
      hdpe: 'High-density polyethylene can deform under steady pressure. Check for a dent under the screw head.',
      abs: 'ABS is stiff. Check for cracking around the screw when the knob is tightened.'
    }
  },
  frame: {
    name: 'Strap loop',
    freeTitle: 'Clear the corners',
    freePart: 'A slight slope on the inside faces helps the loop slide off the raised square. An inward lip could trap it on the tool.',
    freeCheck: 'Check the edge where the halves met. A thin fin of plastic there could catch on the webbing.',
    use: 'strap', extra: 'webbing',
    steps: [
      'Plastic fills the rounded channel around a raised square.',
      'The centre stays open so webbing can pass through.',
      'Two straps turn around the smooth edges. A sharp corner could fray them.',
      'Unthread the webbing. Fabric left on a broken loop can hinder sorting.'
    ],
    keep: 'Keep the strap',
    repair: 'Webbing can outlast a cracked loop. A strap end that unthreads lets someone fit a new loop without cutting the fabric.',
    issue: 'Fabric caught around a broken loop can make it hard to sort. Even a bare loop needs a service that accepts small rigid parts.',
    injection: 'The raised centre keeps the middle open. Both strap edges can come out of the mould with a smooth radius.',
    extrusion: 'Slice a hollow square profile and the opening is there. Round the cut edges before threading the webbing.',
    fit: ['A smooth turn for fabric', 'Finish the cut faces'],
    question: 'Will the strap fray?',
    turn: 'A sharp cut can rub the threads. A rounded inside edge gives the strap a smoother path each time it moves.',
    loose: 'Unthread the strap to keep the fabric and remove a broken loop. The two materials can travel separately.',
    fixed: 'If the strap is bonded to the loop, removing a cracked loop may cost the strap too. Fabric and adhesive can stay on the plastic.',
    reuse: 'Thread a sound loop onto fresh webbing of the same width.',
    tests: {
      pp: 'Polypropylene can flex. Check that the sides spring back after a pull on the strap.',
      hdpe: 'High-density polyethylene can stretch under a sustained load. Check that the opening holds its shape.',
      abs: 'ABS can hold a crisp corner. Round the edges and check for cracking where the strap pulls.'
    }
  },
  spool: {
    name: 'Cord spool',
    freeTitle: 'Free the ribs',
    freePart: 'Pull the spool straight out along its axis and the raised ribs catch. Splitting the mould along the length lets the tool move away from those edges.',
    freeCheck: 'The pin that forms the centre also has to withdraw. A rough edge where the halves met could snag the cord.',
    use: 'wound', extra: 'cord',
    steps: [
      'Grooves in the tool form raised ribs around a hollow centre.',
      'The halves separate along the spool. The centre pin slides out.',
      'Raised ribs keep turns of cord in separate grooves.',
      'Unwind the cord. A bare spool is easier to sort, if someone accepts it.'
    ],
    keep: 'Keep the cord',
    repair: 'The cord can outlast a chipped rim. Let it unwind completely so the owner can change the spool without replacing the cord.',
    issue: 'A cord can tangle in sorting equipment. Even after it comes off, a recycler needs to accept the size and plastic of the empty spool.',
    injection: 'Grooves in a split mould form the ribs. A separate pin leaves a hole through the centre.',
    extrusion: 'A tube has the right opening, but its wall stays the same along its length. It comes out without the grooves that guide the cord.',
    fit: ['Ribs in a split mould', 'This tube lacks grooves'],
    question: 'Will the cord stay put?',
    turn: 'A plain tube lets turns slide together. A mould can put ribs exactly where the cord needs a guide. Cutting grooves afterwards would leave shavings.',
    loose: 'Unwind the cord completely to separate it from the spool. If the rim chips, the cord can still be used.',
    fixed: 'Bond a cord end into the hub and it may need cutting to come free. Fibres and adhesive can spoil the recovered plastic.',
    reuse: 'Wind a new length of cord onto the sound spool.',
    tests: {
      pp: 'Polypropylene can flex. Check whether a thin rim bends far enough for a turn of cord to slip off.',
      hdpe: 'High-density polyethylene can deform over time. Test whether a tightly wound cord bends the ribs.',
      abs: 'ABS is relatively stiff. Check for chipping at the thin edges if the spool is dropped.'
    }
  }
};
const families = {
  pp: ['Polypropylene', 'A recycler may accept rigid PP packaging yet turn away small pieces of hardware.'],
  hdpe: ['High-density polyethylene', 'A service that sorts HDPE bottles may have no route for an HDPE fitting. Check the item as well as the resin.'],
  abs: ['Acrylonitrile butadiene styrene', 'ABS often needs a specialist stream. A packaging collection may have no way to separate it.']
};

// Only these values travel between pages. All examples work from a plain directory URL.
const options = {
  part: Object.keys(parts), process: ['injection', 'extrusion'],
  material: Object.keys(families), joint: ['loose','fixed'], route: ['bin','collect','use']
};
const defaults = Object.fromEntries(Object.entries(options).map(([key,values]) => [key,values[0]]));
function readChoices() {
  const hash = new URLSearchParams(location.hash.slice(1));
  const state = {...defaults};
  for (const [key,values] of Object.entries(options)) {
    if (values.includes(hash.get(key))) state[key] = hash.get(key);
  }
  return state;
}
let state = readChoices();
const hero = $('.hero');
const play = $('.play');
const fill = $('.fill');
const profile = $('.profiles');
let step = 3;
let timer;
function write(values) {
  all('[data-text]').forEach(el => {
    const value = values[el.dataset.text];
    if (typeof value === 'string' && el.textContent !== value) el.textContent = value;
  });
}
function pressed(key,value) {
  all('button[data-' + key + ']').forEach(el => {
    el.setAttribute('aria-pressed', String(el.dataset[key] === String(value)));
  });
}
function carry() {
  all('a[data-carry]').forEach(link => {
    const outgoing = {...state};
    if (link.dataset.preset) [outgoing.part, outgoing.process] = link.dataset.preset.split('-');
    const path = link.getAttribute('href').split('#')[0];
    link.setAttribute('href', path + '#' + new URLSearchParams(outgoing));
  });
}
function reading(index) {
  if (!hero) return;
  step = index;
  const part = parts[state.part];
  const copy = ['A turning screw mixes the pellets. Heat and friction soften the plastic.', ...part.steps];
  hero.dataset.active = step;
  pressed('step',step);
  write({stepTitle: part.name, stepCopy: copy[step-1]});
}
function stopPlayback() {
  clearInterval(timer);
  timer = null;
  if (!play) return;
  play.classList.remove('running');
  play.querySelector('span').textContent = 'Play loop';
}
if (hero) {
  all('.stop').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      stopPlayback();
      hero.classList.add('demonstrating');
      reading(Number(button.dataset.step));
    });
  });
  // Make the illustration itself a larger pointer target for each labelled step.
  const targets = ['.feed', '.press', '.eject', '.used', '.basket, .fall'];
  targets.forEach((selector, index) => {
    hero.querySelectorAll(selector).forEach(piece => {
      const button = hero.querySelector('.s' + (index + 1));
      piece.addEventListener('click', () => button.click());
      piece.addEventListener('pointerenter', () => button.classList.add('pointed'));
      piece.addEventListener('pointerleave', () => button.classList.remove('pointed'));
    });
  });
  play.hidden = false;
  play.addEventListener('click', () => {
    if (timer) return stopPlayback();
    hero.classList.add('demonstrating');
    play.classList.add('running');
    play.querySelector('span').textContent = 'Stop';
    reading(1);
    timer = setInterval(() => {
      reading(step + 1);
      if (step === 5) stopPlayback();
    }, 3000);
  });
  document.addEventListener('visibilitychange', () => {if (document.hidden) stopPlayback()});
  reduced.addEventListener('change', stopPlayback);
}

function afterUse(part) {
  const code = state.material.toUpperCase();
  const fixed = state.joint === 'fixed';
  const blocked = ['blocked', 'Hard to separate', 'A service may take the loose ' + code + ' part but reject the bonded assembly. Without a way to separate it, disposal is likely.'];
  if (state.route === 'use') {
    return ['again','Keep it in use', fixed ? 'Keep using the whole assembly while it works. The permanent joint limits what can be replaced separately.' : part.reuse];
  }
  if (state.route === 'bin') return ['blocked','Likely waste', 'If no service takes this worn ' + code + ' part, it will probably go to landfill or incineration with mixed waste.'];
  if (fixed) return blocked;
  return ['pellets','Recycling is possible', 'A service accepts this ' + code + ' part. It still needs sorting, cleaning and a use for the recovered plastic. ' + (state.material === 'abs' ? 'Keep ABS separate from other plastics.' : state.material === 'hdpe' ? 'Check that the sorter can recognise coloured HDPE.' : 'Small PP parts can slip through sorting screens.')];
}
function changeFill(show) {
  $('.bench').classList.toggle('filled',show);
  fill.textContent = state.process === 'extrusion' ? (show ? 'Show cut piece' : 'Show target part') : (show ? 'Release part' : 'Fill mould');
}
if (fill) {
  fill.hidden = false;
  fill.addEventListener('click', () => changeFill(!$('.bench').classList.contains('filled')));
  $('.reset').hidden = false;
  $('.reset').addEventListener('click', () => {
    state = {...defaults};
    render(true);
  });
}
function render(save=false) {
  if ($('.moulder')) state.process = 'injection';
  if (profile) state.process = 'extrusion';
  const part = parts[state.part];
  const family = families[state.material];
  const [result,outcome,fate] = afterUse(part);
  document.body.dataset.result = result;
  document.body.dataset.process = state.process;
  document.body.dataset.part = state.part;
  for (const key of Object.keys(options)) pressed(key,state[key]);
  all('[data-art]').forEach(el => {
    const name = el.dataset.art.replace('*',state.part).replace('use-object',part.use).replace('fastening',part.extra);
    if (el.src !== asset(name)) el.src = asset(name);
  });
  const cut = state.process === 'extrusion';
  write({
    ...part,
    scenario: {use:'Still usable',collect:'If collected',bin:'If refused'}[state.route],
    caption:'Example · ' + part.name + ' in ' + state.material.toUpperCase(),
    fit:part.fit[Number(cut)], fitNote:part[state.process], test:part.tests[state.material],
    family:family[0], sorting:family[1], joinNote:part[state.joint],outcome,fate
  });
  reading(step);
  if (fill) changeFill(false);
  if ($('.moulder')) {
    write({cycleName: 'Example · ' + part.name});
    cycle(Number($('.moulder').dataset.phase ?? 1));
  }
  if (profile) showProfile(state.part);
  carry();
  const hash = '#' + new URLSearchParams(state);
  if (save && hash !== location.hash) history.replaceState(null, '', hash);
}
for (const key of Object.keys(options)) {
  all('button[data-'+key+']').forEach(el => el.addEventListener('click', () => {
    stopPlayback();
    state[key] = el.dataset[key];
    render(true);
  }));
}

const profiles = {
  wheel:['A lobed profile','Plastic flows around a central support to form a hollow length. Cut off a slice for a knob and the edges still need smoothing.'],
  frame:['A square opening','The die sets both the inside and outside edges. A slice can make a strap loop if the cut faces are finished so they won’t fray fabric.'],
  spool:['A smooth bore','A central tool leaves a hole all the way through. A cut tube could make a spacer. A spool still needs ribs.'],
  rod:['A solid centre','With no central tool, the opening makes a solid rod. The surface can feel firm while the centre is still soft.'],
  channel:['An open side','A U-shaped opening makes a length that could guide a sliding panel. Uneven cooling could pull the sides out of line.']
};
function showProfile(name) {
  pressed('profile',name);
  $('.long').src = asset('die-' + name);
  $('.slice').src = asset('blank-' + name);
  $('#section-name').textContent = profiles[name][0];
  $('#section-copy').textContent = profiles[name][1];
}
all('[data-profile]').forEach(button => button.addEventListener('click', () => {
  const name = button.dataset.profile;
  showProfile(name);
  if (parts[name]) state.part = name;
  state.process = 'extrusion';
  carry();
}));
function cycle(stage) {
  const part = parts[state.part];
  const stages = [
    ['Close the tool', 'The two halves of the mould clamp together. The empty space between them defines the part.'],
    ['Fill the gap', 'A screw pushes molten plastic through a small opening. ' + part.steps[0]],
    ['Let the part set', 'More plastic feeds in as the part begins to shrink. Heat passes into the steel until the plastic holds its shape.'],
    ['Free the part', part.steps[1] + ' The tool can close again once the part is clear.']
  ];
  $('.moulder').dataset.phase = stage;
  pressed('stage',stage);
  $('#stage-heading').textContent = stages[stage][0];
  $('#stage-copy').textContent = stages[stage][1];
}
all('button[data-stage]').forEach(el => el.addEventListener('click', () => cycle(Number(el.dataset.stage))));
all('.choices').forEach(el => el.hidden = false);
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#part=')) {
    state = readChoices();
    render();
  }
});
render();
