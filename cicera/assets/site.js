// Without scripting the menu links and every example remain in the document.
const navigation = document.querySelector('#primary')
const menuButton = document.querySelector('.menu-toggle')
const workMenu = navigation.querySelector('details')
const small = window.matchMedia('(max-width: 760px)')

function setNavigation(open) {
  menuButton.hidden = !small.matches
  menuButton.setAttribute('aria-expanded', String(open))
  menuButton.firstChild.nodeValue = open ? 'Close ' : 'Menu '
  navigation.hidden = small.matches && !open
  workMenu.open = small.matches && open
}

setNavigation(false)
small.addEventListener('change', () => setNavigation(false))
menuButton.addEventListener('click', () => setNavigation(navigation.hidden))
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  if (small.matches && !navigation.hidden) {
    setNavigation(false)
    menuButton.focus()
  } else if (workMenu.open) {
    workMenu.open = false
    workMenu.querySelector('summary').focus()
  }
})

function closeOutside(event) {
  if (!event.target.closest('.mast')) setNavigation(false)
  else if (!small.matches && !workMenu.contains(event.target)) workMenu.open = false
}
document.addEventListener('click', closeOutside)
document.addEventListener('focusin', closeOutside)


const one = (selector, parent = document) => parent.querySelector(selector)
const many = (selector, parent = document) => [...parent.querySelectorAll(selector)]
const pageName = document.body.className
const requested = new URL(location.href).searchParams.get('issue')
document.documentElement.classList.add('js')

// Keep the selected clause in the address when moving between tools.
function carry(key) {
  const url = new URL(location.href)
  if (url.searchParams.has('issue') || key !== 'notice') {
    url.searchParams.set('issue', key)
    try { history.replaceState(null, '', url) } catch { /* Local file previews */ }
  }
  many('[data-carry]').forEach(a => {
    a.setAttribute('href', a.getAttribute('href').split('?')[0] + '?issue=' + key)
  })
  many('header.mast a[href*="work/review/"], footer a[href*="work/review/"]').forEach(a => {
    a.setAttribute('href', a.getAttribute('href').split('?')[0] + '?issue=' + key)
  })
}
function bindSteps(total, select) {
  const nav = one('.steps')
  nav.hidden = false
  many('button', nav).forEach(button => button.addEventListener('click', () => {
    const index = Number(one('[data-current]', nav).textContent) - 1
    select((index + Number(button.dataset.step) + total) % total)
  }))
}
function showModes(parent, attr, value, change) {
  const options = many('[data-' + attr + ']', parent)
  function choose(id) {
    options.forEach(o => o.setAttribute('aria-pressed', o.dataset[attr] === id))
    change(id)
  }
  options.forEach(o => o.addEventListener('click', () => choose(o.dataset[attr])))
  options[0].parentElement.hidden = false
  choose(value)
}

// Measure the live type, including line breaks, instead of drawing to fixed coordinates.
function connect(row) {
  const line = one('.line', row)
  if (!line.clientWidth) return
  const frame = line.getBoundingClientRect()
  const word = one('.marked', row).getBoundingClientRect()
  const n = one('.number', row).getBoundingClientRect()
  const below = small.matches
  const x = (below ? word.left + word.width * .65 : word.right + 11) - frame.left
  const y = (below ? word.bottom + 6 : word.top + word.height * .59) - frame.top
  const endX = (below ? n.left + n.width / 2 : n.left - 6) - frame.left
  const endY = (below ? n.top - 5 : n.top + n.height / 2) - frame.top
  // Stay below the preceding line of text, then turn into the margin.
  const turn = Math.max(x,one('.passage p',row).getBoundingClientRect().right - frame.left - 16)
  const bend = (endX - turn) * .55
  const path = below
    ? `M${x} ${y} C${x} ${endY+3} ${endX} ${y-1} ${endX} ${endY}`
    : `M${x} ${y} Q${(x+turn)/2} ${y+2} ${turn} ${y} C${turn+bend} ${y-2} ${endX-bend} ${endY-2} ${endX} ${endY}`
  one('path',line).setAttribute('d',path)
  one('circle',line).setAttribute('cx',x)
  one('circle',line).setAttribute('cy',y)
}

if (pageName === 'home') {
  const rows = many('.annotation')
  const keys = rows.map(row => row.dataset.issue)
  const redraw = () => rows.forEach(connect)
  function select(index) {
    const key = keys[index]
    rows.forEach(row => row.classList.toggle('active',row.dataset.issue === key))
    many('[data-pick]').forEach(el => {
      el.setAttribute('aria-pressed',el.dataset.pick === key)
    })
    many('[data-selected]').forEach(el => el.hidden = el.dataset.selected !== key)
    one('[data-current]').textContent = index+1
    carry(key)
    redraw()
  }
  bindSteps(rows.length,select)
  one('.source-copy .modes').hidden = false
  many('[data-pick]').forEach(el => {
    if (el.tagName === 'A') el.setAttribute('role','button')
    el.addEventListener('click', e => {
      e.preventDefault()
      select(keys.indexOf(el.dataset.pick))
    })
    if (el.tagName === 'A') el.addEventListener('keydown', e => {
      if (e.key === ' ') { e.preventDefault(); el.click() }
    })
  })
  showModes(one('.proof'),'mode','redline',id => {
    many('[data-view]').forEach(el => el.hidden = el.dataset.view !== id)
  })
  select(Math.max(0,keys.indexOf(requested)))
  new ResizeObserver(redraw).observe(one('.annotations'))
  document.fonts.ready.then(redraw)
  window.addEventListener('resize',redraw)
}

if (pageName === 'principles') {
  showModes(one('.anatomy'),'mode','passage', id => {
    many('[data-study]').forEach(row => row.hidden = row.dataset.study !== id)
  })
}

if (pageName === 'research') {
  const links = many('[data-jump]')
  const files = many('[data-file]')
  function find(key) {
    links.forEach(a => {
      if (a.dataset.jump === key) a.setAttribute('aria-current','true')
      else a.removeAttribute('aria-current')
    })
    files.forEach(file => file.hidden = file.dataset.file !== key)
    carry(key)
  }
  links.forEach(a => a.addEventListener('click',event => {
    event.preventDefault()
    find(a.dataset.jump)
  }))
  find(links.some(a => a.dataset.jump === requested) ? requested : links[0].dataset.jump)
}

// Only the five fictional choices are saved, in this tab. If storage is unavailable,
// the two document views can still pass the choices through their relative links.
const keys = ['notice','delivery','timing','payment','fees']
const storageKey = 'cicera.example.v2'
const states = ['open','accepted','rejected']
function readChoices() {
  let data = new URL(location.href).searchParams.get('edits')
  try { data = sessionStorage.getItem(storageKey) || data } catch {}
  return /^[012]{5}$/.test(data) ? Array.from(data, code => states[code]) : keys.map(() => 'open')
}
function saveChoices(values) {
  const data = values.map(v => states.indexOf(v)).join('')
  try {
    sessionStorage.setItem(storageKey,data)
    if (one('#storage-note')) one('#storage-note').textContent = 'Decisions stay in this browser tab.'
  } catch {
    const url = new URL(location.href)
    url.searchParams.set('edits',data)
    try { history.replaceState(null,'',url) } catch { /* Local file previews */ }
    many('a[href*="review/"],a[href*="drafting/"],a[href*="research/"]').forEach(a => {
      const [path, args] = a.getAttribute('href').split('?')
      const params = new URLSearchParams(args)
      params.set('edits',data)
      a.setAttribute('href',path+'?'+params)
    })
  }
}
if (pageName === 'research' && new URL(location.href).searchParams.has('edits')) {
  saveChoices(readChoices())
}
if (pageName === 'review') {
  const clauses = many('[data-clause]')
  const files = many('[data-file]')
  const decisions = readChoices()
  const actions = one('.actions')
  const outcome = one('.outcome')
  const status = one('#announcement')
  const next = one('.pending')
  const undo = one('.undo')
  const reset = one('.reset')
  const showAll = one('.all-clauses')
  let active = Math.max(0,keys.indexOf(requested))
  let view = 'current'

  function render() {
    const key = keys[active]
    const decision = decisions[active]
    const count = decisions.filter(d => d !== 'open').length
    one('[data-current]').textContent = active+1
    files.forEach((file,i) => file.hidden = i !== active)
    clauses.forEach((clause,i) => {
      const state = decisions[i]
      clause.classList.toggle('active',i === active)
      const word = state === 'accepted' ? view : 'original'
      many('[data-word]',clause).forEach(node => node.hidden = node.dataset.word !== word)
      const marker = one('.decision',clause)
      marker.textContent = state === 'open' ? String(i+1) : state === 'accepted' ? '✓' : '×'
      marker.dataset.state = state
      const link = one('[data-jump]',clause)
      link.setAttribute('aria-label',link.innerText + ', suggestion ' + (i+1) + ', ' + state)
      if (i === active) link.setAttribute('aria-current','true')
      else link.removeAttribute('aria-current')
    })
    actions.hidden = decision !== 'open'
    outcome.hidden = !actions.hidden
    one('.result').textContent = decision === 'accepted' ? 'Accepted · Draft updated' : 'Rejected · Original kept'
    next.hidden = count === keys.length
    one('.complete').hidden = !next.hidden
    one('.meter span').style.width = count / keys.length * 100 + '%'
    one('.decisions').textContent = count === keys.length ? 'Review complete' : count + ' of 5 reviewed'
    reset.disabled = count === 0
    carry(key)
    saveChoices(decisions)
  }
  function select(index) {
    active = index
    render()
    status.textContent = 'Suggestion ' + (active+1) + '. ' + one('h3',files[active]).textContent + '. ' + one('p:not(.change)',files[active]).textContent + ' ' + decisions[active]
  }
  bindSteps(keys.length,select)
  many('[data-jump]').forEach(link => link.addEventListener('click',event => {
    event.preventDefault()
    select(keys.indexOf(link.dataset.jump))
  }))
  // The numbered markers are a second pointer target for the keyboard-accessible links.
  clauses.forEach((clause,i) => one('.decision',clause).addEventListener('click',() => select(i)))
  showAll.hidden = false
  showAll.addEventListener('click', () => {
    const expanded = one('.clauses').classList.toggle('expanded')
    showAll.setAttribute('aria-expanded',expanded)
    showAll.textContent = expanded ? 'Show selected clause' : 'Show all clauses'
  })
  function choose(state) {
    decisions[active] = state
    if (state !== 'open') one('details',files[active]).open = false
    if (view === 'original') one('[data-mode="current"]').click()
    else render()
    status.textContent = state === 'open' ? 'Decision undone.' : one('.result').textContent
    const focus = state === 'open' ? one('[data-choice]') : undo
    focus.focus()
    const passage = clauses[active].getBoundingClientRect()
    if (passage.top < 0 && focus.getBoundingClientRect().bottom - passage.top < innerHeight - 24) {
      clauses[active].scrollIntoView({block:'start'})
    }
  }
  many('[data-choice]').forEach(btn => btn.addEventListener('click',() => choose(btn.dataset.choice)))
  undo.addEventListener('click',() => choose('open'))
  next.addEventListener('click',() => {
    let index = (active+1) % keys.length
    while (decisions[index] !== 'open') index = (index+1) % keys.length
    select(index)
    one('[data-choice]').focus()
  })
  reset.addEventListener('click',() => {
    decisions.fill('open')
    files.forEach(file => one('details',file).open = false)
    active = 0
    one('[data-mode="current"]').click()
    one('.steps button').focus()
    status.textContent = 'All five suggestions are open. Original wording restored.'
  })
  one('[data-return]').addEventListener('click',e => {
    e.preventDefault()
    select(0)
    one('[data-jump]').focus()
    one('.desk').scrollIntoView({block:'start'})
  })
  one('.decide').hidden = one('.tally').hidden = reset.hidden = false
  showModes(one('.reading'),'mode','current', id => {
    view = id
    render()
  })
  showModes(one('.ruler'),'days','30', days => {
    const delta = 90-Number(days)
    one('#brief-length').style.width = days/90*100 + '%'
    one('#brief-length').textContent = days + ' days'
    one('.finding').textContent = delta ? 'The agreement requires notice ' + delta + ' days earlier.' : 'The periods match. Both call for 90 days’ notice.'
  })
  window.addEventListener('pageshow', e => {
    if (e.persisted) {
      decisions.splice(0,keys.length,...readChoices())
      render()
    }
  })
}

if (pageName === 'drafting') {
  let choices = readChoices()
  let set = choices.some(s => s !== 'open') ? 'mine' : 'proposed'
  let version = 'redline'
  const focusIndex = keys.indexOf(requested)
  const rows = many('[data-draft]')
  function render() {
    rows.forEach((row,i) => {
      const show = set === 'proposed' || choices[i] === 'accepted' ? version : 'original'
      row.classList.toggle('flagged',i === focusIndex)
      many('[data-version]',row).forEach(p => p.hidden = p.dataset.version !== show)
      const link = one('[data-ledger="'+keys[i]+'"]')
      const state = choices[i]
      one('span:last-child',link).textContent = state.charAt(0).toUpperCase() + state.slice(1)
      link.dataset.state = state
    })
    const n = choices.filter(s => s === 'accepted').length
    one('#ledger-summary').textContent = version === 'original' ? 'Original wording, before any edits.'
      : set === 'proposed' ? 'Previewing all five edits, including any you rejected.'
      : n === 0 ? 'No edits accepted. Your draft still matches the original.'
      : 'Your draft includes ' + n + (n === 1 ? ' accepted edit.' : ' accepted edits.')
    const open = choices.indexOf('open')
    carry(keys[focusIndex >= 0 ? focusIndex : Math.max(0,open)])
    saveChoices(choices)
  }
  showModes(one('.compare-tabs'),'set',set,id => { set = id; render() })
  showModes(one('.compare-tabs'),'mode',version,id => { version = id; render() })
  window.addEventListener('pageshow', e => {
    if (e.persisted) {
      choices = readChoices()
      render()
    }
  })
}
