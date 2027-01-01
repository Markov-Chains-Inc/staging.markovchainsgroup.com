// Each asset has its own dated work order. A transition changes the queue,
// equipment view, ledger and model together. Nothing leaves this page.
(() => {
  const root = document.querySelector('.ops');
  const $ = selector => root.querySelector(selector);
  const scene = $('.scene');
  const model = window.OkaModel?.for(scene);
  const narrow = matchMedia('(max-width:1059px)');
  const properties = window.OkaWork;
  const selector = $('#ops-property');
  const tower = 'sao-paulo';
  const sessions = new Map();
  let slug, property, parts, ids, part, hour, camera, orders, history, view, initialAngle;
  const isTower = () => slug === tower;
  const count = n => n.toLocaleString('en-US');
  const money = value => '$' + value.toLocaleString('en-US', {minimumFractionDigits: value % 1 ? 2 : 0});
  const pair = n => String(n).padStart(2, '0');
  const level = floor => floor ? 'Level ' + pair(floor) : isTower() ? 'Lobby' : 'Ground';
  const place = o => o.place || level(o.floor);
  const button = (label, attrs) => '<button type="button" ' + attrs + '>' + label + '</button>';
  const row = (key, value) => '<div class="ops-data"><dt>' + key + '</dt><dd>' + value + '</dd></div>';
  const dot = '<i class="ops-dot" aria-hidden="true"></i>';
  const stages = ['Inspection due','Inspected','Comparing','For approval','Approved','Scheduled','Work done','Verified','Closed'];
  const queue = ['Open issues','Approvals','Work orders','Planned maintenance','Closed orders'];
  const fresh = () => Object.fromEntries(ids.map(id => [id, {stage:parts[id].review ? 3 : 0, choice:0, delay:0}]));

  // A shared fund records each invoice once. Its allocation shows who bears
  // that charge. All example amounts divide exactly to the cent.
  const rules = {
    residential:[100,'Homes only'],
    retail:[0,'Shops only'],
    gardens:[75,'Irrigated area'],
    bays:[60,'Assigned parking bays']
  };
  function shares(o, amount) {
    const [percent, label] = rules[o.allocation] || rules.residential;
    const homes = amount * percent / 100;
    return {homes, shops:amount - homes, percent, label, members:o.members || property.homes};
  }
  function breakdown(o) {
    if (isTower()) return row('Per home',money(o.paid/property.homes));
    const preview = o.stage >= 2 && o.stage < 7;
    const amount = preview ? o.cap : o.stage === 7 ? o.price : o.paid;
    const {homes,shops,percent,label,members} = shares(o,amount);
    let html = '';
    if (property.shops) {
      html += row('Cost basis',label);
      if (amount) {
        html += (o.paid ? '' : row(preview ? 'At the limit' : 'Invoice', money(amount))) +
          row('Homes · ' + percent + '%',money(homes)) +
          row('Shops · ' + (100-percent) + '%',money(shops)) +
          row('Per home · ' + members,money(homes/members)) +
          row('Per shop · ' + property.shops,money(shops/property.shops));
      } else if (percent && percent < 100) {
        html += row('Homes',percent + '%') + row('Shops',(100-percent) + '%');
      }
    } else {
      html += row(o.payer || 'Cost group',count(members) + ' homes');
      if (amount) html += row(preview ? 'Limit per home' : 'Per home',money(homes/members));
    }
    return html;
  }

  function order(id) {
    const asset = parts[id], entry = orders[id];
    const {stage, choice, delay} = entry;
    const [repair, cap, price, scope] = asset.choices[choice];
    const booked = asset.start + 4 + delay;
    const days = [asset.start,asset.start+1,asset.start+1,asset.start+1,asset.start+2,booked,booked,booked+1,booked+1];
    const held = stage >= 4 && stage < 8 ? cap : 0;
    const paid = stage === 8 ? price : 0;
    const group = stage === 0 ? (asset.priority ? 0 : 3) : stage === 3 ? 1 : stage === 8 ? 4 : 2;
    return {...asset,...entry, id, repair, cap, price, scope, days, booked, paid, held, group, day:days[stage]};
  }

  function selectButtons(key, value) {
    root.querySelectorAll('button[data-' + key + ']').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === value));
  }

  function showList() {
    const rows = ids.map(order), {fund} = property;
    let held = 0, paid = 0;
    rows.forEach(item => {held += item.held; paid += item.paid});
    const dotLabel = label => dot + label;
    $('.ops-budget').innerHTML =
      '<div class="ops-flex"><h3>Available</h3><strong>' + money(fund - held - paid) + '</strong></div>' +
      '<div class="ops-fund" aria-hidden="true"><span style="width:' + held/fund*100 + '%"></span><span style="width:' + paid/fund*100 + '%"></span></div>' +
      '<dl>' + row(dotLabel('Committed'),money(held)) + row(dotLabel('Paid'),money(paid)) + '</dl>';

    function item(o) {
      let title = o.issue, sub = o.area || place(o), mark = 'Day ' + o.day, high = false;
      if (view === 'assets') {
        title = o.name;
        mark = o.stage >= 7 ? 'Normal' : o.priority || o.review ? 'Check' : 'Stable';
        high = mark === 'Check';
      } else if (view === 'ledger') {
        title = o.stage < 3 ? o.name : o.repair;
        mark = money(o.stage === 3 ? o.cap : o.held + o.paid);
        sub = o.paid ? 'Paid' : o.held ? 'Committed' : o.stage === 3 ? 'Proposed' : 'Unpriced';
      } else if (o.group === 0) {
        mark = o.priority;
        high = mark === 'High';
      } else if (o.group === 1) {
        title = o.repair;
        mark = money(o.cap);
      } else if (o.group === 2 || o.group === 4) {
        title = o.stage >= 4 ? o.repair : o.issue;
        sub = stages[o.stage];
      }
      return button('<span>' + title + '<small>' + o.code + ' · ' + sub + '</small></span>' +
        '<span class="ops-mark' + (high ? ' ops-high' : '') + '">' + (high ? dot : '') + mark + '</span>',
        'class="ops-item" data-part="' + o.id + '" aria-pressed="' + (part === o.id) + '"');
    }
    const heading = (label, right) => '<h3>' + label + '<span>' + right + '</span></h3>';
    if (view === 'queue') {
      $('.ops-list').innerHTML = queue.map((label, index) => {
        const set = rows.filter(o => o.group === index).sort((a,b) => a.day - b.day);
        return set.length ? heading(label,pair(set.length)) + set.map(item).join('') : '';
      }).join('');
    } else {
      $('.ops-list').innerHTML = (view === 'ledger' ? heading('Maintenance fund',money(fund)) : heading('Condition',pair(rows.length))) +
        rows.map(item).join('') + (view === 'ledger' ? '<p class="ops-note">An approval sets money aside. Closing the order releases any unused amount.</p>' : '');
    }
    if (property.shops && view === 'ledger') {
      const allocation = (heading,key,total) => {
        const homes = rows.reduce((sum,o) => sum + shares(o,o[key]).homes,0);
        return '<h3>' + heading + '<span>' + money(total) + '</span></h3>' +
          '<dl class="ops-groups">' + row('Homes',money(homes)) + row('Shops',money(total-homes)) + '</dl>';
      };
      $('.ops-list').insertAdjacentHTML('afterbegin',
        allocation('Committed','held',held) + allocation('Paid','paid',paid));
    }
    selectButtons('view', view);
    $('[data-op="undo"]').disabled = !history.length;
  }

  // The chart and selected model trace use the same hourly sample.
  function readings(o) {
    const sample = h => {
      const expected = o.expected(h), difference = o.stage >= 7 ? 0 : o.excess(h);
      return {expected, actual:Number((expected + difference).toFixed(1)), difference};
    };
    const {actual, expected, difference} = sample(hour);
    const label = 'Day ' + pair(o.day) + ' · ' + pair(hour) + ':00';
    const measure = (caption,value,high) => '<div class="ops-reading' + (high ? ' ops-high' : '') + '"><span>' + caption + '</span>' +
      value + ' <small>' + o.unit + '</small></div>';
    $('.ops-readings h3').textContent = o.measure;
    $('.ops-readings output').textContent = label;
    $('[data-op="earlier"]').disabled = hour === 0;
    $('[data-op="later"]').disabled = hour === 23;
    $('#ops-time').value = hour;
    $('#ops-time').setAttribute('aria-valuetext',label + ', ' + actual + ' ' + o.unit + ', expected ' + expected + ' ' + o.unit);
    $('.ops-measures').innerHTML = measure('Shadow', actual, difference) + measure('Expected',expected);
    const values = Array.from({length:24}, (_,i) => sample(i));
    const max = Math.max(1,...values.map(v => Math.max(v.actual, v.expected)));
    const x = i => 300 * i / 23, y = n => 55 - n * 47 / max;
    const line = key => values.map((val,i) => x(i).toFixed(1) + ',' + y(val[key]).toFixed(1)).join(' ');
    const color = values.some(v => v.difference) ? 'var(--alert)' : 'var(--ink)';
    $('.ops-plot svg').innerHTML =
      '<path d="M0 55H300M0 29H300M0 3H300" stroke="var(--hair)" stroke-width="1"/>' +
      '<polyline points="' + line('actual') + '" stroke="' + color + '"/>' +
      '<polyline points="' + line('expected') + '" stroke="var(--blue)" stroke-dasharray="4 3"/>' +
      '<path d="M' + x(hour) + ' 0v62" stroke="var(--muted)" stroke-width="1"/>' +
      '<circle cx="' + x(hour) + '" cy="' + y(actual) + '" r="4" fill="' + color + '" stroke="white"/>';
    model?.set({hour, alert:!!difference});
  }

  function showModel(changes, smooth = false) {
    Object.assign(camera, changes);
    selectButtons('layer',camera.layer);
    selectButtons('system',camera.system);
    $('.ops-spread').hidden = camera.layer !== 'all';
    $('#ops-offset').value = camera.spread;
    $('#ops-offset').setAttribute('aria-valuetext',camera.spread ? camera.spread + '% separated' : 'Aligned');
    selectButtons('scale', camera.focus === 'building' ? 'building' : camera.focus ? 'part' : 'site');
    const floorLabel = camera.floor === property.roof ? 'Roof' : level(camera.floor);
    const section = camera.floor < parts[part].floor ? 'Below ' + parts[part].code : 'Section';
    $('.ops-section label').textContent = section;
    $('.ops-section output').textContent = floorLabel;
    $('#ops-floor').value = camera.floor;
    $('#ops-floor').setAttribute('aria-valuetext',section + ', ' + floorLabel);
    model?.set({...camera, part}, smooth);
  }
  function locate() {
    showModel({floor:parts[part].floor, system:parts[part].system, focus:true, spread:0, layer:'all'});
  }

  function showTask(o) {
    const cap = money(o.cap), price = money(o.price);
    let options = '';
    function choose(label, prop, values) {
      return '<div role="group" aria-label="' + label + '" class="ops-options">' +
        values.map(([title,sub],i) => button(title + '<small>' + sub + '</small>',
          'data-' + prop + '="' + i + '" aria-pressed="' + (o[prop] === i) + '"')).join('') + '</div>';
    }
    if (o.stage === 2) options = choose('Proposed repair', 'choice', o.choices.map(([title,limit]) => {
      const {homes,shops,members} = shares(o,limit);
      const detail = [homes && money(homes/members) + ' per home', shops && money(shops/property.shops) + ' per shop'].filter(Boolean).join('<br>');
      return [title, money(limit) + ' limit<br>' + detail];
    }));
    if (o.stage === 4) options = choose('Visit date', 'delay', [['Day ' + (o.start + 4),'Morning'],['Day ' + (o.start + 5),'Afternoon']]);
    const {homes,shops,members} = shares(o,o.price);
    const charges = [homes && money(homes) + ' to ' + count(members) + ' homes' + (o.payer ? ' (' + o.payer + ')' : '') + ' at ' + money(homes/members) + ' each',
      shops && money(shops) + ' to ' + property.shops + ' shops at ' + money(shops/property.shops) + ' each'].filter(Boolean).join(' and ');
    const settled = isTower() ? 'Each of the 40 homes owes ' + money(o.price/40) + '.' : 'The invoice assigns ' + charges + '.';
    const [title, text, action] = [
      [o.priority ? o.issue : 'Planned service', o.note, 'Request inspection'],
      ['Inspection report', o.result, 'Compare options'],
      ['Repair options', o.scope, 'Send for approval'],
      ['Board review', o.repair + ' · ' + cap + ' limit. ' + o.scope, 'Record board approval'],
      ['Schedule work', 'The board committed ' + cap + ' for this repair. Choose a visit.', 'Book day ' + o.booked],
      ['Work order · Day ' + o.booked, o.repair + ' booked for the ' + (o.delay ? 'afternoon' : 'morning') + '. Record the technician’s visit after the work is done.', 'Record completed work'],
      ['Awaiting verification', 'The technician reports the work is complete. Compare the next day’s readings with the model before closing.', 'Check day ' + (o.booked+1) + ' readings'],
      ['Readings match', 'The manager can now close the order. The ' + price + ' invoice is ' + money(o.cap-o.price) + ' below the approved limit.', 'Close order and pay ' + price],
      ['Order closed', 'The manager paid ' + price + ' and released ' + money(o.cap-o.price) + '. ' + settled]
    ][o.stage];
    const tag = o.priority && o.stage < 3 ? o.priority + ' priority' : 'Day ' + o.day;
    $('.ops-task').innerHTML = '<div class="ops-flex"><h3 tabindex="-1">' + title + '</h3><span class="ops-state' +
      (o.priority === 'High' && o.stage < 3 ? ' ops-high' : '') + '">' + tag + '</span></div>' +
      options + '<p>' + text + '</p>' +
      (action ? button(action, 'class="ops-action" data-op="advance"') : '') +
      (o.stage === 3 ? button('Review other option','class="ops-back" data-op="revise"') : '');
    const amount = o.paid ? price + ' paid' : o.held ? cap + ' held' : o.stage === 3 ? cap + ' proposed' : '$0 held';
    const log = [
      o.priority || o.review ? o.issue + ' flagged.' : o.issue + ' due.',
      o.result, '', o.repair + ' submitted to the board.',
      'Board approved up to ' + cap + '.', 'Visit booked.', 'Technician completed the work.',
      'The manager checked the readings.', price + ' paid.'
    ];
    const lines = log.slice(0,o.stage+1).map((entry,i) => entry ? '<li><span>Day ' + o.days[i] + '</span>' + entry + '</li>' : '').join('');
    const detailOpen = $('.ops-record details')?.open;
    $('.ops-record').innerHTML = '<details' + (detailOpen ? ' open' : '') + '><summary>Order history<span>' + amount +
      '</span></summary><ol>' + lines + '</ol></details><dl>' +
      row('Approval limit',o.stage >= 4 ? cap : o.stage === 3 ? 'Pending' : 'Not requested') +
      (o.id === 'riser' && o.choice === 0 && o.stage === 8 ? row('Seal','$40') + row('Labour','$160') : '') +
      (o.id === 'irrigation' && o.choice === 0 && o.stage >= 7 ? row('Parts','$600') + row('Labour','$1,800') : '') +
      row('Paid',money(o.paid)) + breakdown(o) + '</dl>';
  }

  function render(announce = true) {
    const o = order(part);
    $('#ops-part').value = part;
    $('.ops-name h2').textContent = o.name;
    const location = place(o) + (o.place && o.floor && o.floor !== property.roof && o.place !== level(o.floor) ? ' · ' + level(o.floor) : '');
    $('.ops-name p').textContent = o.code + ' · ' + location;
    const {percent,label} = shares(o,0);
    $('.ops-payers').textContent = property.shops ? percent && percent < 100 ?
      'Shared site · ' + percent + '% homes · ' + (100-percent) + '% shops' : label : '';
    showList();
    readings(o);
    showTask(o);
    if (announce) $('#ops-update').textContent = [o.name, location, $('.ops-payers').textContent, $('.ops-task').innerText].filter(Boolean).join('. ');
  }

  function select(id, frame = true, link = true, system) {
    if (!ids.includes(id)) return;
    part = id;
    hour = parts[part].hour;
    if (frame) locate();
    else showModel({system:system || (isTower() ? parts[part].system : 'all'), floor:property.roof, focus:false,
      layer:system && camera.layer !== 'twin' ? 'all' : camera.layer});
    if (link) {
      const hash = '#' + (isTower() ? part : slug + '-' + part);
      if (location.hash !== hash) window.history.replaceState(null,'',hash);
    }
    render();
    $('.ops-inspect').scrollTop = 0;
  }
  function transition(revise) {
    const o = order(part);
    if (o.stage === 8) return;
    history.push({part, entry:{...orders[part]}});
    orders[part].stage += revise ? -1 : 1;
    hour = o.hour;
    if (o.stage === 0 || o.stage === 5) locate();
    if (o.stage === 6) showModel({layer:'all',spread:0});
    render();
    ($('.ops-options [aria-pressed="true"]') || $('.ops-action') || $('.ops-task h3')).focus();
  }

  root.addEventListener('click',event => {
    const hit = event.target.closest('button');
    if (!hit) return;
    const d = hit.dataset;
    if (d.part) {
      select(d.part);
      if (narrow.matches) {
        $('#ops-part').focus({preventScroll:true});
        $('.ops-view').scrollIntoView({block:'start'});
      } else {
        $('[data-part="' + part + '"]').focus({preventScroll:true});
      }
    }
    if (d.view) {
      view = d.view;
      showList();
      $('.ops-list').scrollTop = 0;
    }
    if (d.layer) showModel({layer:d.layer});
    if (d.scale === 'site') showModel({floor:property.roof,focus:false});
    if (d.scale === 'building') showModel({floor:property.roof,focus:'building',spread:0});
    if (d.scale === 'part') locate();
    if (d.system === 'all') showModel({system:'all',floor:property.roof,focus:false});
    else if (d.system) {
      const target = parts[part].system === d.system ? part : ids.find(id => parts[id].system === d.system);
      select(target, isTower(), true, d.system);
    }
    if (d.choice || d.delay) {
      const prop = d.choice ? 'choice' : 'delay';
      orders[part][prop] = Number(d[prop]);
      showTask(order(part));
      $('.ops-options [aria-pressed="true"]').focus({preventScroll:true});
      $('#ops-update').textContent = $('.ops-task p').textContent;
    }
    switch (d.op) {
      case 'advance': case 'revise': transition(d.op === 'revise'); break;
      case 'undo': {
        const previous = history.pop();
        if (!previous) break;
        orders[previous.part] = previous.entry;
        select(previous.part);
        if (!history.length) $('[data-op="restart"]').focus();
        break;
      }
      case 'restart':
        sessions.delete(slug);
        openProperty(slug);
        window.history.replaceState(null,'','#' + slug);
        break;
      case 'left': model?.turn(-15); break;
      case 'right': model?.turn(15); break;
      case 'locate': locate(); break;
      case 'wide': showModel({floor:property.roof,focus:false,system:'all'}); break;
      case 'align': showModel({spread:0},true); break;
      case 'separate': showModel({spread:100,focus:isTower() ? false : camera.focus},true); break;
      case 'earlier': case 'later':
        hour += d.op === 'earlier' ? -1 : 1;
        readings(order(part));
        if (hit.disabled) $('#ops-time').focus();
        break;
    }
  });

  scene.addEventListener('pick', event => select(event.detail.part));

  $('#ops-part').addEventListener('change', event => select(event.target.value));
  $('#ops-offset').addEventListener('input', event => showModel({spread:Number(event.target.value),focus:isTower() ? false : camera.focus}));
  $('#ops-floor').addEventListener('input', event => showModel({floor:Number(event.target.value),focus:false}));
  $('#ops-time').addEventListener('input', event => {
    hour = Number(event.target.value);
    readings(order(part));
  });

  function arrangeQueue() {
    const rail = $('.ops-rail'), grid = $('.ops-grid'), active = document.activeElement;
    if (narrow.matches) grid.append(rail);
    else grid.prepend(rail);
    if (rail.contains(active)) active.focus({preventScroll:true});
  }
  narrow.addEventListener('change', arrangeQueue);
  arrangeQueue();
  root.querySelectorAll('[hidden]:not(.scene *)').forEach(el => el.hidden = false);
  root.classList.add('ops-ready');
  // Keep decisions separate when the user changes properties. A refresh
  // starts a new simulation, and an explicit part link opens its section.
  function openProperty(next, id) {
    const changed = slug !== next;
    slug = next;
    property = properties[slug];
    parts = property.parts;
    ids = Object.keys(parts);
    if (!sessions.has(slug)) sessions.set(slug,{orders:fresh(),history:[]});
    ({orders, history} = sessions.get(slug));
    selector.value = slug;
    view = 'queue';
    camera = {floor:property.roof, system:'all', spread:0, layer:'all', focus:false};
    if (changed) {
      model?.property(slug);
      initialAngle = model?.state.angle;
    } else model?.set({angle:initialAngle});
    root.dataset.property = slug;
    $('#ops-disclosure .ops-wide').textContent = ' · ' + count(property.homes) + ' homes' + (property.shops ? ' · ' + property.shops + ' shops' : '');
    $('.ops-scale').hidden = isTower();
    $('[data-op="wide"]').hidden = !isTower();
    $('#ops-part').innerHTML = ids.map(id => '<option value="' + id + '">' + parts[id].name + ' · ' + parts[id].code + '</option>').join('');
    $('#ops-floor').max = property.roof;
    const systems = {all:'All', water:'Water', lifts:'Lifts', electrical:'Electrical', structure:'Structure', cooling:'Cooling', parking:'Parking', shared:'Shared'};
    $('.ops-systems').innerHTML = Object.entries(systems).filter(([key]) => key === 'all' || ids.some(id => parts[id].system === key))
      .map(([key,label]) => button(label,'data-system="' + key + '"')).join('');
    $('.ops-record').replaceChildren();
    select(id || ids[0],!!id,false);
    $('.ops-list').scrollTop = 0;
  }

  function fromURL() {
    const hash = location.hash.slice(1);
    if (!hash) return openProperty(tower);
    if (Object.hasOwn(properties[tower].parts,hash)) return openProperty(tower,hash);
    for (const [name, data] of Object.entries(properties)) {
      if (hash === name) return openProperty(name);
      const id = Object.keys(data.parts).find(key => hash === name + '-' + key);
      if (id) return openProperty(name,id);
    }
    if (!slug) openProperty(tower);
  }
  selector.addEventListener('change',() => {
    window.history.pushState(null,'','#' + selector.value);
    openProperty(selector.value);
  });
  window.addEventListener('hashchange',fromURL);
  fromURL();
  // Initial URL selection still starts with a still under reduced motion.
  if (model) model.changed = false;
})();
