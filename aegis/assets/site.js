(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => [...root.querySelectorAll(s)];
  const show = item => { item.hidden = false };
  const press = (b, value) => b.setAttribute('aria-pressed', value);
  const toggle = (button, open) => {
    button.setAttribute('aria-expanded', String(open));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  };
  const isOpen = b => b.getAttribute('aria-expanded') === 'true';
  const menu = $('.menu-toggle'), areas = $('.sub-toggle');
  const narrow = window.matchMedia('(max-width: 980px)');
  const adapt = () => {
    menu.hidden = !narrow.matches;
    toggle(menu, !narrow.matches);
    toggle(areas, false);
  };
  show(areas);
  adapt();
  narrow.addEventListener('change', adapt);
  for (const b of [menu, areas]) b.addEventListener('click', () => toggle(b, !isOpen(b)));
  function dismiss({target}) {
    if (!target.closest('.subnav')) toggle(areas, false);
    if (narrow.matches && !target.closest('.mast')) toggle(menu, false);
  }
  document.addEventListener('click', dismiss);
  document.addEventListener('focusin', dismiss);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const active = isOpen(areas) ? areas : narrow.matches && isOpen(menu) && menu;
    if (active) {toggle(active, false);active.focus()}
  });
  // Toggle groups share the same pressed state with their illustrations.
  function group(el, change, initial = 0) {
    const buttons = all('button', el);
    const set = index => buttons.forEach((b, i) => press(b, i === index));
    set(initial);
    buttons.forEach((b, i) => b.addEventListener('click', () => {set(i); change(i)}));
    show(el);
    return set;
  }
  const slugs = ['software','networks','data-access'];
  const areasList = ['Software','Networks','Data access'];
  const observed = ['Readers can change project records.', 'Guests can reach a private service.', 'A former reviewer can open the export.'];
  const resolved = ['Only editors can change project records.', 'Guests can no longer reach the private service.', 'The former reviewer can no longer open the export.'];
  // Carry the same point through the navigation and the in-page links.
  const walkLinks = all('a[href*="inspection-walk/"]');
  const reportLinks = all('a[href*="example-report/"]');
  function linkPoint(links, index) {
    links.forEach(a => a.hash = slugs[index]);
  }
  slugs.forEach((slug, i) => {
    if (document.body.classList.contains(slug)) linkPoint([...walkLinks, ...reportLinks], i);
  });
  const map = $('.plan');
  function scan() {
    map.classList.remove('scanning');
    void map.offsetHeight;
    map.classList.add('scanning');
  }
  function paint(index, closed, preview = false) {
    all('[data-point]').forEach((b,i) => {
      const wire = $('[data-wire="'+i+'"]');
      wire.classList.toggle('active', i === index);
      const temporary = preview && i === index;
      wire.classList.toggle('repaired', temporary || closed.includes(i));
      b.classList.toggle('closed', closed.includes(i));
      b.setAttribute('aria-label', '0'+(i+1)+' '+areasList[i]+(temporary?', trial closure':closed.includes(i)?', path closed':''));
      press(b, i === index);
    });
  }
  function bindPlan(select) {
    all('[data-point]').forEach((b,i) => {
      show(b);
      b.addEventListener('click', () => select(i));
      // The number and the mark on the equipment perform one action.
      $('[data-wire="'+i+'"]').addEventListener('click', () => b.click());
    });
    scan();
  }

  if ($('.home')) {
    const check = [
      'Check edit permission when the log saves a change. A reader’s edit should stop there. An editor’s should go through.',
      'Limit the private service to staff networks. A guest connection should stop at the boundary. Staff should still get through.',
      'Remove the former reviewer’s permission on the shared file. Check that the project team can still open it.'
    ];
    let selected = 0, after = false;
    function compare(showAfter) {
      all('.flow').forEach(f => f.classList.toggle('repaired', showAfter));
    }
    function select(i) {
      selected = i;
      paint(i,after ? [0,1,2] : []);
      $('#index').textContent = (after?'Repair':'Finding')+' 0'+(i+1);
      $('#observation').textContent = (after ? resolved : observed)[i];
      linkPoint([...walkLinks, ...reportLinks], i);
      all('[data-pick]').forEach(b=>press(b, +b.dataset.pick === i));
      $('#detail-id').textContent = '0'+(i+1)+' / '+areasList[i];
      all('.evidence,.pair').forEach(el=>el.hidden = +(el.dataset.evidence ?? $('.flow',el).dataset.flow) !== i);
      $('#detail-item').textContent = ['Project log','Private service','Shared export'][i];
      $('#check').textContent = check[i];
    }
    group($('.hero .choice'),i=>{after=!!i;select(selected);scan()});
    group($('.result-switch'),compare,1);
    all('[data-pick]').forEach(b=>{show(b);b.addEventListener('click',()=>select(+b.dataset.pick))});
    bindPlan(select);
    select(0);
  }
  // The walk uses only the fictional records below. A trial changes the
  // drawing, but only a successful pair of checks can close a finding.
  if ($('#task')) {
    const cases = [
      {
        rule:'Readers may view entries. Only editors may change them.',
        fact:'A reader changed a draft to “Approved”. A team could act on a decision no editor made.',
        short:'Unapproved edits', goal:'Keep the log editable for editors only.',
        options:['Make the whole log read-only','Check the edit permission on save','Add a reminder about editing'],
        answer:1, wide:0, keep:'Editor saves an edit', stop:'Reader saves an edit',
        feedback:['The decision is protected, but editors have lost their ability to update the log.','Readers can still view the entry. Only editors can save changes.','The reminder leaves the reader’s edit permission in place.']
      },
      {
        rule:'Only the staff network should reach the private service.',
        fact:'A guest device connected to the service. The connection alone does not show access to entries.',
        short:'Guest connection', goal:'Keep staff connected to the private service.',
        options:['Limit the service to staff networks','Change the guest network name','Disconnect the private service'],
        answer:0, wide:2, keep:'Staff connection', stop:'Guest connection',
        feedback:['Guests can no longer reach the private service. Staff can still connect.','The name changes. The guest connection rule stays the same.','This closes the guest route and cuts staff off from their work.']
      },
      {
        rule:'Only the current project team should open the export.',
        fact:'The former reviewer can still open a file in the shared folder. It contains a copy of the decisions.',
        short:'Shared copy', goal:'Keep the exported copy available to the team.',
        options:['End the project review again','Remove access for everyone','Remove the old file permission'],
        answer:2, wide:1, keep:'Team opens file', stop:'Former reviewer opens file',
        feedback:['Ending the review leaves the separate file permission unchanged.','No one can read the export, including the people who need it.','The former reviewer loses access to the shared file. Earlier downloads remain outside this check.']
      }
    ];
    const task = $('#task');
    const title = i => '0'+(i+1)+' / '+areasList[i];
    const button = (action,label,cl='btn',value='') =>
      '<button type="button" class="'+cl+'" data-action="'+action+'" data-value="'+value+'">'+label+'</button>';
    const arrow = $('.walk-links .arrow').outerHTML;
    const phases = all('.phases span');
    const start = () => Math.max(0,slugs.indexOf(location.hash.slice(1)));
    let current, queue, done, mode, trial, resume;
    function reset() {
      queue = [];
      done = [];
      mode = 'inspect';
      resume = 'inspect';
      current = start();
      trial = null;
      render();
      scan();
    }
    function review(i) {
      return '<p class="micro">'+title(i)+'</p><h2>'+observed[i]+'</h2>'+
        '<p><strong>Expected</strong> '+cases[i].rule+'</p><p><strong>Observed</strong> '+cases[i].fact+'</p>';
    }
    function ordering() {
      return '<h2>Order the repairs.</h2><p>Move the most urgent repair to the top. Start with the consequence you want to prevent.</p>'+
        '<ol class="queue">'+queue.map((i,n)=>'<li><span><b>0'+(i+1)+'</b>'+cases[i].short+'</span>'+
        '<span>'+ (n>0 ? button('up','<span aria-hidden="true">↑</span><span class="sr">Move '+cases[i].short+' up</span>','move',n):'')+
        (n<queue.length-1?button('down','<span aria-hidden="true">↓</span><span class="sr">Move '+cases[i].short+' down</span>','move',n):'')+'</span></li>').join('')+'</ol>'+
        button('suggest','Use suggested order','small-link')+
        '<p class="reason">'+(queue.join() === '0,2,1' ? 'Suggested order. A changed decision can trigger work. A readable copy comes before a connection with unknown access.' : ['First you protect decisions from changes by readers.','First you close the guest connection. The log and its copy are still exposed.','First you limit who can read the export. Readers can still change the log.'][queue[0]])+'</p>'+
        button('repair','Test first repair '+arrow);
    }
    function repairs(c) {
      const options = c.options.map((option,n)=>button('trial',option,'option',n)).join('');
      const checked = trial !== null;
      const success = trial === c.answer;
      const stops = success || trial === c.wide;
      const outcome = checked ? '<div class="feedback" role="status"><div>'+c.stop+'<b>'+(stops?'Blocked':'Allowed')+'</b></div><div>'+c.keep+'<b>'+(trial === c.wide?'Blocked':'Allowed')+'</b></div><p>'+c.feedback[trial]+'</p></div>':'';
      return '<p class="micro">'+title(current)+'</p><h2>'+c.short+'</h2><p>'+c.goal+'</p><div class="options">'+options+'</div>'+outcome+
        (success ? button('confirm','Confirm repair '+arrow) : '<p class="hint">'+(checked?'Try a different repair.':'Choose a change to test both paths.')+'</p>')+
        (!done.length?button('order','Change order','small-link'):button('undo','Undo last repair','small-link'));
    }
    function end() {
      return '<h2>Three paths closed.</h2><p>The intended permissions still work in this example. These checks cover only the shared log, the private service and this copy.</p><ol class="verified">'+done.map(i=>'<li>'+resolved[i]+'</li>').join('')+'</ol>'+
      '<a class="btn" href="../example-report/#'+slugs[done[0]]+'">View example report '+arrow+'</a>'+button('undo','Undo last repair','small-link');
    }
    function render(focusAction) {
      const c = cases[current];
      const pathClosed = mode==='repair' && (trial===c.answer || trial===c.wide);
      const collected = queue.includes(current);
      paint(current, done, pathClosed);
      linkPoint(reportLinks, done.length===3 ? done[0] : current);
      const stage = mode==='review' ? 'inspect' : mode==='end' ? 'repair' : mode;
      phases.forEach((s,n)=>s.classList.toggle('here', n===['inspect','order','repair'].indexOf(stage)));
      $('#total').textContent = queue.length+' / 3 collected';
      $('#closed').textContent = done.length+' / 3 closed'+(mode==='repair' && trial!==null?' · trial':'');
      all('[data-point]').forEach((b,i)=>{
        b.classList.toggle('collected',queue.includes(i));
        b.setAttribute('aria-label',b.getAttribute('aria-label')+(queue.includes(i)?', collected':''));
      });
      if (mode==='inspect') {
        task.innerHTML = review(current)+(collected?'<p class="saved">Finding collected</p>':'')+
         (queue.length===3 ? button('order','Order repairs '+arrow) : button(collected?'next':'add',(collected?'Next uncollected point':'Collect finding')+' '+arrow));
      } else if(mode==='review'){
        task.innerHTML = review(current)+'<p class="saved">'+(done.includes(current)?resolved[current]:'Repair '+(queue.indexOf(current)+1)+' in your order')+'</p>'+
          button('return',resume==='end'?'Back to results':resume==='repair'?'Continue repairs':'Back to repair order');
      } else if(mode==='order') task.innerHTML = ordering();
      else if(mode==='repair') {
        task.innerHTML = repairs(c);
        all('.option').forEach((b,n)=>press(b,n===trial));
      } else task.innerHTML = end();
      $('#walk-status').textContent = mode==='inspect'||mode==='review' ? observed[current]+' '+c.fact :
        mode==='repair' && trial!==null ? c.feedback[trial] :
        mode==='order' ? 'Repair order. '+queue.map(i=>cases[i].short).join(', ') : $('h2',task).textContent;
      if(focusAction) {
        const next = $(focusAction,task) || task;
        if(next.tagName === "H2") next.tabIndex=-1;
        next.focus({preventScroll:true});
        const bounds = task.getBoundingClientRect();
        if(bounds.top<0 || bounds.bottom>innerHeight) {
          const station = $('#station').getBoundingClientRect();
          const top = bounds.bottom - station.top < innerHeight ? station.top : bounds.top - 50;
          window.scrollBy(0, top - 12);
        }
      }
    }
    function select(i) {
      if(mode!=='inspect') {
        if(mode!=='review') resume=mode;
        mode='review';
      }
      trial = null;
      current=i;
      render();
      if(task.getBoundingClientRect().top > innerHeight-120) task.scrollIntoView({block:'nearest'});
    }
    task.addEventListener('click', e=>{
      const b=e.target.closest('button');
      if(!b) return;
      const {action,value}=b.dataset, n=+value;
      let target = 'h2';
      if(action==='add' || action==='next') {
        if(!queue.includes(current)) queue.push(current);
        if(queue.length===3) mode='order';
        current=queue.length===3 ? queue[0] : cases.findIndex((c,i)=>!queue.includes(i));
      } else if(action==='order' || action==='return') {
        mode=action==='return'?resume:'order';
        current=queue[done.length] ?? queue[0];
      } else if(action==='up' || action==='down') {
        const pos = action==='up'?n-1:n+1;
        [queue[n],queue[pos]]=[queue[pos],queue[n]];
        current=queue[0];
        target='.queue li:nth-child('+(pos+1)+') [data-action="'+action+'"]';
        if(pos===0 || pos===2) target='.queue li:nth-child('+(pos+1)+') button';
      } else if(action==='suggest') {
        queue=[0,2,1];current=0;
        target='[data-action="suggest"]';
      } else if(action==='repair') mode='repair';
      else if(action==='trial') {
        trial=n;
        target='[data-action="trial"][data-value="'+n+'"]';
        scan();
      } else if(action==='confirm') {
        done.push(current);
        mode=done.length===3?'end':'repair';
        current=queue[done.length] ?? current;
      } else if(action==='undo') {
        current=done.pop();
        mode='repair';
      }
      if(action!=='trial') trial=null;
      render(target);
    });
    show($('.desk'));
    show($('#restart'));
    $('#restart').addEventListener('click',reset);
    window.addEventListener('hashchange',()=>{if(slugs.includes(location.hash.slice(1))) reset()});
    bindPlan(select);
    reset();
  }

  function panels(groupSelector, panelsSelector, change = ()=>{}, initial = 0) {
    const panels = all(panelsSelector);
    const render = i => {
      panels.forEach((p,n)=>p.hidden=n!==i);
      change(i);
    };
    const set = group($(groupSelector),render,initial);
    const select = i=>{set(i);render(i)};
    select(initial);
    return select;
  }

  if ($('.permissions')) {
    let editor = false, repaired = false;
    function update() {
      const saves = editor || !repaired;
      $('#expect').textContent = editor?'Yes':'No';
      $('#edit').textContent = saves?'Yes':'No';
      $('#edit').classList.toggle('match',editor || repaired);
      $('#entry').textContent = saves?'Approved':'Draft';
      $('#note').textContent = editor ?
        'An editor can approve an entry. The permission to delete stays off.' :
        repaired ? 'The reader sees the draft. The log refuses the edit and keeps the entry unchanged.' :
        'The log saved a reader’s change. Another team could act on an approval the editor never gave.';
    }
    group($('.roles'), n=>{editor=!!n;update()});
    group($('.repair-switch'), n=>{repaired=!!n;update()});
  }
  if ($('.network-test')) {
    group($('.repair-switch'), n=>{
      $('.topology').classList.toggle('repaired',n);
      $('#connection').textContent = n?'Guest path closed':'Guest path open';
      $('#network-note').textContent = n ?
        'The new rule stops the guest connection at the boundary. Staff still reach the service.' :
        'Both devices can reach the service. There’s no evidence here that a guest can read an entry.';
    });
  }
  if ($('.timeline')) {
    all('.timeline button').forEach(show);
    if ($('.file-test')) {
      panels('.timeline','.episode', i=>{
        $('.file-test').dataset.stage = i;
        $('#project-status').textContent = i?'Closed':'Open';
        $('#file-status').textContent = i===2?'Closed':'Open';
      },1);
    } else {
      const select = panels('.timeline','.step');
      all('.next-step').forEach((b,i)=>{
        show(b);
        b.addEventListener('click',()=>{
          select(i+1);
          all('.timeline button')[i+1].focus({preventScroll:true});
          $('.timeline').scrollIntoView({block:'nearest'});
        });
      });
    }
  }
  if ($('.report')) {
    const index = ()=>Math.max(0,slugs.indexOf(location.hash.slice(1)));
    const select = panels('.report-switch','.sheet',i=>linkPoint(walkLinks,i),index());
    window.addEventListener('hashchange',()=>{if(slugs.includes(location.hash.slice(1)))select(index())});
    show($('.print'));
    $('.print').addEventListener('click',()=>window.print());
  }
  document.body.classList.add('ready');
})();
