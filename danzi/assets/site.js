'use strict';

const menuButton = document.querySelector('.menu-toggle');
const nav = document.getElementById('navigation');
const narrow = window.matchMedia('(max-width: 700px)');
function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.querySelector('span').textContent = open ? 'Close' : 'Menu';
  nav.hidden = narrow.matches && !open;
}
menuButton.hidden = false;
setMenu(false);
menuButton.addEventListener('click', () => setMenu(nav.hidden));
narrow.addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && narrow.matches && !nav.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});

const dishes = {
  burger: {
    name: 'Burger', machine: 'Flat-top griddle', unit: 'Griddle', width: 90,
    cook: 'Sear the patty and toast the bun on the same plate.',
    take: 'Burger in a paper sleeve',
    carry: 'A wide bun holds the stack together. Fold the paper up around the sides to catch the sauce and leave the top open for that first bite.',
    counter: 'A burger needs a place to land. We’d put a wrapping bench beside the griddle so the bun can go straight from toast to assembly.',
    prep: 'Slice tomato and onion. Leave room to split the buns beside the topping pans.',
    service: 'Fold the sleeve around the burger just before it goes out.',
    request: 'No onion', pack: 'Check the toppings for onion before folding the paper sleeve.'
  },
  dog: {
    name: 'Hot dog', machine: 'Roller grill', unit: 'Rollers', width: 60,
    cook: 'Turn the sausage on the rollers while the cook splits the bun.',
    take: 'Hot dog in a paper tray',
    carry: 'A narrow paper tray supports the bun from below. A folded lip at each end catches the pieces of onion that fall out.',
    counter: 'A roller grill leaves space for a row of toppings. Put the buns next to the grill so the sausage goes straight into the fold.',
    prep: 'Chop the onions and split the rolls. Set out the mustard beside the buns.',
    service: 'Add the last ribbon of mustard and nest the bun in its tray.',
    request: 'Extra mustard', pack: 'Check for the extra mustard before the tray goes out.'
  },
  fries: {
    name: 'Fries', machine: 'Fryer and drain', unit: 'Fryer + drain', width: 90,
    cook: 'Lift the basket, drain the fries and season them while hot.',
    take: 'Fries in an open carton',
    carry: 'An open carton lets steam escape. A separate cup of dip keeps the fries crisp until the moment you dunk them.',
    counter: 'A fryer needs a draining area. We’d leave room for the basket to come up and the fries to go straight into a carton.',
    prep: 'Portion the potatoes for a batch and fill the cups of dip.',
    service: 'Fill the open carton and set the dip alongside it.',
    request: 'Dip on the side', pack: 'Put the cup of dip next to the carton of fries.'
  }
};

const one = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const asset = name => one('link[rel="icon"]').getAttribute('href').replace('favicon.svg', name + '.svg');
const fields = all('[data-field]');
const groups = all('[data-choice]');
const links = Array.from(all('a[href$="/"]:not([href^="https"])'), link => [link, link.getAttribute('href')]);
const params = new URLSearchParams(location.search);
const menu = Object.keys(dishes).filter(key => (params.get('menu') || '').split(',').includes(key));
const state = {
  menu: menu.length ? menu : ['burger'],
  length: [240, 300, 360].includes(Number(params.get('length'))) ? Number(params.get('length')) : 240,
  prep: params.get('prep') === '90' ? 90 : 60,
  step: ['prep','cooking','service'].includes(params.get('step')) ? params.get('step') : 'prep',
  ticket: 'order'
};
// The plate on the street represents one dish. The truck can keep several on the line.
function measure() {
  const hot = state.menu.map(key => ({key, zone:'cooking', name:dishes[key].unit, width:dishes[key].width}));
  const parts = [
    {key:state.prep === 90 ? 'prepwide' : 'prep', zone:'prep', name:'Prep', width:state.prep},
    ...hot,
    {key:'service', zone:'service', name:'Handoff', width:60}
  ];
  const used = parts.reduce((n, part) => n + part.width, 0);
  return {parts, hot, used, free:state.length - used, heat:used - state.prep - 60};
}

function draw(line) {
  const {parts, hot, used, free} = line;
  const span = Math.max(used, state.length);
  // Draw to the longer of the available and required widths, marking the excess in place.
  const units = one('.units');
  if (units && !one('.plan')) {
    const interactive = !!one('.build');
    units.style.setProperty('--scale', Math.min(100, 27200 / span) + '%');
    units.replaceChildren(...parts.map(part => {
      const module = document.createElement(interactive ? 'button' : 'div');
      module.className = 'module';
      module.dataset.zone = part.zone;
      module.style.width = (100 * part.width / span) + '%';
      const illustration = new Image();
      illustration.alt = '';
      illustration.src = asset(part.key + '-unit');
      module.append(illustration);
      if (interactive) {
        module.type = 'button';
        module.title = part.name + ', ' + part.width + ' cm';
        module.setAttribute('aria-label', 'Follow the order at ' + module.title);
        module.addEventListener('click', () => {
          state.step = part.zone;
          render('step');
        });
      }
      return module;
    }));
    if (interactive) {
      units.removeAttribute('aria-hidden');
      units.setAttribute('role','group');
      units.setAttribute('aria-label','Select a station in the example kitchen');
    }
    const excess = one('.shortfall');
    excess.hidden = free >= 0;
    excess.style.width = (100 * -free / span) + '%';
  }
  if (one('#parts')) {
    one('#parts').innerHTML = parts.map(p => '<li data-zone="' + p.zone + '">' +
      p.name + ' <b>' + p.width + ' cm</b></li>').join('');
    const longer = [240, 300, 360].find(n => n >= used);
    one('#advice').textContent = free < 0
      ? (longer ? 'Try the ' + longer + ' cm counter or take a dish off the menu.' : 'Switch to 60 cm of prep or remove a dish to fit the longest counter.')
      : free === 0 ? 'Every centimetre is taken. Try a shorter menu to leave a landing spot.'
      : free >= 90 ? 'Another 90 cm appliance could fit here. You could also keep this stretch open for assembly.'
      : free >= 60 ? 'There’s room for a 60 cm station or a second work surface.'
      : 'The spare strip could hold a stack of clean wrappers.';
  }
  if (one('.heaters')) {
    one('.heaters').innerHTML = hot.map(p => '<img style="width:' + (100 * p.width / line.heat) +
      '%" alt="' + dishes[p.key].machine + '" src="' + asset(p.key + '-unit') + '">').join('');
  }
  if (one('.extension')) one('.extension').hidden = state.prep === 60;
  if (one('#items')) {
    one('#items').innerHTML = state.menu.map(i => '<li>' + dishes[i].name +
      '<span>' + dishes[i].request + '</span></li>').join('');
  }
}

function updateLinks() {
  const query = '?menu=' + state.menu.join(',') + '&length=' + state.length + '&prep=' + state.prep + '&step=' + state.step;
  for (const [link, path] of links) {
    link.setAttribute('href', (link.id === 'inspect' ? './' + state.step + '/' : path) + query);
  }
  if (one('#inspect')) one('#inspect').textContent = {prep:'Explore prep',cooking:'Explore cooking',service:'Explore handoff'}[state.step];
  return query;
}

function render(changed) {
  const dish = state.menu[0];
  const main = dishes[dish];
  const line = measure();
  const {free, used, hot, heat} = line;
  const multiple = state.menu.length > 1;
  const balance = free === 0 ? 'Exact fit' : Math.abs(free) + (free < 0 ? ' cm over' : ' cm free');
  const instructions = {
    prep: 'Portion the ingredients for each dish. Leave space on the board to refill a pan while the other orders cook.',
    cooking: state.menu.includes('fries') ? 'Time the fryer so the fries come out last. Keep the draining area clear while the rest of the order cooks.' : 'Start the rollers and griddle separately. Bring the buns to the plate as the patty finishes.',
    service: 'Check the whole order on the handoff bench. Set the wrapped items down first and pass everything across together.'
  };
  const ticket = {
    order: ['Order taken', multiple ? 'Read back each request. Keep it beside the right dish on the ticket.' : 'Read back the ' + main.name.toLowerCase() + ' order. Keep “' + main.request.toLowerCase() + '” beside it on the ticket.'],
    pack: ['Packing',state.menu.map(key => dishes[key].pack).join(' ')],
    pass: ['For pickup','Match the food to the ticket, call the order and confirm the changes with the customer.']
  }[state.ticket];
  const data = {
    ...main, balance, footprint: used + ' cm of counter',
    ratio: used + ' cm needed on a ' + state.length + ' cm line',
    action: multiple ? instructions[state.step] : main[state.step === 'cooking' ? 'cook' : state.step],
    prepLabel: state.prep + ' cm',
    prepCost: state.prep + ' cm for prep leaves ' + (state.length - state.prep) + ' cm for cooking and handoff. ' + balance + ' with your menu.',
    bench: state.prep === 60 ? 'One working area' : 'An extra 30 cm for refills',
    heatWidth: heat + ' cm of cooking space',
    heatList: hot.map(p => dishes[p.key].machine + ' (' + p.width + ' cm)').join(' + '),
    heatCost: balance + ' on a ' + state.length + ' cm counter including prep and handoff.',
    request:ticket[1], stamp:ticket[0]
  };
  document.body.dataset.selected = dish;
  document.body.dataset.step = state.step;
  document.body.classList.toggle('over',free < 0);
  for (const group of groups) {
    group.hidden = false;
    const type = group.dataset.choice;
    for (const b of group.querySelectorAll('button')) {
      const value = b.dataset.value;
      const active = type === 'menu' ? state.menu.includes(value) : type === 'dish' ? value === dish : value === String(state[type]);
      b.setAttribute('aria-pressed',String(active));
      if (type === 'menu') {
        b.setAttribute('aria-disabled', String(active && !multiple));
        b.title = active && !multiple ? 'Choose another dish before removing this one' : '';
      }
    }
  }
  for (const field of fields) field.textContent = data[field.dataset.field];
  for (const panel of all('[data-dish]')) panel.hidden = panel.dataset.dish !== dish;
  for (const food of all('.chosen')) food.src = asset(dish);
  if (one('.appliance')) one('.appliance').src = asset(dish + '-unit');
  if (!['ticket','step'].includes(changed)) draw(line);
  for (const module of all('button.module')) {
    module.setAttribute('aria-pressed',String(module.dataset.zone === state.step));
  }
  const query = updateLinks();
  if (changed && location.protocol.startsWith('http')) history.replaceState(null,'',query + location.hash);
  if (changed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const order = one('.tray');
    if (order && order.animate && (changed === 'dish' || state.ticket === 'pass')) {
      // The two views use the same counter, cropped at different points.
      order.animate([
        {opacity:0, transform:'translate(-600%, 75%) scale(.6)'},
        {opacity:1, transform:'translate(-500%, 90%) scale(.68)', offset:.24},
        {opacity:1, transform:'translate(-185%, 89%) scale(.78)', offset:.66},
        {opacity:1, transform:'none'}
      ], {duration:670, easing:'ease-in-out'});
    }
  }
}

for (const group of groups) {
  group.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const key = group.dataset.choice;
    const value = button.dataset.value;
    if (key === 'dish') state.menu = [value];
    else if (key === 'menu') {
      state.menu = Object.keys(dishes).filter(id => id === value ? !state.menu.includes(id) : state.menu.includes(id));
    } else state[key] = ['length','prep'].includes(key) ? Number(value) : value;
    render(key);
  });
}
render();
