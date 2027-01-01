'use strict';

const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}
menu.hidden = false;
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) closeMenu();
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
});
window.matchMedia('(max-width: 900px)').addEventListener('change', closeMenu);


const scene = document.querySelector('.panorama');
function choose(key, selected) {
  for (const button of document.querySelectorAll('button[data-' + key + ']')) {
    button.setAttribute('aria-pressed', button.dataset[key] === selected);
  }
}
function bindGroup(key, callback) {
  const group = document.querySelector('.switch.' + key);
  if (!group) return;
  group.hidden = false;
  group.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    choose(key, button.dataset[key]);
    callback(button.dataset[key]);
  }));
}
bindGroup('fit', value => { document.querySelector('.fitting').dataset.fit = value; });

const sliders = document.querySelectorAll('#distance,#speed');
const distance = document.getElementById('distance');
const speed = document.getElementById('speed');
const params = new URLSearchParams(location.hash.slice(1));
const play = document.getElementById('play');
const steps = document.querySelectorAll('[data-step]');
let timer = null;
let moment = -1;
const homeGap = document.querySelector('.separation');
const adjusters = document.querySelectorAll('[data-adjust]');
let following = 28;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function restoreRange(slider) {
  const value = Number(params.get(slider.id));
  if (value >= Number(slider.min) && value <= Number(slider.max)) slider.value = value;
}
function fillRange(slider, units) {
  const low = Number(slider.min);
  const percent = (slider.value - low) * 100 / (slider.max - low);
  slider.style.setProperty('--pos', percent + '%');
  slider.setAttribute('aria-valuetext', slider.value + ' ' + units);
}

// These are scripted scene changes, independent of any detection thresholds.
const visibility = {
  clear: 'Both lines and the car ahead stand out. The display would mark the lane and show a time gap.',
  rain: 'The markings and rear lights still stand out in the rain. The display would show both lane edges and a time gap.',
  glare: 'Glare hides the right marking. The lane cue would drop out. The car ahead is still visible, so the time gap remains.',
  fog: 'Fog hides the markings and the car ahead. The display would clear both readings and say “View obscured”.'
};
function describeView(sky, on, seconds) {
  document.getElementById('gap-reading').textContent = !on ? 'Off' : sky === 'fog' ? 'Unavailable' : seconds;
  document.getElementById('lane-reading').textContent = !on ? 'Off' :
    sky === 'glare' || sky === 'fog' ? 'Unavailable' : 'Both visible';
  document.getElementById('explain').textContent = on ? visibility[sky] :
    'Assistance is off. Turn it on to compare the same stretch of road with the proposed driver cues.';
}

function linkSettings(link, settings) {
  const path = link.getAttribute('href').split('#')[0];
  link.setAttribute('href', settings ? path + '#' + settings : path);
}

function update() {
  const priorSky = Object.hasOwn(visibility, params.get('sky')) ? params.get('sky') : 'rain';
  const sky = scene ? scene.dataset.sky : priorSky;
  const power = scene ? scene.dataset.power : params.get('power') === 'off' ? 'off' : 'on';
  const comparison = scene && scene.classList.contains('reveal');
  const previousDistance = Number(params.get('distance'));
  const previousSpeed = Number(params.get('speed'));
  const meters = distance ? Number(distance.value) :
    comparison && Number.isInteger(previousDistance) && previousDistance >= 8 && previousDistance <= 80 ? previousDistance : following;
  const kph = speed ? Number(speed.value) :
    comparison && previousSpeed >= 18 && previousSpeed <= 126 && previousSpeed % 3 === 0 ? previousSpeed : 72;
  const time = meters * 3.6 / kph;
  const rounded = time.toFixed(1);
  const seconds = rounded + ' s';
  const values = new URLSearchParams({sky, power, distance:meters, speed:kph});
  if (scene) {
    choose('weather', sky);
    choose('assist', power);
    const reading = scene.querySelector('.time');
    if (reading) reading.textContent = seconds;
    // Perspective is schematic. The wheels always sit on the same road plane.
    scene.style.setProperty('--scale', 45 / (17 + meters));
    if (scene.classList.contains('reveal')) {
      scene.querySelector('.after').textContent = sky === 'fog' ? 'Fog' : 'Glare';
      document.getElementById('condition').textContent = sky === 'fog' ?
        'Fog hides the vehicle and both markings. The display would say “View obscured”.' :
        'Glare washes out the right marking. The display would keep the time gap and remove the lane cue.';
    }
  }
  if (homeGap) {
    homeGap.textContent = meters + ' m';
    adjusters.forEach(button => {
      const next = meters + Number(button.dataset.adjust);
      button.disabled = next < 8 || next > 80;
    });
    const road = {rain:'Rain', clear:'Clear night', fog:'Fog'}[sky];
    const reading = power === 'off' ? 'Assistance off. No cues shown.' :
      sky === 'fog' ? 'View obscured. Both cues are unavailable.' :
      'Amber lines mark the lane. A car is ' + meters + ' meters ahead. The time gap is ' + rounded + ' seconds.';
    document.getElementById('drive-description').textContent = road + ' at 72 kilometers per hour. ' + reading;
  }
  if (play) describeView(sky, power === 'on', seconds);
  if (distance && speed) {
    fillRange(speed, 'kilometers per hour');
    fillRange(distance, 'meters');
    document.getElementById('velocity').textContent = kph + ' km/h';
    document.getElementById('meters').textContent = meters + ' m';
    const approximate = Math.abs(time - Number(rounded)) > .00001 ? 'about ' : '';
    document.getElementById('equation').textContent =
      'At ' + kph + ' km/h, your car covers ' + meters + ' meters in ' + approximate + rounded +
      (rounded === '1.0' ? ' second.' : ' seconds.');
    if (!play) {
      document.getElementById('seconds').value = seconds;
      document.querySelector('.distance-copy').textContent = meters + ' m';
      document.getElementById('calc-m').textContent = meters + ' m';
      document.getElementById('calc-speed').textContent = Number((kph / 3.6).toFixed(2)) + ' m/s';
      document.getElementById('calc-s').textContent = seconds;
      document.querySelector('.pair').style.setProperty('--gap', (meters - 8) / 72);
    }
  }
  for (const link of document.querySelectorAll('[data-drive],[data-calculator],.home a[href^="./drive/"]')) {
    linkSettings(link, values.toString());
  }
  if (play) {
    const limited = document.querySelector('.cue-links a[href*="limited-view"]');
    linkSettings(limited, values.toString());
  }
}

function pause() {
  clearTimeout(timer);
  timer = null;
  if (!play) return;
  play.classList.remove('playing');
  play.querySelector('span').textContent = moment < 0 ? 'Play drive' :
    moment === steps.length - 1 ? 'Replay drive' : 'Resume drive';
  document.getElementById('stop').hidden = true;
}
function manualChange() {
  moment = -1;
  pause();
  steps.forEach(button => button.setAttribute('aria-pressed', 'false'));
  update();
}
if (scene || speed) {
  adjusters.forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      following += Number(button.dataset.adjust);
      update();
    });
  });
  if (scene && scene.classList.contains('reveal') && params.get('sky') === 'glare') scene.dataset.sky = 'glare';
  if (play) {
    if (Object.hasOwn(visibility, params.get('sky'))) scene.dataset.sky = params.get('sky');
    if (params.get('power') === 'off') scene.dataset.power = 'off';
  }
  bindGroup('weather', sky => { scene.dataset.sky = sky; manualChange(); });
  bindGroup('assist', power => { scene.dataset.power = power; manualChange(); });
  for (const slider of sliders) {
    restoreRange(slider);
    slider.closest('.adjust').hidden = false;
    slider.addEventListener('input', manualChange);
  }
  update();
}

if (play) {
  const sequence = [['clear',46],['rain',19],['glare',26],['fog',33],['clear',40]];
  const stop = document.getElementById('stop');
  document.querySelector('.moments').hidden = false;
  document.querySelector('.replay').hidden = false;
  function setMoment(index) {
    moment = index;
    const [sky, gap] = sequence[index];
    scene.dataset.sky = sky;
    scene.dataset.power = 'on';
    distance.value = gap;
    speed.value = 72;
    choose('step', String(index));
    update();
  }
  function showView() {
    document.querySelector('.toolbar').scrollIntoView({behavior:reduced.matches ? 'instant' : 'smooth'});
  }
  function advance() {
    setMoment(moment + 1);
    if (moment === steps.length - 1) return pause();
    timer = setTimeout(advance, 4200);
  }
  steps.forEach((button, index) => {
    button.setAttribute('aria-pressed','false');
    button.addEventListener('click', () => { setMoment(index); pause(); showView(); });
  });
  play.addEventListener('click', () => {
    if (timer) return pause();
    if (moment === steps.length - 1) moment = -1;
    play.classList.add('playing');
    play.querySelector('span').textContent = 'Pause drive';
    stop.hidden = false;
    showView();
    advance();
  });
  stop.addEventListener('click', () => {
    pause();
    document.querySelector('[data-assist=on]').focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}

// Move between the inner edges of the two highlighted lines in the drawing.
const offset = document.getElementById('offset');
if (offset) {
  const drawPosition = () => {
    const amount = Number(offset.value);
    fillRange(offset, 'percent');
    const shift = amount * .76;
    document.getElementById('moving-car').setAttribute('x', 230 + shift);
    document.getElementById('left-room').setAttribute('d', 'M154 236H' + (230 + shift));
    document.getElementById('right-room').setAttribute('d', 'M' + (370 + shift) + ' 236H446');
    document.getElementById('left-edge').style.opacity = amount > 0 ? 0 : 1;
    document.getElementById('right-edge').style.opacity = amount < 0 ? 0 : 1;

    const side = amount < 0 ? 'left' : 'right';
    const message = amount === 0 ? 'Centered, with equal space on both sides.'
      : Math.abs(amount) === 100 ? 'At the ' + side + ' edge of the diagrammed lane.'
      : 'Closer to the ' + side + ' marking.';
    offset.setAttribute('aria-valuetext', amount === 0 ? 'Centered' :
      Math.abs(amount) + '% of the way from center to the ' + side + ' edge');
    document.getElementById('position').textContent = message;
  };
  offset.closest('.adjust').hidden = false;
  offset.addEventListener('input', drawPosition);
  drawPosition();
}

const split = document.getElementById('split');
if (split) {
  split.hidden = false;
  split.addEventListener('input', () => {
    scene.style.setProperty('--split', split.value + '%');
    split.setAttribute('aria-valuetext', split.value + '% clear view');
  });
}
bindGroup('mount', value => { document.querySelector('figure.mount').dataset.mount = value; });
bindGroup('focus', value => {
  scene.dataset.focus = value;
  document.getElementById('surroundings').textContent = value === 'rear' ?
    'A car is approaching from behind. The forward camera would miss it.' :
    'The car ahead and both markings are visible. The lane cue says nothing about traffic behind you.';
});
bindGroup('phase', value => {
  document.querySelector('.bend').dataset.phase = value;
  document.getElementById('test-note').textContent = {
    entry: 'The paint stands out on both sides. A lane cue could show the two edges here.',
    lost: 'One marking fades. Extending the last reading straight ahead would miss the bend.',
    exit: 'Both markings return on a different heading. A fresh view could support a new cue.'
  }[value];
});

const fogLink = document.querySelector('[data-fog]');
if (fogLink) linkSettings(fogLink, 'sky=fog');
