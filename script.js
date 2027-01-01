// The weights describe the illustration only. Stop the walk at Company.
function setupChain() {
  const nodes = [...document.querySelectorAll('#chain .nodes g')];
  const choices = [[1, 1, 1, 0], [2, 2, 0], [3, 3, 1, 0]];
  const step = document.querySelector('#step');
  const log = document.querySelector('#log');
  const dot = document.querySelector('#dot');
  const trail = document.querySelector('#trail');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;

  function arrive(next) {
    const message = next === current ? 'Still at ' : next < current ? 'Back to ' : 'Now at ';
    const name = document.createElement('strong');
    name.textContent = nodes[next].querySelector('text').textContent;
    log.replaceChildren(message, name);

    nodes[current].classList.remove('at');
    current = next;
    nodes[current].classList.add('at');
    step.classList.toggle('restart', !choices[current]);
    step.querySelector('span').textContent = choices[current] ? 'Next step' : 'Start again';
    step.removeAttribute('aria-disabled');
  }

  step.addEventListener('click', () => {
    if (step.hasAttribute('aria-disabled')) return;
    const options = choices[current];
    if (!options) return arrive(0);

    const next = options[Math.floor(Math.random() * options.length)];
    if (reduceMotion.matches) return arrive(next);

    const edge = document.querySelector(`[data-edge="${current}-${next}"]`);
    const length = edge.getTotalLength();
    const duration = 380 + length * .9;
    const start = performance.now();
    // Keep focus on the button while the marker moves.
    step.setAttribute('aria-disabled', 'true');
    trail.setAttribute('d', edge.getAttribute('d'));

    function move(time) {
      const t = Math.max(0, (time - start) / duration);
      if (t >= 1 || reduceMotion.matches) {
        dot.setAttribute('visibility', 'hidden');
        trail.removeAttribute('d');
        arrive(next);
        return;
      }
      const progress = t * t * (3 - 2 * t);
      const point = edge.getPointAtLength(length * progress);
      trail.setAttribute('stroke-dashoffset', 1 - progress);
      dot.setAttribute('cx', point.x);
      dot.setAttribute('cy', point.y);
      dot.setAttribute('visibility', 'visible');
      requestAnimationFrame(move);
    }
    requestAnimationFrame(move);
  });
  document.querySelector('.run').hidden = false;
}

setupChain();
