(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const menu = one('.menu-switch');
  const nav = one('#navigation');
  const narrow = matchMedia('(max-width: 760px)');
  function showMenu(open) {
    menu.hidden = !narrow.matches;
    nav.hidden = narrow.matches && !open;
    menu.setAttribute('aria-expanded', open);
  }
  showMenu(false);
  narrow.addEventListener('change', () => showMenu(false));
  menu.addEventListener('click', () => showMenu(nav.hidden));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && narrow.matches && !nav.hidden) {
      showMenu(false);
      menu.focus();
    }
  });
  function closeOutside(event) {
    if (!menu.contains(event.target) && !nav.contains(event.target)) showMenu(false);
  }
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('click', closeOutside);

  const plans = {
    hearing: {
      job: 'Listen for a doorbell', source: 'Microphone', target: 'Indicator',
      split: [[258,302,354],[337,360,293]],
      options: ['Single ring','Double ring'],
      why: ['A single ring needs only a short sound record. The largest block looks for the chime in those samples.',
        'To recognise a pair, the chip needs to remember the first ring. The sound store takes up more of the plan.'],
      parts: [
        ['Sound input', 'A microphone signal enters here. This block turns it into a sequence of samples.', 'Sound', 'Samples'],
        ['Sound store', 'A short run of samples stays together so the next block can check the shape of the sound.', 'Samples', 'Sound record'],
        ['Chime detector', 'The detector looks for the rise and fade of a doorbell in the stored sound.', 'Sound record', 'Ring detected'],
        ['Light control', 'A match gives the device a signal to light an indicator. Someone can see the ring as well as hear it.', 'Ring detected', 'Light signal']
      ],
      changed: [
        null,
        ['Sound store', 'The store keeps a record of the first ring while the detector waits for the second.', 'Samples', 'Ring history'],
        ['Pair detector', 'Two rings close together count as a match. A single ring leaves the indicator off.', 'Ring history', 'Pair detected'],
        ['Light control', 'The indicator gets a signal only after the second ring in the pair.', 'Pair detected', 'Light signal']
      ]
    },
    seeing: {
      job: 'Find a printed dot', source: 'Image sensor', target: 'Mark signal',
      split: [[340,362,393],[268,271,416]],
      options: ['One dot','Spaced pair'],
      why: ['The image store holds rows of pixels so the detector can look for a dark dot on a light label.',
        'A pair adds a second test. More of the plan goes to comparing the positions of the dots.'],
      parts: [
        ['Pixel input', 'Rows of pixels arrive from an image sensor pointed at a printed label.', 'Image', 'Pixels'],
        ['Image store', 'Neighbouring rows stay together. The detector needs to see the whole dot, even when it spans several rows.', 'Pixels', 'Image patch'],
        ['Dot detector', 'Dark pixels surrounded by a lighter area are candidates for the printed dot.', 'Image patch', 'Dot found'],
        ['Mark signal', 'A match tells the device that the label has reached the reading point.', 'Dot found', 'Label present']
      ],
      changed: [
        null,
        ['Image store', 'Keep the positions of dark patches so the next block can compare them.', 'Pixels', 'Dot positions'],
        ['Spacing check', 'The detector checks for two dots at the expected distance from each other.', 'Dot positions', 'Pair found'],
        ['Mark signal', 'The device gets a label signal only when the spacing matches.', 'Pair found', 'Label present']
      ]
    },
    control: {
      job: 'Switch on a fan', source: 'Temperature sensor', target: 'Fan command',
      split: [[247,211,257],[303,305,240]],
      options: ['Immediate','Sustained heat'],
      why: ['The latest reading decides when to start the fan. A small store holds the temperature setting.',
        'A brief rise should leave the fan off. The larger store tracks a run of warm readings.'],
      parts: [
        ['Sensor input', 'A temperature sensor supplies the reading that the fan controller will use.', 'Sensor signal', 'Temperature'],
        ['Setting store', 'The controller holds the selected temperature limit alongside the most recent reading.', 'Temperature', 'Reading and limit'],
        ['Heat check', 'The comparison block asks whether the reading is above the chosen limit.', 'Reading and limit', 'Above limit'],
        ['Fan command', 'The device gets a request to start the fan. A separate driver would supply power to the motor.', 'Above limit', 'Start request']
      ],
      changed: [
        null,
        ['Reading store', 'Keep a run of readings together with the temperature limit.', 'Temperature', 'Reading history'],
        ['Heat check', 'Check whether the temperature stayed above the limit for the whole run.', 'Reading history', 'Sustained heat'],
        ['Fan command', 'Request a start only if the heat lasts. A single warm reading leaves the fan off.', 'Sustained heat', 'Start request']
      ]
    }
  };

  const query = new URLSearchParams(location.search);
  let task = Object.hasOwn(plans, query.get('task')) ? query.get('task') : 'hearing';
  let block = /^[1-4]$/.test(query.get('block')) ? Number(query.get('block')) - 1 : 0;
  let mode = Number(query.get('mode') === '1' && !!one('.explorer'));
  const base = document.body.dataset.root + 'assets/';
  function set(key, text) {
    all('[data-value="'+key+'"]').forEach(node => {
      if (node.textContent !== text) node.textContent = text;
    });
  }
  function press(key, value) {
    all('[data-'+key+']').forEach(el => el.setAttribute('aria-pressed', el.dataset[key] === String(value)));
  }
  function action(key, fn) {
    all('button[data-'+key+']').forEach(el => el.addEventListener('click', () => fn(el.dataset[key])));
  }
  function art(key, file) {
    all(key).forEach(img => {
      const url = base + file + '.svg';
      if (img.getAttribute('src') !== url) img.src = url;
    });
  }
  function css(el, values) {
    for (const [k,v] of Object.entries(values)) el.style.setProperty('--'+k, v+'%');
  }

  // The same four die rectangles drive the flat and oblique projections.
  function map(parts, split) {
    const [x,y,z] = split;
    const boxes = [[40,y+13,x-56,547-y],[40,40,x-56,y-53],
      [x+16,40,544-x,z-53],[x+16,z+13,544-x,547-z]];
    boxes.forEach(([u,v,w,h], i) => {
      const cx = (u+w/2)/600, cy = (v+h/2)/600;
      set('part'+i, parts[i][0]);
      all('.pin[data-pin="'+i+'"]').forEach(pin => {
        pin.setAttribute('aria-label', 'Block '+(i+1)+', '+parts[i][0]);
        css(pin, {
          left:42.218 + 44.8*(.94*cx-.61*cy), top:(85.24 + 448*(.37*cx+.57*cy))/6.85,
          'flat-x':24+51.968*cx, 'flat-y':5+51.968*cy/.685,
          'small-x':20+60.032*cx, 'small-y':5+60.032*cy/.685,
          cx:100*cx, cy:100*cy
        });
      });
      if (i === block) {
        all('.locator').forEach(node => css(node, {x:u/6,y:v/6,w:w/6,h:h/6}));
        // Centre the selection, keeping the zoomed lens inside the die.
        const side = Math.max(w,h)+54;
        const offset = center => -Math.min(600-side,Math.max(0,center-side/2))/6;
        all('.plot').forEach(node => {
          css(node,{dx:offset(u+w/2),dy:offset(v+h/2)});
          node.style.setProperty('--scale',600/side);
        });
      }
    });
  }
  // Test both briefs against the same inputs. The third sample never matches.
  const examples = {
    hearing: {
      art:['microphone','lamp'], title:'A doorbell you can see',
      samples:['One ring','Two rings','Knock'],
      results:[
        ['Chime detected','The sound matches the chime. The indicator lights up.'],
        ['Chime detected','The first ring is enough to light the indicator.'],
        ['No match','The knock fades too quickly to match this chime. The light stays off.'],
        ['Waiting for a pair','One chime reaches the store. Without a second ring, the light stays off.'],
        ['Pair detected','The second chime completes the pair. The indicator lights up.']
      ]
    },
    seeing: {
      art:['camera','mark-reader'], title:'A mark on a label',
      samples:['One dot','Two dots','Blank'],
      results:[
        ['Dot found','A dark spot stands out against the label. The device gets a mark signal.'],
        ['Dot found','The first dot triggers a mark signal without a spacing check.'],
        ['No dot','The label passes the sensor without a dark spot. No mark signal goes out.'],
        ['Missing dot','A lone dot cannot pass the spacing check. No signal goes out.'],
        ['Spacing correct','The dots are the expected distance apart. The device gets a mark signal.']
      ]
    },
    control: {
      art:['sensor','fan'], title:'A fan that reacts to heat',
      samples:['Brief rise','Steady heat','Cool'],
      results:[
        ['Above the limit','Even a short rise above the limit triggers a start request.'],
        ['Above the limit','The controller asks the fan to start as soon as the reading crosses the limit.'],
        ['Below the limit','The reading stays below the limit. The fan stays off.'],
        ['Short rise','The temperature drops back below the limit too soon. The fan stays off.'],
        ['Sustained rise','The readings stay high long enough to trigger a start request.']
      ]
    }
  };
  let sample = /^[0-2]$/.test(query.get('sample')) ? Number(query.get('sample')) : mode;
  function trace() {
    if (!one('.signal')) return;
    const example = examples[task];
    const [label,result] = example.results[sample===2 ? 2 : mode*3+sample];
    set('situation', example.title);
    ['first','second','third'].forEach((key,i) => set(key,example.samples[i]));
    set('trace',label);
    set('result',result);
    press('sample',sample);
    art('.source-art',example.art[0]);
    art('.target-art',example.art[1]);
    one('.signal').classList.toggle('quiet',sample === 2 || sample < mode);
    // Draw a sound envelope, brightness along a scan line, or a temperature history.
    function wave(x) {
      if (task === 'seeing') {
        const dots = [[300],[180,420],[]][sample];
        return 54 + (dots.some(center => Math.abs(x-center)<32) ? 110 : 0) + 2*Math.sin(x*.7);
      }
      if (task === 'control') {
        const climb = t => 101/(1+Math.exp(-t/12));
        const value = [climb(x-190)-climb(x-265),climb(x-174),0][sample];
        return 160-value + 3*Math.sin(x*.045)+Math.sin(x*.26);
      }
      const chime = t => t<0 ? 0 : 87*Math.sin(t*.33)*Math.exp(-t/103)*(1-Math.exp(-t/7));
      const knock = t => t<0 ? 0 : 90*Math.sin(t*.68)*Math.exp(-t/19);
      const value = sample === 2 ? knock(x-143) : chime(x-61)+(sample===1 ? chime(x-316) : 0);
      return 110 + value + Math.sin(x*.87)*1.4;
    }
    const path = one('.wave');
    path.setAttribute('d',Array.from({length:601},(_,x)=>(x?'L':'M')+x+' '+wave(x).toFixed(1)).join(''));
    if (one('[data-ready]') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      path.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:475});
    }
  }
  action('sample', value => {sample=Number(value);syncSelection();trace()});
  action('step', step => {block=(block+Number(step)+4)%4;render()});
  const zoom = one('.zoom');
  if (zoom) zoom.addEventListener('click', () => {
    const on = one('.desk').classList.toggle('magnified');
    zoom.setAttribute('aria-pressed',on);
    zoom.querySelector('span').textContent = on ? 'Zoom out' : 'Zoom in';
    all('.plot .pin').forEach(pin => pin.hidden = on);
  });

  function render() {
    const plan = plans[task];
    const parts = plan.parts.map((part,i) => mode && plan.changed[i] || part);
    const [name,detail,input,output] = parts[block];
    const values = {job:plan.job,source:plan.source,target:plan.target,num:block+1,block:name,detail,input,output,
      basic:plan.options[0],variant:plan.options[1],why:plan.why[mode]};
    for (const [key,value] of Object.entries(values)) set(key,String(value));
    press('task',task);
    press('pin',block);
    press('mode',mode);
    art('.surface',task+mode);
    map(parts,plan.split[mode]);
    syncSelection();
    document.body.dataset.example = task;
    if (!document.body.hasAttribute('data-ready')) trace();
    document.body.dataset.ready = '';
  }
  function syncSelection() {
    const search = '?task='+task+'&block='+(block+1)+(mode?'&mode=1':'')+(sample!==mode?'&sample='+sample:'');
    if (document.body.hasAttribute('data-ready') && location.protocol.startsWith('http')) {
      history.replaceState(null,'',search+location.hash);
    }
    all('a[href*="explorer/"]:not([data-fixed])').forEach(link => {
      const path = link.getAttribute('href').split('?')[0];
      link.setAttribute('href',path+search);
    });
  }
  action('task', choice => {task=choice;render();trace()});
  action('pin', choice => {block=Number(choice);render()});
  action('mode', choice => {mode=Number(choice);render();trace()});
  action('view', choice => {
    one('.scene').classList.toggle('flat', choice === '1');
    press('view',choice);
  });
  action('route', value => {
    const steps = [
      ['place','Place the terminals on opposite sides of a reserved area. The dotted line shows the connection we need.'],
      ['route','Run a wire around the reserved area. Another wiring layer could carry a different signal over this path.'],
      ['check','Check the gap between the new route and its neighbour against the spacing rule. A tight gap would send the wire back for another pass.']
    ];
    press('route',value);
    const [file,description] = steps[value];
    art('.route-art',file);
    one('.route-art').alt = ['Terminals and a reserved area.','A path bends around the reserved area.','A circle marks the gap between the wires.'][value];
    set('routeText',description);
  });
  action('cross', value => {
    const path = [
      ['Board trace','A copper line on the board carries the microphone signal to a metal foot.'],
      ['Lead','The foot is part of a metal strip that bends up and enters the package.'],
      ['Bond wire','A fine loop bridges the gap from the end of the lead to the die.'],
      ['Die pad','The wire lands on a metal patch at the edge of the silicon.'],
      ['Input circuit','The first circuit receives the signal and prepares it for the sound store.']
    ];
    press('cross',value);
    set('crossName',(+value+1)+' / '+path[value][0]);
    set('cross',path[value][1]);
  });
  function decision() {
    const [chime,alerts,test] = all('[data-switch]').map(key => key.getAttribute('aria-pressed')==='true');
    const match = chime && alerts;
    const on = match || test;
    [chime,alerts,test,match,on].forEach((bit,i) => all('[data-wire="'+i+'"]').forEach(wire => wire.classList.toggle('live',bit)));
    all('.gate-a').forEach(gate => gate.classList.toggle('live',match));
    all('.gate-o').forEach(gate => gate.classList.toggle('live',on));
    one('.bulb').classList.toggle('off',!on);
    set('lamp',on?'Light on':'Light off');
    set('verdict',test ? (match ? 'Both paths give a 1. The lamp would stay on with either path alone.' :
      'The test switch sends a 1 to the OR gate. The light comes on even though the AND gate gives 0.') :
      match ? 'The chime and the alert setting both give a 1. The indicator lights up.' :
      (chime ? 'Alerts are disabled.' : 'There is no chime.')+' With the test switch off, neither path can light the indicator.');
  }
  if (one('.circuit')) {
    all('[data-switch]').forEach(key => {
      key.disabled = false;
      key.addEventListener('click', () => {
        const bit = key.getAttribute('aria-pressed')==='false';
        key.setAttribute('aria-pressed',bit);
        key.querySelector('b').textContent = Number(bit);
        decision();
      });
    });
    decision();
  }
  if (one('.hero, .workbench')) render();
  all('[data-ui]').forEach(el => el.hidden=false);
})();
(() => {
  const bench = document.querySelector('.bench');
  if (!bench) return;

  const rules = {
    AND: (a, b) => a && b,
    OR: (a, b) => a || b,
    NOT: a => !a,
    XOR: (a, b) => a !== b,
    NAND: (a, b) => !(a && b),
    NOR: (a, b) => !(a || b)
  };
  const options = bench.querySelectorAll('.gate-options button');
  const inputs = [...bench.querySelectorAll('.input-line button')];
  const key = document.querySelectorAll('.gate-key dl > div');
  const diagram = bench.querySelector('.gate-drawing');
  const table = bench.querySelector('tbody');
  let index = 0;
  const signals = [1, 0];

  function render() {
    const name = options[index].textContent;
    const single = name === 'NOT';
    const compute = v => Number(rules[name](...v));
    const values = single ? [signals[0]] : signals;
    const result = compute(values);
    const rows = single ? [[0], [1]] : [[0,0], [0,1], [1,0], [1,1]];

    options.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    inputs.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(Boolean(signals[i])));
      button.textContent = signals[i];
      button.parentElement.classList.toggle('on', Boolean(signals[i]));
    });
    inputs[1].parentElement.hidden = single;
    bench.classList.toggle('single', single);
    diagram.querySelector('svg').replaceWith(key[index].querySelector('svg').cloneNode(true));
    diagram.querySelector('strong').textContent = name;
    bench.querySelector('output').value = result;
    bench.querySelector('.out-line').classList.toggle('on', Boolean(result));

    bench.querySelector('th:nth-child(2)').hidden = single;
    table.replaceChildren();
    for (const row of rows) {
      const tr = table.insertRow();
      for (const bit of [...row, compute(row)]) tr.insertCell().textContent = bit;
      if (row.every((value, i) => value === values[i])) {
        tr.className = 'chosen';
        tr.setAttribute('aria-current', 'true');
      }
    }

    const readout = bench.querySelector('.reading');
    const gate = document.createElement('strong');
    const output = document.createElement('strong');
    gate.textContent = name;
    output.textContent = result;
    const rule = key[index].querySelector('dd').textContent.slice(0, -1);
    readout.replaceChildren(gate, ' with ' + (single ? 'input ' : 'inputs ') +
      values.join(' and ') + ' gives ', output, '. ' + rule + ' for the output to be 1.');
  }

  options.forEach((button, i) => button.addEventListener('click', () => {
    index = i;
    render();
  }));
  inputs.forEach((button, i) => {
    button.disabled = false;
    button.addEventListener('click', () => {
      signals[i] = 1 - signals[i];
      render();
    });
  });
  render();
  bench.querySelector('.gate-options').hidden = false;
  bench.querySelector('.instructions').hidden = false;
})();
