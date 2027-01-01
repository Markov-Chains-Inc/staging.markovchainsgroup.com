const panorama = document.querySelector('.panorama');
if (panorama) {
  const markers = panorama.querySelectorAll('.marker');
  const expand = (marker, open) => {
    marker.setAttribute('aria-expanded', String(open));
    document.getElementById(marker.getAttribute('aria-controls')).hidden = !open;
  };
  const close = () => markers.forEach(marker => expand(marker, false));
  close();
  panorama.classList.add('enhanced');
  panorama.querySelector('.hint').hidden = false;
  markers.forEach(marker => {
    marker.hidden = false;
    marker.addEventListener('focus', () => {
      if (marker.getAttribute('aria-expanded') === 'false') close();
    });
    marker.addEventListener('click', () => {
      const shouldOpen = marker.getAttribute('aria-expanded') === 'false';
      close();
      if (shouldOpen) expand(marker, true);
    });
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.feature')) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
  panorama.addEventListener('focusout', event => {
    if (!panorama.contains(event.relatedTarget)) close();
  });
}

const menu = document.querySelector('#main-nav');
const toggle = document.querySelector('.menu-toggle');
const narrow = window.matchMedia('(max-width: 760px)');
function setNavigation(open = false) {
  toggle.hidden = !narrow.matches;
  toggle.setAttribute('aria-expanded', String(open));
  menu.hidden = narrow.matches && !open;
}
menu.classList.add('js-nav');
setNavigation();
narrow.addEventListener('change', () => setNavigation());
toggle.addEventListener('click', () => setNavigation(menu.hidden));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && narrow.matches && !menu.hidden) {
    setNavigation();
    toggle.focus();
  }
});
document.addEventListener('click', event => {
  if (narrow.matches && !event.target.closest('.masthead')) setNavigation();
});

const mapSwitch = document.querySelector('.map-switch');
if (mapSwitch) {
  mapSwitch.hidden = false;
  mapSwitch.querySelectorAll('button').forEach(button => {
    const layer = document.getElementById(button.getAttribute('aria-controls'));
    button.addEventListener('click', () => {
      layer.hidden = !layer.hidden;
      button.setAttribute('aria-pressed', String(!layer.hidden));
    });
  });
}

const viewer = document.querySelector('.viewer');
if (viewer) {
  const depth = viewer.querySelector('#depth');
  const value = viewer.querySelector('output');
  const entries = viewer.querySelectorAll('.log-entry');
  const buttons = viewer.querySelectorAll('[data-interval]');
  const rock = viewer.querySelector('.core-art');
  let interval = -1;
  function inspect() {
    const metres = depth.valueAsNumber;
    const index = Math.min(entries.length - 1, Math.floor(metres));
    viewer.style.setProperty('--depth', metres / Number(depth.max) * 100 + '%');
    value.textContent = metres.toFixed(1) + ' m';
    const name = entries[index].querySelector('h2').textContent;
    depth.setAttribute('aria-valuetext', metres.toFixed(1) + ' metres, ' + name);
    if (index !== interval) {
      interval = index;
      entries.forEach((entry, i) => {
        entry.hidden = i !== index;
        buttons[i].setAttribute('aria-pressed', String(i === index));
      });
    }
  }
  depth.addEventListener('input', inspect);
  // The illustration and native range share one downhole scale.
  function pointAtRock(event) {
    const bounds = rock.getBoundingClientRect();
    depth.value = (event.clientX - bounds.left) / bounds.width * Number(depth.max);
    inspect();
  }
  rock.classList.add('interactive');
  rock.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    rock.setPointerCapture(event.pointerId);
    depth.focus({ preventScroll: true });
    pointAtRock(event);
  });
  rock.addEventListener('pointermove', event => {
    if (rock.hasPointerCapture(event.pointerId)) pointAtRock(event);
  });
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      depth.value = Number(button.dataset.interval) + 0.5;
      inspect();
    });
  });
  viewer.querySelectorAll('.cursor, .scrub, .readout, .intervals').forEach(el => {
    el.hidden = false;
  });
  inspect();
}
