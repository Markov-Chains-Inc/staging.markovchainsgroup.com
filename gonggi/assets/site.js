const menu = document.querySelector('.menu');
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
function closeFromOutside(event) {
  if (!event.target.closest('.mast')) closeMenu();
}
document.addEventListener('focusin', closeFromOutside);
document.addEventListener('click', closeFromOutside);
window.matchMedia('(max-width: 880px)').addEventListener('change', closeMenu);
document.documentElement.classList.add('has-menu');

document.querySelectorAll('[data-switch]').forEach(group => {
  const buttons = group.querySelectorAll('[data-select]');
  const panels = group.querySelectorAll('[data-panel]');
  function select(button) {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(button === item)));
    panels.forEach(panel => { panel.hidden = panel.dataset.panel !== button.dataset.select; });
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button)));
  select(buttons[0]);
  group.classList.add('enhanced');
});

document.querySelectorAll('.series').forEach(chart => {
  const quarters = chart.querySelectorAll('.quarters button');
  const outputs = chart.querySelectorAll('[data-readout]');
  function readQuarter(button) {
    const values = button.dataset.values.split(' ');
    outputs.forEach((output, i) => { output.textContent = values[i]; });
    chart.querySelector('[data-quarter]').textContent = button.textContent;
    quarters.forEach(item => item.setAttribute('aria-pressed', String(button === item)));
  }
  quarters.forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => readQuarter(button));
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') readQuarter(button);
    });
  });
});

const special = document.getElementById('special');
if (special) {
  const chart = document.querySelector('.bar-chart');
  const regular = 'Regular payments of 0.4%, 0.5% and 0.6% repeat four times.';
  special.hidden = false;
  special.addEventListener('click', () => {
    const included = special.getAttribute('aria-pressed') !== 'true';
    special.setAttribute('aria-pressed', String(included));
    document.querySelector('.payout').classList.toggle('regular', !included);
    chart.setAttribute('aria-label', regular + (included ? ' Month six includes an additional 1.2%.' : ''));
    document.getElementById('annual-label').textContent = included ? 'Trailing yield' : 'Regular payments only';
    document.getElementById('annual-value').textContent = included ? '7.20%' : '6.00%';
    document.getElementById('annual-sum').textContent = included ? '6.00% regular + 1.20% special' : 'Special payment excluded';
  });
}

const price = document.getElementById('price');
if (price) {
  const reset = document.getElementById('reset-price');
  function updateValuation() {
    const index = Number(price.value);
    const delta = index - 100;
    const comparison = delta === 0 ? 'At net asset value' :
      Math.abs(delta) + '% ' + (delta < 0 ? 'discount' : 'premium') + ' to NAV';
    document.getElementById('multiple').textContent = (index / 100).toFixed(2) + '×';
    document.getElementById('relative').textContent = comparison;
    document.getElementById('indexed-price').textContent = index;
    price.setAttribute('aria-valuetext', index + ', ' + comparison);
    price.closest('.scale').style.setProperty('--point', ((index - 70) / 60 * 100) + '%');
  }
  reset.hidden = false;
  document.getElementById('slider-help').hidden = false;
  price.disabled = false;
  price.addEventListener('input', updateValuation);
  reset.addEventListener('click', () => {
    price.value = price.defaultValue;
    updateValuation();
  });
  updateValuation();
}

const floors = Array.from(document.querySelectorAll('.floor'));
if (floors.length) {
  const reset = document.getElementById('reset-floors');
  const isVacant = floor => floor.getAttribute('aria-pressed') === 'true';
  const initial = floors.map(isVacant);
  function updateFloor(floor, vacant) {
    floor.setAttribute('aria-pressed', String(vacant));
    floor.lastElementChild.textContent = vacant ? 'Vacant' : 'Leased';
  }
  function recalculate() {
    const empty = floors.filter(isVacant).length;
    const apply = document.querySelector('.vacancy-guide .post a');
    apply.textContent = 'Apply ' + empty * 10 + '% vacancy to Union Tower';
    apply.href = '../../explorer/?property=tower&vacancy=' + empty * 10;
    const shares = empty + Number(isVacant(floors[floors.length - 1]));
    document.getElementById('unoccupied').textContent = (empty * 10).toFixed(1) + '%';
    document.getElementById('rent-share').textContent = (100 * shares / 11).toFixed(1) + '%';
    document.getElementById('comparison').textContent = empty + ' of 10 floors vacant. ' +
      (empty ? 'The vacant space accounts for ' + shares + ' of 11 equal shares of potential rent.'
             : 'All floors are leased.');
  }
  document.getElementById('floor-help').hidden = false;
  reset.hidden = false;
  floors.forEach(floor => {
    floor.disabled = false;
    floor.addEventListener('click', () => {
      updateFloor(floor, !isVacant(floor));
      recalculate();
    });
  });
  reset.addEventListener('click', () => {
    floors.forEach((floor, i) => updateFloor(floor, initial[i]));
    recalculate();
  });
}
