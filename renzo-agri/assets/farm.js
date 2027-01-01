// A seasonal snapshot per plot. Water and labour rates are examples per hectare.
(() => {
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  const plots = ['A', 'B', 'C'];
  const area = [2, 1, 1];
  const defaults = ['wheat', 'tomatoes', 'clover'];
  const record = (pattern, mm, days, rest, task, note) => ({pattern, mm, days, rest, task, note});
  const crops = {
    wheat: [
      record(4, 30, 3, false, 'Check the wheat', 'Look for gaps in the stand and check moisture as the ears form.'),
      record(0, 0, 2, false, 'Harvest the wheat', 'Cut the grain and leave the stubble to protect the soil.'),
      record(5, 0, 3, false, 'Sow winter wheat', 'Drill seed into the prepared rows while the ground is workable.'),
      record(6, 0, 1, false, 'Inspect the seedlings', 'Look for standing water where the young plants are struggling.')
    ],
    tomatoes: [
      record(5, 60, 12, false, 'Plant tomatoes', 'Cut the winter cover, set out seedlings and lay drip lines.'),
      record(1, 180, 26, false, 'Pick ripe tomatoes', 'Water the rows and pick in several passes as the fruit ripens.'),
      record(5, 0, 4, true, 'Sow a cover crop', 'Clear the old vines and sow a cover to hold soil through winter.'),
      record(6, 0, 1, true, 'Check winter cover', 'Leave the living cover in place. Check for gaps after heavy rain.')
    ],
    clover: [
      record(4, 0, 2, true, 'Check clover growth', 'Inspect thin patches and see how well the roots hold the surface.'),
      record(2, 0, 1, true, 'Mow the clover', 'Keep this plot out of food production and leave the cuttings on the ground.'),
      record(2, 0, 2, true, 'Reseed bare patches', 'Look for exposed soil and fill the gaps after the first rains.'),
      record(6, 0, 1, true, 'Rest the field', 'Leave the ground covered and inspect the field edge on foot.')
    ],
    chickpeas: [
      record(5, 20, 4, false, 'Sow chickpeas', 'Wait for workable ground, then sow and watch for emerging shoots.'),
      record(3, 20, 4, false, 'Gather dry pods', 'Check moisture during pod fill. Harvest when the pods dry.'),
      record(7, 0, 1, true, 'Leave the stems', 'Spread the dry crop remains over the surface after harvest.'),
      record(7, 0, 1, true, 'Check the stubble', 'Keep heavy wheels off wet ground and look for signs of runoff.')
    ]
  };
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const show = (selector, text) => { $(selector).textContent = text; };
  const title = word => word[0].toUpperCase() + word.slice(1);
  const number = value => value.toLocaleString('en-GB');
  const labour = value => value + (value === 1 ? ' day' : ' days');
  const planner = !!$('.workbench');
  const params = new URLSearchParams(location.search);
  const mix = (params.get('crops') || '').split(',');
  const valid = name => Object.hasOwn(crops, name);
  const state = {
    plot: Math.max(0, plots.indexOf(params.get('plot'))),
    season: seasons.includes(params.get('season')) ? params.get('season') : 'summer',
    mix: planner && mix.length === 3 && mix.every(valid) ? mix : defaults.slice(),
    dry: planner && params.get('rain') === 'dry'
  };
  const readings = season => state.mix.map((crop, index) => {
    const plan = crops[crop][seasons.indexOf(season)];
    return {...plan, crop, water: plan.mm * area[index] * (state.dry ? 15 : 10),
      work: plan.days * area[index], cover: plan.rest ? area[index] : 0};
  });
  const sum = (values, key) => values.reduce((n, item) => n + item[key], 0);
  const annual = () => seasons.map(season => {
    const entries = readings(season);
    return {season, water: sum(entries, 'water'), work: sum(entries, 'work'), cover: sum(entries, 'cover')};
  });
  const baseline = defaults.reduce((total, crop, i) => ({
    water: total.water + sum(crops[crop], 'mm') * area[i] * 10,
    work: total.work + sum(crops[crop], 'days') * area[i]
  }), {water: 0, work: 0});
  // All bars in each column share one scale, even after replanting.
  const hectares = area.reduce((a, b) => a + b);
  const maxRate = key => Math.max(...Object.values(crops).flat().map(plan => plan[key]));
  const limits = [hectares * maxRate('mm') * 15, hectares, hectares * maxRate('days')];
  const difference = (n, unit) => {
    if (n === 0) return unit === 'days' ? 'the same labour' : 'the same water use';
    const amount = unit === 'days' ? labour(Math.abs(n)) : number(Math.abs(n)) + ' m³';
    return amount + (n < 0 ? (unit === 'days' ? ' fewer' : ' less') : ' more');
  };
  function compareYear() {
    const rows = annual();
    rows.forEach(({season, water, work, cover}, i) => {
      const row = $('#season-rows').children[i];
      [number(water) + ' m³', cover + ' ha', labour(work)].forEach((value, k) => {
        const cell = row.children[k+1];
        cell.textContent = value;
        const portion = [water, cover, work][k] / limits[k];
        cell.style.setProperty('--portion', (portion * 100) + '%');
      });
      row.setAttribute('aria-pressed', season === state.season);
    });
    const water = sum(rows, 'water');
    const work = sum(rows, 'work');
    const peak = rows.filter(r => r.work === Math.max(...rows.map(v => v.work)));
    const heaviest = peak.length === 1 ? title(peak[0].season) + ' takes the most work.' :
      peak.length === 4 ? 'Work is evenly spread.' : peak.map(r => title(r.season)).join(' and ') + ' are busiest.';
    let text = 'Over the year, this mix takes ' + number(water) + ' m³ of irrigation and ' + labour(work) + ' of work. ' + heaviest;
    if (state.dry || state.mix.join() !== defaults.join()) {
      text += ' Compared with the starting example under usual rain, that’s ' + difference(water - baseline.water, 'm³') + ' and ' + difference(work - baseline.work, 'days') + '.';
    }
    show('#annual', text);
  }
  function updatePlanner(entries, selected) {
    const {plot, mix, season, dry} = state;
    all('[data-field]').forEach(field => {
      const i = plots.indexOf(field.dataset.field);
      field.setAttribute('fill', 'url(#crop-' + plots[i] + '-' + entries[i].pattern + ')');
    });
    all('[data-crop]').forEach(b => b.setAttribute('aria-pressed', b.dataset.crop === mix[plot]));
    all('[data-sky]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.sky === 'dry') === dry));
    $('#plot-title').innerHTML = 'Plot ' + plots[plot] + ' <span>' + area[plot] + ' ha</span>';
    show('#plot-info', selected.note);
    const use = selected.rest ? 'Soil at rest' : 'Food crop';
    show('#plot-totals', use + ' · ' + number(selected.water) + ' m³ · ' + labour(selected.work));
    show('#period', title(season) + ' on the farm');
    show('#jobs-heading', title(season) + ' jobs');
    all('.jobs li').forEach((row, i) => {
      const {crop, task, work} = entries[i];
      row.children[0].textContent = plots[i] + ' · ' + title(crop);
      row.children[1].textContent = task;
      row.children[2].textContent = labour(work);
    });
    const water = sum(entries, 'water'), rest = sum(entries, 'cover');
    show('#water', number(water) + ' m³');
    show('#rest', rest + ' ha');
    show('#work', labour(sum(entries, 'work')));
    const high = Math.max(...entries.map(p => p.water));
    const thirsty = plots.filter((_, i) => entries[i].water === high);
    const irrigation = high === 0 ? 'No irrigation is planned this season.' : thirsty.length === 1 ?
      'Plot ' + thirsty[0] + ' uses ' + number(high) + ' m³ of the water budget.' :
      'Plots ' + thirsty.join(' and ') + ' each take ' + number(high) + ' m³ of irrigation.';
    const resting = ['Every plot carries a food crop.', 'One hectare has a break from food production.',
      'Half the farm has a break from food production.', 'Only one hectare carries a food crop.',
      'All three plots are resting from food production.'];
    show('#outcome', irrigation + ' ' + resting[rest]);
    $('#rates').innerHTML = '<p>Example rates per hectare in ' + season + ' under ' + (dry ? 'drier conditions' : 'usual rain') + '</p>' +
      Object.keys(crops).map(crop => {
        const {mm, days, rest} = crops[crop][seasons.indexOf(season)];
        return '<p>' + title(crop) + ' · ' + mm * (dry ? 1.5 : 1) + ' mm · ' + labour(days) + (rest ? ' · Rest' : ' · Food crop') + '</p>';
      }).join('');
    compareYear();
  }
  function update() {
    const {season, plot, mix, dry} = state;
    const values = readings(season);
    const current = values[plot];
    all('[data-season]').forEach(b => b.setAttribute('aria-pressed', b.dataset.season === season));
    all('[data-plot]').forEach((b, i) => {
      b.setAttribute('aria-pressed', i === plot);
      b.setAttribute('aria-label', 'Plot ' + plots[i] + ', ' + title(mix[i]));
      b.querySelector('b').textContent = title(mix[i]);
    });
    show('#job', current.task);
    const query = '?plot=' + plots[plot] + '&season=' + season;
    if (planner) {
      updatePlanner(values, current);
      const options = '&crops=' + mix.join(',') + (dry ? '&rain=dry' : '');
      if (location.protocol !== 'file:') history.replaceState(null, '', query + options + location.hash);
    } else {
      const farm = $('.farm');
      farm.dataset.active = plots[plot];
      if (farm.dataset.view !== season) {
        farm.dataset.view = season;
        // Leave the previous landscape in place until its replacement has decoded.
        const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        all('.vista .previous').forEach(layer => layer.remove());
        for (const image of all('.vista img')) {
          const previous = image.cloneNode();
          if (motion) {
            previous.alt = '';
            previous.classList.add('previous');
            image.after(previous);
          }
          image.src = image.src.split('#')[0] + '#' + season;
          if (motion) image.decode().then(() => {
            if (!previous.isConnected) return;
            const fade = previous.animate({opacity: [1, 0]}, {duration: 350, easing: 'ease-out'});
            fade.onfinish = () => previous.remove();
          }).catch(() => previous.remove());
        }
      }
      const scene = {
        spring: 'workers setting out young tomato plants next to the stream',
        summer: 'a combine harvesting wheat and people picking tomatoes',
        autumn: 'a tractor in the wheat field and workers sowing winter cover',
        winter: 'people checking seedlings and walking the edge of a clover field'
      };
      $('.fields').alt = 'Example farm in ' + season + ' with ' + scene[season] + '.';
      show('#plot-info', 'Plot ' + plots[plot] + ' · ' + area[plot] + ' ha · ' + labour(current.work) + ' of work');
      if (location.protocol !== 'file:' && (location.search || season !== 'summer' || plot !== 0)) {
        history.replaceState(null, '', query + location.hash);
      }
      all('a[data-plan]').forEach(a => a.setAttribute('href', './planner/' + query));
    }
  }
  if (planner) {
    all('[data-field]').forEach(field => {
      field.addEventListener('click', () => {
        $('[data-plot="' + field.dataset.field + '"]').click();
      });
    });
    seasons.forEach(season => {
      const row = document.createElement('button');
      row.type = 'button';
      row.dataset.season = season;
      row.innerHTML = '<span>' + title(season) + '</span><span></span><span></span><span></span>';
      $('#season-rows').append(row);
    });
    $('.reset').addEventListener('click', () => {
      Object.assign(state, {season:'summer', plot:0, mix:defaults.slice(), dry:false});
      update();
    });
  }
  for (const b of all('[data-season], [data-plot], [data-crop], [data-sky]')) {
    b.addEventListener('click', () => {
      const {season, plot, crop, sky} = b.dataset;
      if (season) state.season = season;
      if (plot) state.plot = plots.indexOf(plot);
      if (crop) state.mix[state.plot] = crop;
      if (sky) state.dry = sky === 'dry';
      update();
    });
  }
  update();
  all('.season-switch, .markers, .crop-buttons, .weather, .reset').forEach(el => el.hidden = false);
})();
