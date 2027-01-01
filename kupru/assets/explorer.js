(() => {
  const byId = id => document.getElementById(id);
  const chart = document.querySelector('.log-chart');
  const plot = byId('plot');
  const cursor = byId('cursor');
  const choices = [...document.querySelectorAll('.choices button')];
  const tracks = [...chart.querySelectorAll('.track')];
  const labels = document.querySelectorAll('.depth-axis div span');
  const up = byId('shallower');
  const down = byId('deeper');
  const fields = [
    {position:p => p.gr / 150, label:p => p.gr + ' API'},
    {position:p => Math.log10(p.rt / .5) / 2, label:p => p.rt + ' Ω·m'},
    {position:p => p.phi / 35, label:p => p.phi + '%'}
  ];
  const format = depth => depth.toLocaleString('en-US');
  let current;
  let index = 60;
  let timer;
  function showDepth(next) {
    const data = current.samples;
    index = Math.min(data.length-1,Math.max(0,next));
    const p = data[index];
    const depth = format(p.depth) + ' m';
    byId('metres').textContent = depth;
    cursor.value = p.depth;
    cursor.setAttribute('aria-valuetext',depth);
    up.disabled = index === 0;
    down.disabled = index === data.length - 1;
    chart.style.setProperty('--ratio',index / (data.length-1));
    chart.style.setProperty('--cursor',index / (data.length-1)*100 + '%');
    tracks.forEach((track,i) => {
      track.querySelector('.sample-point').style.left = fields[i].position(p)*100 + '%';
      track.querySelector('.sample').textContent = fields[i].label(p);
    });
    let message;
    if (p.gr < 66 && p.rt > 8) {
      message = 'Gamma ray is lower and resistivity is higher here than at the top of this interval. The porosity estimate also rises.';
    } else if (p.gr > 80 && p.rt < 4) {
      message = 'Gamma ray is relatively high here. Resistivity stays near the low end of this interval. Look for a shift in both curves near the middle.';
    } else {
      message = 'The curves are changing here. Compare the readings a few metres above and below this point before placing a boundary.';
    }
    byId('summary').textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => {
      byId('spoken').textContent = current.name + ', ' + depth + '. Gamma ray ' +
        fields[0].label(p) + ', resistivity ' + p.rt + ' ohm metres, porosity ' + fields[2].label(p) + '.';
    },180);
  }
  function loadWell(i) {
    current = wells[i];
    const data = current.samples;
    cursor.min = data[0].depth;
    cursor.max = data[data.length-1].depth;
    choices.forEach((choice,j) => choice.setAttribute('aria-pressed',String(i===j)));
    labels.forEach((label,j) => label.textContent = format(data[j*20].depth));
    tracks.forEach((track,j) => {
      const line = 'M' + data.map((p,k) => (fields[j].position(p)*100).toFixed(2) + ',' + k).join(' ');
      track.querySelector('.line').setAttribute('d',line);
      track.querySelector('.wash').setAttribute('d',line+'L0 120V0Z');
    });
    showDepth(60);
  }
  choices.forEach((choice,i) => choice.addEventListener('click',() => loadWell(i)));
  up.addEventListener('click',() => showDepth(index-1));
  down.addEventListener('click',() => showDepth(index+1));
  cursor.addEventListener('input',() => showDepth(cursor.valueAsNumber - current.samples[0].depth));

  function sample(event) {
    const rect = plot.getBoundingClientRect();
    showDepth(Math.round((event.clientY - rect.top) / rect.height * (current.samples.length-1)));
  }
  plot.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    plot.setPointerCapture(event.pointerId);
    sample(event);
  });
  plot.addEventListener('pointermove', event => {
    if (plot.hasPointerCapture(event.pointerId)) sample(event);
  });
  let start = 1;
  try {
    const stored = sessionStorage.getItem('kupru-example');
    if (['0','1','2'].includes(stored)) start = Number(stored);
    sessionStorage.removeItem('kupru-example');
  } catch {}
  loadWell(start);
})();
