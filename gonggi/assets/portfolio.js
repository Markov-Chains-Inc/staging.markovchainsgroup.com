(() => {
  'use strict';

  // Fictional properties. Area is in m², money in thousands of USD per year
  // (except debt principal), vacancy and major lease in % of leasable area.
  const funds = [
    { name: 'Harbour', assets: [
      { id: 'arcade', name: 'Market Arcade', type: 'Retail', area: 5000, base: 18, potential: 1500, expenses: 250, debt: 6000, floating: true, tenants: 11, lease: 26, tenant: 'Grocer' },
      { id: 'depot', name: 'East Depot', type: 'Logistics', area: 10000, base: 6, potential: 2000, expenses: 380, debt: 10000, floating: false, tenants: 4, lease: 45, tenant: 'Parcel carrier' },
      { id: 'tower', name: 'Union Tower', type: 'Office', area: 15000, base: 10, potential: 3000, expenses: 600, debt: 12000, floating: true, tenants: 8, lease: 30, tenant: 'Design studio' }
    ] },
    { name: 'Junction', assets: [
      { id: 'square', name: 'West Square', type: 'Retail', area: 5000, base: 4, potential: 1000, expenses: 220, debt: 4000, floating: true, tenants: 8 },
      { id: 'freight', name: 'Freight Hall', type: 'Logistics', area: 20000, base: 3, potential: 4000, expenses: 820, debt: 16000, floating: false, tenants: 6 },
      { id: 'plaza', name: 'River Plaza', type: 'Office', area: 5000, base: 8, potential: 1000, expenses: 230, debt: 5000, floating: false, tenants: 7 }
    ] },
    { name: 'Orchard', assets: [
      { id: 'mall', name: 'Park Mall', type: 'Retail', area: 15000, base: 6, potential: 3500, expenses: 700, debt: 15000, floating: true, tenants: 24 },
      { id: 'yard', name: 'Rail Yard', type: 'Logistics', area: 5000, base: 2, potential: 1000, expenses: 180, debt: 3000, floating: false, tenants: 3 },
      { id: 'court', name: 'Hill Court', type: 'Office', area: 10000, base: 8, potential: 2000, expenses: 450, debt: 9000, floating: true, tenants: 10 }
    ] }
  ];

  const find = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const assetList = funds.flatMap(fund => fund.assets);
  const dollars = amount => (amount < 0 ? '−' : '') + '$' + Math.round(Math.abs(amount) * 1000).toLocaleString('en-US');
  const short = amount => !amount ? '$0' : (amount < 0 ? '−' : '') + '$' + (Math.abs(amount) >= 1000
    ? (Math.round(Math.abs(amount) / 10) / 100).toFixed(2) + 'm' : Math.abs(amount) + 'k');
  const principal = debt => '$' + debt / 1000 + 'm';
  const sum = (items, key) => items.reduce((total, item) => total + item[key], 0);

  function calculate(asset, vacancy = asset.base, rate = 5) {
    const loss = asset.potential * vacancy / 100;
    const rent = asset.potential - loss;
    const interest = asset.debt * (asset.floating ? rate : 5) / 100;
    const net = rent - asset.expenses - interest;
    return { ...asset, loss, vacancy, rent, interest, net };
  }

  const initial = funds.map(fund => sum(fund.assets.map(asset => calculate(asset)), 'net'));
  const params = new URLSearchParams(location.search);
  const requested = assetList.find(item => item.id === params.get('property'));
  const defaultAsset = funds[0].assets[2];

  function home() {
    const buttons = all('[data-building]');
    const toggle = find('#leaves');
    const image = find('#plan');
    const notes = {
      Retail: 'Cutaway of the shops with a grocer’s space highlighted.',
      Logistics: 'Cutaway of a warehouse with a parcel carrier’s space highlighted.',
      Office: 'Cutaway of an office with a design studio’s space highlighted.'
    };
    let asset = funds[0].assets.includes(requested) ? requested : defaultAsset;
    let leaves = params.get('vacancy') === String(asset.base + asset.lease);
    function render() {
      const base = calculate(asset);
      const current = calculate(asset, asset.base + (leaves ? asset.lease : 0));
      const total = initial[0] - base.net + current.net;
      const fields = {
        name: asset.name, type: asset.type, tenants: asset.tenants - Number(leaves),
        debt: principal(asset.debt), tenant: asset.tenant,
        vacancy: current.vacancy + '%', rent: short(current.rent), potential: short(asset.potential),
        loss: short(-current.loss), expenses: short(-asset.expenses), interest: short(-current.interest),
        net: short(current.net)
      };
      all('[data-field]').forEach(el => { el.textContent = fields[el.dataset.field]; });
      buttons.forEach(button => {
        const property = funds[0].assets.find(item => item.id === button.dataset.building);
        const active = property === asset;
        button.setAttribute('aria-pressed', String(active));
        const rent = active ? current.rent : calculate(property).rent;
        button.querySelector('strong').firstChild.nodeValue = short(rent);
        button.setAttribute('aria-label', property.name + ', annual rent ' + dollars(rent));
      });
      toggle.setAttribute('aria-pressed', String(leaves));
      const plan = 'assets/' + asset.type.toLowerCase() + '-plan.svg' + (leaves ? '#empty' : '');
      if (image.getAttribute('src') !== plan) image.setAttribute('src', plan);
      image.alt = notes[asset.type] + (leaves ? ' The highlighted space is empty.' : '');
      find('#lease-note').textContent = 'A ' + asset.tenant.toLowerCase() + ' leases ' + asset.lease +
        '% of ' + asset.name + '. If the space stays empty for a year, the building loses ' +
        dollars(asset.potential * asset.lease / 100) + ' in rent.';
      find('#fund-note').textContent = 'After building costs and interest, ' + asset.name + ' contributes ' +
        short(current.net) + ' of Harbour Fund’s ' + short(total) + ' in annual income.';
      let running = asset.potential;
      all('[data-bar]').forEach(el => {
        const key = el.dataset.bar;
        const amount = current[key];
        if (key !== 'potential') running -= amount;
        el.style.setProperty('--base', (key === 'potential' ? 0 : running / asset.potential * 100) + '%');
        el.style.setProperty('--size', amount / asset.potential * 100 + '%');
      });
      find('#departure').hidden = !leaves;
      const query = '?property=' + asset.id + (leaves ? '&vacancy=' + current.vacancy : '');
      all('a[href*="explorer/"]').forEach(link => { link.href = 'explorer/' + query; });
      if (location.search || asset !== defaultAsset || leaves) history.replaceState(null, '', query + location.hash);
    }
    buttons.forEach(button => {
      button.disabled = false;
      button.addEventListener('click', () => {
        if (asset.id === button.dataset.building) return;
        asset = funds[0].assets.find(item => item.id === button.dataset.building);
        leaves = false;
        render();
      });
    });
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      leaves = !leaves;
      const chart = find('.waterfall');
      chart.classList.add('moving');
      render();
      setTimeout(() => chart.classList.remove('moving'), 400);
    });
    find('#departure').addEventListener('click', () => {
      leaves = false;
      render();
      find('.pin[aria-pressed=true]').focus();
    });
    render();
  }


  function explorer() {
    const panels = all('.portfolio');
    const vacancy = find('#vacancy');
    const rate = find('#rate');
    const reset = find('#restore');
    const edits = new Map();
    let selected = requested || defaultAsset;
    const first = funds.findIndex(fund => fund.assets.includes(selected));
    const pair = [first, first === 1 ? 0 : 1];
    const other = funds.findIndex(fund => fund.name === params.get('compare'));
    if (other !== -1 && other !== first) pair[1] = other;
    if (params.get('side') === 'right') pair.reverse();

    function setVacancy(item, value) {
      if (value === item.base) edits.delete(item);
      else edits.set(item, value);
    }
    assetList.forEach(item => {
      const raw = params.get(item === selected ? 'vacancy' : item.id);
      if (/^\d{1,3}$/.test(raw) && Number(raw) <= 100) setVacancy(item, Number(raw));
    });
    rate.value = params.get('rate') && Number(params.get('rate')) >= 0 && Number(params.get('rate')) <= 12
      ? params.get('rate') : 5;

    function syncAddress() {
      const url = new URL(location.href);
      url.search = '';
      const side = pair.findIndex(index => funds[index].assets.includes(selected));
      url.searchParams.set('property', selected.id);
      url.searchParams.set('compare', funds[pair[1 - side]].name);
      if (side === 1) url.searchParams.set('side', 'right');
      if (rate.value !== '5') url.searchParams.set('rate', rate.value);
      edits.forEach((value, item) => url.searchParams.set(item === selected ? 'vacancy' : item.id, value));
      history.replaceState(null, '', url);
    }

    function render() {
      const floatingDebt = [];
      const totals = [];
      const schedule = find('#schedule');
      const current = calculate(selected, edits.get(selected), Number(rate.value));
      vacancy.value = current.vacancy;
      find('#active-name').textContent = selected.name;
      find('#active-info').textContent = selected.type + ' · ' + selected.tenants + ' tenants at outset · ' +
        selected.area.toLocaleString('en-US') + ' m²';
      find('#active-debt').textContent = principal(selected.debt) + (selected.floating ? ' floating' : ' fixed') + ' debt';
      find('#vac-value').textContent = current.vacancy + '%';
      find('#rent-output').textContent = dollars(current.rent) + ' annual rent';
      find('#rate-value').textContent = Number(rate.value).toFixed(2) + '%';
      [vacancy, rate].forEach(input => {
        input.style.setProperty('--progress', (input.value / input.max * 100) + '%');
        input.setAttribute('aria-valuetext', input.value + '%');
      });

      panels.forEach((panel, side) => {
        const index = pair[side];
        const fund = funds[index];
        const picker = panel.querySelector('select');
        picker.value = index;
        const assets = fund.assets.map(asset => calculate(asset, edits.get(asset), Number(rate.value)));
        const income = sum(assets, 'net');
        const delta = income - initial[index];
        totals.push(income);
        const section = schedule.tBodies[side];
        section.rows[0].cells[0].textContent = fund.name + ' Fund';
        assets.forEach((item, n) => {
          const row = section.rows[n + 1];
          row.classList.toggle('chosen', selected.id === item.id);
          const values = [item.name, item.vacancy + '%', dollars(item.rent), dollars(item.expenses),
            dollars(item.interest), dollars(item.net)];
          values.forEach((value, i) => { row.cells[i].textContent = value; });
        });
        floatingDebt.push(sum(assets.filter(item => item.floating), 'debt'));
        panel.querySelector('.fund-total strong').textContent = short(income);
        panel.querySelector('.change').textContent = delta ? (delta > 0 ? '+' : '') + dollars(delta) : 'Base case';
        panel.querySelector('.holdings').setAttribute('aria-label', fund.name + ' Fund annual rent by building');
        panel.querySelectorAll('.holding').forEach((button, n) => {
          const item = assets[n];
          button.setAttribute('aria-pressed', String(item.id === selected.id));
          const img = button.querySelector('img');
          const src = '../assets/' + item.type.toLowerCase() + '.svg' + (n === index ? '' : '#block');
          if (img.getAttribute('src') !== src) img.setAttribute('src', src);
          button.classList.toggle('edited', item.vacancy !== item.base);
          button.querySelector('span').textContent = item.name;
          button.querySelector('b').textContent = short(item.rent);
          button.setAttribute('aria-label', item.name + ', ' + dollars(item.rent) + ' rent, ' + item.vacancy + '% vacant');
        });
        all('[data-row]').forEach(row => {
          const key = row.dataset.row;
          let result;
          if (key === 'names') result = fund.name;
          else if (key === 'delta') result = (delta > 0 ? '+' : '') + dollars(delta);
          else result = dollars(sum(assets, key) * (['loss','expenses','interest'].includes(key) ? -1 : 1));
          row.cells[side + 1].textContent = result;
        });
      });

      // Both bars have the same scale, extending to the left for a deficit.
      const min = Math.min(0, ...totals);
      const percent = value => (value - min) / (5000 - min) * 100 + '%';
      panels.forEach((panel, side) => {
        const style = panel.querySelector('.gauge').style;
        style.setProperty('--zero', percent(0));
        style.setProperty('--start', percent(initial[pair[side]]));
        style.setProperty('--end', percent(totals[side]));
      });

      const [left, right] = pair.map(i => funds[i]);
      const owner = left.assets.includes(selected) ? left : right;
      find('#impact').textContent = left.name + ' has ' + principal(floatingDebt[0]) + ' in floating debt. ' +
        right.name + ' has ' + principal(floatingDebt[1]) + '. A one-point rate increase adds ' +
        dollars(floatingDebt[0] / 100) + ' and ' + dollars(floatingDebt[1] / 100) + ' to their annual interest bills.';
      find('#asset-impact').textContent = selected.name + (current.net < 0
        ? ' reduces ' + owner.name + '’s annual income by ' + dollars(-current.net)
        : ' contributes ' + dollars(current.net) + ' to ' + owner.name + '’s annual income') + '.';
      find('#summary').textContent = left.name + ' annual income ' + dollars(totals[0]) + '. ' +
        right.name + ' annual income ' + dollars(totals[1]) + '.';
    }

    panels.forEach((panel, side) => {
      const picker = panel.querySelector('select');
      picker.disabled = false;
      picker.addEventListener('change', () => {
        const index = Number(picker.value);
        if (index === pair[1 - side]) pair.reverse();
        else {
          if (funds[pair[side]].assets.includes(selected)) {
            selected = funds[index].assets[funds[pair[side]].assets.indexOf(selected)];
          }
          pair[side] = index;
        }
        render();
        syncAddress();
      });
      panel.querySelectorAll('.holding').forEach((button, n) => {
        button.disabled = false;
        button.addEventListener('click', () => {
          selected = funds[pair[side]].assets[n];
          render();
          syncAddress();
        });
      });
    });
    [vacancy, rate].forEach(input => {
      input.disabled = false;
      input.addEventListener('input', () => {
        if (input === vacancy) setVacancy(selected, Number(input.value));
        render();
      });
      input.addEventListener('change', syncAddress);
    });
    reset.hidden = false;
    reset.addEventListener('click', () => {
      rate.value = 5;
      edits.clear();
      render();
      syncAddress();
    });
    render();
  }

  if (find('[data-street]')) home();
  if (find('[data-model]')) explorer();
})();

