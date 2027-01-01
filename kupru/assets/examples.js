(() => {
  const byId = id => document.getElementById(id);
  const align = byId('align');
  if (align) {
    let aligned = false;
    align.addEventListener('click', () => {
      aligned = !aligned;
      // The drawing spans 40 m across 336 SVG units.
      byId('run-b').setAttribute('transform', aligned ? 'translate(0 0)' : 'translate(0 33.6)');
      byId('alignment-result').textContent = aligned
        ? 'Run A · 1,040 m  /  Run B · 1,040 m'
        : 'Run A · 1,040 m  /  Run B · 1,044 m';
      align.textContent = aligned ? 'Show original depths' : 'Align the curves';
    });
  }

  if (byId('volume')) {
    const controls = [...document.querySelectorAll('.adjust input')];
    function calculate() {
      controls.forEach(input => {
        const formatted = input.value + ' ' + input.dataset.unit;
        byId(input.id + '-value').textContent = formatted;
        input.setAttribute('aria-valuetext', formatted);
      });
      const [area,thickness,porosity] = controls.map(input => input.valueAsNumber);
      const total = area * 1e6 * thickness * (porosity / 100);
      byId('volume').textContent = Math.round(total).toLocaleString('en-US');

      // Horizontal dimensions grow with the square root of area.
      // Vertical relief is exaggerated to keep the layer visible.
      const scale = Math.sqrt(area / 4);
      const height = (7 * thickness) / scale;
      byId('rock').setAttribute('transform','translate(300 264) scale(' + scale + ')');
      const section = 'M-251 -' + height + ' 0 ' + (108-height) + ' 251 -' + height + 'V0L0 108 -251 0Z';
      byId('rock-side').setAttribute('d', section);
      byId('pores').setAttribute('d', section);
      byId('fleck').setAttribute('patternTransform', 'scale(' + Math.sqrt(12 / porosity) / scale + ')');
      byId('corner').setAttribute('d','M0 ' + (108-height) + 'V108');
      byId('lid').setAttribute('transform','translate(0 -' + height + ')');
      byId('dimension').setAttribute('d', 'M266 0h19m-9 0V-' + height + 'm-10 0h19');
    }
    controls.forEach(input => input.addEventListener('input',calculate));
    byId('reset').addEventListener('click', () => {
      controls.forEach(input => {input.value = input.defaultValue});
      calculate();
    });
    calculate();
  }

  const delivery = byId('delivery');
  if (delivery) {
    let included = false;
    // The final two lines each represent 25 cubic metres.
    const streams = [...document.querySelectorAll('.sankey .late')];
    const original = streams.map(line => line.getAttribute('d'));
    delivery.addEventListener('click', () => {
      included = !included;
      streams.forEach((line,i) => {
        const y = 15 + (38 + i) * 5.6 + 38;
        line.setAttribute('d', included ? original[i].split(' S')[0] + ' S530 ' + y + ' 720 ' + y : original[i]);
        line.setAttribute('stroke',included ? '#e18651' : '#fff3dc');
      });
      byId('missing').hidden = included;
      byId('shipped').textContent = included ? '700 m³' : '650 m³';
      byId('equation').textContent = included ? '600 + 400 − 700 − 300 = 0 m³' : '600 + 400 − 650 − 300 = 50 m³';
      byId('finding').textContent = included
        ? 'The delivery brings dispatches to 700 m³. The calculated closing stock now matches the tank reading of 300 m³.'
        : 'The tank holds 50 m³ less than the records suggest. A delivery slip for that amount arrived after the reporting cutoff.';
      delivery.textContent = included ? 'Remove late delivery' : 'Include late delivery';
    });
  }
})();
