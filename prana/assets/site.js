(() => {
  const menu = document.querySelector('.menu-trigger')
  const header = document.querySelector('.masthead')
  const nav = document.getElementById('navigation')
  const narrow = matchMedia('(max-width: 760px)')
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open))
    nav.hidden = narrow.matches && !open
  }
  function adaptMenu() {
    menu.hidden = !narrow.matches
    setMenu(false)
  }
  adaptMenu()
  narrow.addEventListener('change', adaptMenu)
  menu.addEventListener('click', () => setMenu(nav.hidden))
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && narrow.matches && !nav.hidden) {
      setMenu(false)
      menu.focus()
    }
  })
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) setMenu(false)
  })
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false)
  })
})()

const one = selector => document.querySelector(selector)
const many = selector => [...document.querySelectorAll(selector)]
function refresh(element) {
  element.classList.remove('refresh')
  void element.offsetWidth
  element.classList.add('refresh')
}

if (one('.hero')) {
  const values = {
    materials: 'Tablets T-08 · Foil F-41 · Cartons C-04',
    instruction: 'PK-6, revision B · Record the printed batch code.',
    packing: 'Run P-26 · 120 blister strips packed into 120 cartons.',
    checks: 'Expected B-17 · Observed B-17 · Codes match.',
    release: 'Release R-52 · 120 packs cleared for dispatch.'
  }
  const buttons = many('[data-step]')
  one('.hint').hidden = false
  buttons.forEach(button => { button.disabled = false })
  buttons.forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.step
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)))
    one('.reader strong').textContent = button.querySelector('.node-caption').lastChild.textContent
    one('.reader p').textContent = values[key]
    const targets = many('.reader a, .masthead a[href*="record-explorer"], .footer a[href*="record-explorer"]')
    targets.forEach(a => { a.search = '?batch=B-17&step=' + key })
    refresh(one('.reader [aria-live]'))
  }))
}

// These are separate references on one batch record. Removing a reference
// affects that evidence only. The printed batch number stays on the pack.
const batches = {
  'B-17': {
    tablet: 'T-08', foil: 'F-41', carton: 'C-04', revision: 'B', run: 'P-26', release: 'R-52',
    trips: [['D-31', 'North', 80], ['D-32', 'East', 40]]
  },
  'B-18': {
    tablet: 'T-09', foil: 'F-42', carton: 'C-04', revision: 'C', run: 'P-27', release: 'R-53',
    trips: [['D-33', 'North', 50], ['D-34', 'West', 40]]
  },
  'B-19': {
    tablet: 'T-09', foil: 'F-43', carton: 'C-05', revision: 'C', run: 'P-28', release: 'R-54',
    trips: [['D-35', 'South', 40], ['D-36', 'East', 20]]
  }
}

function tracer() {
  const stepButtons = many('[data-step]')
  const steps = stepButtons.map(b => b.dataset.step)
  const search = new URLSearchParams(location.search)
  let batch = Object.hasOwn(batches, search.get('batch')) ? search.get('batch') : 'B-17'
  let step = steps.includes(search.get('step')) ? search.get('step') : 'pack'
  const gaps = Object.fromEntries(Object.keys(batches).map(id => [id, new Set()]))
  const toggle = one('.break')
  const evidence = one('.evidence [aria-live]')
  const proofRows = many('.proof > div')
  const prev = one('[data-move="-1"]')
  const next = one('[data-move="1"]')

  // Give the summary and detailed views the same source of evidence.
  function records() {
    const b = batches[batch]
    const quantity = b.trips.reduce((sum, trip) => sum + trip[2], 0)
    const related = Object.keys(batches).filter(id => id !== batch && batches[id].carton === b.carton)
    const instruction = b.revision === 'B'
      ? 'Read the printed batch code, record it and compare it with the packing order.'
      : 'Read, record and compare the code. Repeat the check after a change of carton lot.'
    return {
      materials: {
        title: 'Which lots went into the pack?',
        facts: [['Tablets', b.tablet], ['Foil', b.foil], ['Cartons', b.carton]],
        summary: 'Tablets ' + b.tablet + ' · Foil ' + b.foil + ' · Cartons ' + b.carton,
        note: related.length && !gaps[related[0]].has('materials')
          ? 'Pack ' + related[0] + ' used the same carton lot. Switch packs here to compare the tablet and foil lots.'
          : 'No other visible materials record in this example lists carton lot ' + b.carton + '.',
        loss: 'The source lots for the tablets, foil and cartons are unknown.',
        related: ['Traceability', 'traceability/']
      },
      instruction: {
        title: 'Which instruction applied?',
        facts: [['Document', 'PK-6'], ['Revision', b.revision], ['Operation', 'Code check']],
        summary: 'PK-6 · Revision ' + b.revision,
        note: instruction,
        loss: 'The team’s instruction and revision cannot be established.',
        related: ['Document control', 'documentation/']
      },
      packing: {
        title: 'What did the team pack?',
        facts: [['Packing run', b.run], ['Blister strips', quantity], ['Cartons filled', quantity]],
        summary: 'Run ' + b.run + ' · ' + quantity + ' blister strips in ' + quantity + ' cartons',
        note: 'The packing log records one strip per carton. The team printed the batch code on each carton.',
        loss: 'The packing run and its recorded operations cannot be verified.',
        related: ['Record systems', '']
      },
      checks: {
        title: 'Did the printed code match?',
        facts: [['Expected', batch], ['Observed', batch], ['Comparison', 'Match']],
        summary: 'Expected ' + batch + ' · Observed ' + batch,
        note: 'The final entry matches the order. This check covers the inspected carton only.',
        loss: 'The reviewer cannot verify what code was seen during the check.',
        related: ['Quality records', 'quality-records/']
      },
      release: {
        title: 'Was the batch released?',
        facts: [['Release entry', b.release], ['Decision', 'Released'], ['Packs', quantity]],
        summary: b.release + ' · ' + quantity + ' packs released',
        note: 'This entry records a decision for the batch. A separate dispatch record shows where the packs went.',
        loss: 'The release decision and quantity cannot be confirmed.',
        related: ['Record systems', '']
      },
      pack: {
        title: 'Start with the printed code',
        facts: [['Carton', 'Tablets'], ['Printed lot', batch], ['Contents', '10 tablets']],
        note: 'This code identifies the batch. Step back through release and packing to the source lots, or forward to both dispatches.',
        related: ['Record systems', '']
      },
      dispatch: {
        title: 'Where did the batch go?',
        facts: b.trips.map(([id, depot, n]) => [id + ' · ' + depot + ' depot', n + ' packs']),
        summary: b.trips.map(([id, depot, n]) => id + ' · ' + n + ' to ' + depot + ' depot').join(' / '),
        note: quantity + ' packs appear across two dispatches. The records locate the batch at dispatch, but cannot tell us which depot received an individual pack.',
        loss: 'Neither the dispatch quantities nor the destinations can be traced.',
        related: ['Traceability', 'traceability/']
      }
    }
  }

  const sources = steps.filter(key => key !== 'pack')
  proofRows.forEach((row, i) => {
    const link = document.createElement('button')
    link.type = 'button'
    link.textContent = row.querySelector('dt').textContent
    link.addEventListener('click', () => {
      step = sources[i]
      render()
      stepButtons[steps.indexOf(step)].focus({ preventScroll: true })
      one('.tracer-tool').scrollIntoView({block: 'start'})
    })
    row.querySelector('dt').replaceChildren(link)
  })

  function render() {
    const data = records()
    const missing = gaps[batch]
    const broken = missing.has(step)
    const position = steps.indexOf(step)
    const current = data[step]
    many('[data-batch]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.batch === batch)))
    stepButtons.forEach((btn, i) => {
      const key = steps[i]
      btn.dataset.broken = missing.has(key)
      btn.setAttribute('aria-pressed', String(key === step))
      btn.setAttribute('aria-label', btn.querySelector('.node-caption').lastChild.textContent + (missing.has(key) ? ', link broken' : ''))
      const specific = ['materials', 'instruction', 'checks', 'release'].includes(key) && batch !== 'B-17'
      const asset = key === 'pack' ? batch : specific ? key + '-' + batch : key
      const src = '../assets/' + asset + '.svg'
      const img = btn.querySelector('img')
      if (img.getAttribute('src') !== src) img.setAttribute('src', src)
    })
    prev.disabled = position === 0
    next.disabled = position === steps.length - 1
    one('.where').textContent = batch + ' · 0' + (position + 1) + ' / 07'
    one('.step-title').textContent = stepButtons[position].querySelector('.node-caption').lastChild.textContent
    evidence.classList.toggle('missing', broken)
    evidence.querySelector('h2').textContent = current.title
    const facts = broken ? [['Link broken', 'Record unavailable']] : current.facts
    evidence.querySelector('dl').replaceChildren(...facts.map(([field, value]) => {
      const div = document.createElement('div')
      const key = document.createElement('dt')
      const answer = document.createElement('dd')
      key.textContent = field
      answer.textContent = value
      div.append(key, answer)
      return div
    }))
    evidence.querySelector('p').textContent = broken ? current.loss : current.note
    toggle.hidden = step === 'pack'
    toggle.classList.toggle('restore', broken)
    toggle.querySelector('span').textContent = broken ? 'Restore link' : 'Break link'
    const link = one('.related-record')
    link.href = '../focus-areas/' + current.related[1]
    link.textContent = current.related[0]
    if (!broken && step === 'instruction') link.search = '?batch=' + batch
    if (!broken && (step === 'materials' || step === 'dispatch') && !missing.has('materials')) {
      link.search = '?lot=' + batches[batch].carton
      link.textContent = 'Follow lot ' + batches[batch].carton
    }
    one('.reset').disabled = missing.size === 0
    one('.count').textContent = 6 - missing.size + ' of 6 links intact'
    one('.count').classList.toggle('gap', missing.size > 0)
    one('.ledger .example').textContent = 'Example · Batch ' + batch
    const remaining = sources.filter(key => !missing.has(key))
    const names = {materials:'source lots', instruction:'the instruction', packing:'the packing run', checks:'the code check', release:'release', dispatch:'destinations'}
    one('.conclusion').textContent = !missing.size
      ? 'All six records link to ' + batch + '. A reviewer can trace the batch from its inputs to both dispatches.'
      : remaining.length
        ? 'The records still show ' + new Intl.ListFormat('en').format(remaining.map(key => names[key])) + '.'
        : 'The pack still carries ' + batch + '. None of the six records can be connected to it.'
    one('.test-tip').hidden = missing.size !== 0
    proofRows.forEach((row, i) => {
      const key = sources[i]
      row.classList.toggle('gap', missing.has(key))
      row.querySelector('dd').textContent = missing.has(key) ? data[key].loss : data[key].summary
    })
    if (location.protocol !== 'file:') {
      history.replaceState(null, '', '?batch=' + batch + '&step=' + step)
    }
    refresh(evidence)
  }

  many('[data-batch]').forEach(btn => btn.addEventListener('click', () => {
    batch = btn.dataset.batch
    render()
  }))
  stepButtons.forEach(btn => btn.addEventListener('click', () => {
    step = btn.dataset.step
    render()
  }))
  many('[data-move]').forEach(btn => btn.addEventListener('click', () => {
    step = steps[steps.indexOf(step) + Number(btn.dataset.move)]
    render()
    if (btn.disabled) (btn === prev ? next : prev).focus({preventScroll:true})
  }))
  toggle.addEventListener('click', () => {
    const set = gaps[batch]
    if (set.has(step)) set.delete(step)
    else set.add(step)
    render()
  })
  one('.reset').addEventListener('click', () => {
    gaps[batch].clear()
    render()
    stepButtons[steps.indexOf(step)].focus({preventScroll:true})
  })
  one('.reset').setAttribute('aria-label','Restore all links for this pack')
  one('.tracer-help').hidden = one('.tracer-tool').hidden = one('.segment').hidden = false
  render()
  if (steps.includes(search.get('step'))) {
    one('.tracer-tool').scrollIntoView({behavior:'instant', block:'start'})
  }
}
if (one('.tracer-tool')) tracer()

// Controls are revealed only when their static example can be updated.
function choices(attribute, change, parameter = attribute) {
  const buttons = many('[data-' + attribute + ']')
  if (!buttons.length) return
  buttons[0].parentElement.hidden = false
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(option => option.setAttribute('aria-pressed', String(option === button)))
    change(button.dataset[attribute])
  }))
  const requested = new URLSearchParams(location.search).get(parameter)
  buttons.find(button => button.dataset[attribute] === requested)?.click()
}

choices('lot', lot => {
  const cartons = lot.startsWith('C')
  const matches = Object.keys(batches).filter(id =>
    batches[id][cartons ? 'carton' : 'tablet'] === lot)
  const trips = matches.flatMap(id => batches[id].trips)
  const quantity = trips.reduce((sum, trip) => sum + trip[2], 0)
  const source = one('.source h2')
  source.firstChild.textContent = (cartons ? 'Carton' : 'Tablet') + ' lot '
  source.querySelector('b').textContent = lot
  one('.source img').src = '../../assets/' + (cartons ? 'cartons' : 'tablets') + '.svg'
  one('.lot-map').classList.toggle('single', matches.length === 1)
  many('.route').forEach((row, i) => {
    const id = matches[i]
    row.hidden = !id
    if (!id) return
    row.querySelector('img').src = '../../assets/' + id + '.svg'
    row.querySelector('a').search = '?batch=' + id + '&step=dispatch'
    row.querySelector('a span').textContent = 'Batch ' + id
    const labels = row.lastElementChild.children
    batches[id].trips.forEach(([code, place, count], j) => {
      labels[2*j].textContent = code + ' · ' + place + ' depot'
      labels[2*j+1].textContent = count + ' packs'
    })
  })
  const values = [lot, matches.length === 1 ? '1 batch' : '2 batches', trips.length + ' dispatches', quantity + ' packs']
  many('.lot-tally > *').forEach((cell, i) => { cell.textContent = values[i] })
  one('.lot-finding').textContent = {
    'C-04': 'Both B-17 and B-18 used C-04. North depot appears twice, so it takes two dispatch records to account for all the packs sent there.',
    'C-05': 'Only B-19 used C-05 in this example. Its cartons went to two depots, so both dispatches belong in the review.',
    'T-09': 'B-18 and B-19 used the same tablet lot in different cartons. A search limited to carton lot C-04 would miss B-19.'
  }[lot]
  one('.scope a').search = '?batch=' + matches[0] + '&step=materials'
  one('.scope a').firstChild.textContent = 'Trace back from ' + matches[0]
  refresh(one('.destinations'))
})

choices('entry', entry => {
  const fixed = entry === 'corrected'
  one('.recorded').textContent = fixed ? 'B-17' : 'B-71'
  one('.comparison').textContent = fixed ? 'Match' : 'Mismatch'
  one('.inspection').classList.toggle('corrected', fixed)
  one('.inspection-log p').textContent = fixed
    ? 'A second reading of the retained carton confirmed B-17. The correction preserves B-71 as the first entry.'
    : 'The entry differs from the order. Check the original evidence before changing the record.'
  refresh(one('.inspection-log [aria-live]'))
})

choices('order', id => {
  const revision = batches[id].revision
  one('.doc-source img').src = '../../assets/' + id + '.svg'
  one('.reference').textContent = id + '  /  PK-6  /  Rev ' + revision
  one('.document header span').textContent = 'Revision ' + revision
  one('.document li:last-child').hidden = revision === 'B'
  one('.revisions a').firstChild.textContent = 'Inspect ' + id + ' in the tracer'
  one('.revisions a').search = '?batch=' + id + '&step=instruction'
  refresh(one('.document'))
}, 'batch')
