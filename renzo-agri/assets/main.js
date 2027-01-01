const menuButton = document.querySelector('.nav-toggle');
const menu = document.querySelector('#navigation');
const guide = document.querySelector('.guide-nav');
const guideButton = guide.querySelector('button');
const topics = document.querySelector('#topics');

function toggleGuide(open) {
  topics.hidden = !open;
  guideButton.setAttribute('aria-expanded', String(open));
}

function toggleMenu(open) {
  document.body.classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.querySelector('span').textContent = open ? 'Close' : 'Menu';
  if (!open) toggleGuide(false);
}

guideButton.addEventListener('click', () => toggleGuide(topics.hidden));
menuButton.addEventListener('click', () => toggleMenu(!document.body.classList.contains('menu-open')));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!topics.hidden) {
    toggleGuide(false);
    guideButton.focus();
  } else if (document.body.classList.contains('menu-open')) {
    toggleMenu(false);
    menuButton.focus();
  }
});
function dismissOutside(event) {
  if (!guide.contains(event.target)) toggleGuide(false);
  if (!menu.contains(event.target) && !menuButton.contains(event.target)) toggleMenu(false);
}
document.addEventListener('click', dismissOutside);
document.addEventListener('focusin', dismissOutside);
window.matchMedia('(max-width: 760px)').addEventListener('change', () => toggleMenu(false));
document.body.classList.add('enhanced');

const calculator = document.querySelector('.calculator');
if (calculator) {
  const controls = calculator.querySelector('.quantities');
  const selected = name => Number(controls.querySelector('[data-choice="' + name + '"] [aria-pressed="true"]').dataset.value);
  const format = new Intl.NumberFormat('en-GB');
  function updateVolume() {
    const depth = selected('depth');
    const area = selected('area');
    // A millimetre of rain gives one litre per square metre.
    const rain = calculator.querySelector('img');
    rain.src = rain.src.split('#')[0] + '#mm' + depth;
    calculator.style.setProperty('--area', (0.75 + Math.sqrt(area) * .08).toFixed(2));
    const litres = depth * area * 10000;
    document.querySelector('#calculation').textContent = depth + ' mm over ' + area + (area === 1 ? ' hectare' : ' hectares') + ' gives';
    document.querySelector('#litres').textContent = format.format(litres) + ' litres';
    document.querySelector('#cubic').textContent = 'Equivalent to ' + format.format(litres / 1000) + ' m³';
  }
  for (const group of controls.querySelectorAll('.options')) {
    const buttons = group.querySelectorAll('button');
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(button === item)));
      updateVolume();
    }));
  }
  controls.hidden = false;
}

const layers = document.querySelector('.layers');
if (layers) {
  for (const button of layers.querySelectorAll('button')) {
    const layer = document.getElementById(button.getAttribute('aria-controls'));
    button.addEventListener('click', () => {
      layer.hidden = !layer.hidden;
      button.setAttribute('aria-pressed', String(!layer.hidden));
    });
  }
  layers.hidden = false;
}
