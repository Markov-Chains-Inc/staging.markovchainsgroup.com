const menuButton = document.querySelector('.menu');
const navigation = document.getElementById('primary');
const compact = matchMedia('(max-width: 760px)');

function showMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.hidden = compact.matches && !open;
}

function alignMenu() {
  menuButton.hidden = !compact.matches;
  showMenu(false);
}

alignMenu();
compact.addEventListener('change', alignMenu);
menuButton.addEventListener('click', () => showMenu(navigation.hidden));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compact.matches && !navigation.hidden) {
    showMenu(false);
    menuButton.focus();
  }
});

const select = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];

function mark(root, key, value) {
  root.dataset[key] = value;
  for (const button of all('button[data-' + key + ']', root)) {
    button.setAttribute('aria-pressed', String(button.dataset[key] === value));
  }
}

function switches(root, key, onChange) {
  for (const button of all('button[data-' + key + ']', root)) {
    button.parentElement.hidden = false;
    button.addEventListener('click', () => {
      mark(root, key, button.dataset[key]);
      onChange?.(button.dataset[key]);
    });
  }
}

// An observation is one frame, not a person identifier. All values are fictional.
const waiting = [1, 4, 2, 4, 4, 5, 2, 1];
const entries = [0, 1, 2, 3, 3, 3];
const exits = [0, 0, 0, 0, 1, 1];
const shelf = ['Box on the shelf', 'Box moved', 'View blocked', 'Box visible below'];
const sequences = {
  checkout: {
    frames: waiting, start: 4, moments: ['queue', 'easing'],
    title: 'When to open another till',
    summary: '4 waiting at checkout', context: 'Two checks in a row. A second till could help.',
    story: 'Trusted Eyes would count the people waiting at each check. A brief rush could pass quietly. A line that stays long could prompt the team to help.',
    link: 'Test the queue rule', output: '4 waiting',
    privacy: 'A count and a place would give the team enough to check the line. We plan to leave faces, clothing and individual paths out of that message.'
  },
  entrance: {
    frames: entries, start: 3, moments: ['entries', 'exits'],
    title: 'How busy is the door?',
    summary: '3 inward crossings', context: 'One person turns back. The entry still counts.',
    story: 'A shop could use door traffic to plan cover. Trusted Eyes would count each crossing in the chosen direction, even if someone came back through the same door.',
    link: 'Move the counting line', output: '3 entries',
    privacy: 'The team could compare totals across shifts. We would discard the pictures and the short paths used to work out which way people moved.'
  },
  aisles: {
    frames: shelf, start: 1, moments: ['shelf', 'blocked'],
    title: 'A box leaves the shelf',
    summary: 'Box moved in aisle 02', context: 'The lower shelf is hidden. Check the display.',
    story: 'A colleague could check the shelf when a box moves. If a bag blocks the view, Trusted Eyes would flag that gap and leave the question of what happened open.',
    link: 'Review the shelf change', output: 'Box moved',
    privacy: 'The shelf location and a description of the change could tell a colleague where to look. We would leave out the shopper’s appearance and make no guess about intent.'
  }
};

const rules = {
  entries: ['Count each crossing into the shop. A return trip adds nothing to the entry total.', 'Faces, individual paths and repeat visits. A team planning cover needs only a total for the period.'],
  exits: ['Count each outward crossing. Only movement out of the shop adds to this total.', 'Images, personal details and links to earlier entries. An exit count needs only a direction and a crossing.'],
  shelf: ['Flag a change at the upper shelf. Leave the destination open if the box disappears from view.', 'Images of shoppers or guesses about intent. The shelf location and a short note are enough to check the display.'],
  blocked: ['Mark the lower shelf as unclear while a bag covers it. Wait for a clear frame before describing what is there.', 'Faces, clothing, video and the owner of the bag. Only the visibility of the shelf matters here.']
};

// Six illustrated positions at the entrance. The middle path doubles back.
const paths = [
  [[168,612],[251,548],[320,510],[347,501],[366,488],[392,467]],
  [[124,592],[172,587],[236,541],[273,533],[196,565],[163,609]],
  [[225,645],[239,626],[259,588],[305,546],[337,522],[371,499]]
];
function drawEntrance(monitor, index) {
  all('.in-one, .in-two, .in-three', monitor).forEach((person, i) => {
    const [x, y] = paths[i][index];
    person.style.left = x / 16 + '%';
    person.style.top = y / 7 + '%';
    person.classList.toggle('flip', i === 1 && index > 3);
  });
}

function describe(area, moment, index, threshold) {
  const value = sequences[area].frames[index];
  if (area === 'checkout') {
    const rising = moment === 'queue';
    const busy = value >= threshold;
    const held = busy && index > 0 && waiting[index - 1] >= threshold;
    const easing = !busy && waiting[index - 1] >= threshold;
    const rule = rising
      ? 'Prompt staff after two checks in a row at or above the threshold.'
      : 'Send an update when the count falls below the threshold after a busy check.';
    const discard = rising
      ? 'Faces, clothing, names and video. A count and a location give the team enough to check the line.'
      : 'Images and individual waiting times. Comparing adjacent totals shows when the line gets shorter.';
    let message = 'No prompt';
    let why = value + ' waiting. The count is below the threshold.';
    if (rising && held) {
      message = value + ' waiting at checkout';
      why = 'At least ' + threshold + ' people for two checks. A colleague could check whether another till would help.';
    } else if (!rising && easing) {
      message = 'Line down to ' + value;
      why = 'The previous count was ' + waiting[index - 1] + '. Staff could check whether the extra till is still needed.';
    } else if (busy) {
      why = value + ' waiting. ' + (rising ? 'Wait for a second busy check.' : 'The line is still at or above the threshold.');
    }
    return {rule, discard, message, why};
  }
  const [rule, discard] = rules[moment];
  if (area === 'entrance') {
    const incoming = moment === 'entries';
    const count = incoming ? entries[index] : exits[index];
    const message = count + (incoming ? (count === 1 ? ' entry' : ' entries') : (count === 1 ? ' exit' : ' exits'));
    const why = incoming
      ? ['Nobody has crossed into the shop yet.', 'The first inward crossing adds one.', 'A second person crosses into the shop.', 'All three have crossed the door line.', 'One person turns back. The inward total stays the same.', 'The shop could use this total to plan cover.'][index]
      : count ? 'One outward crossing. The earlier entries stay separate.' : 'Nobody has crossed out of the shop yet.';
    return {rule, discard, message, why};
  }
  const blocked = moment === 'blocked';
  const message = blocked
    ? ['Lower shelf hidden', 'Lower shelf hidden', 'Lower shelf hidden', 'View clear again'][index]
    : ['No change', 'Box moved in aisle 02', 'Destination unclear', 'Check the lower shelf'][index];
  const why = blocked
    ? index === 3 ? 'The bag has moved. A colleague could check the visible box.' : 'The bag covers the lower shelf. Staff could wait until the shelf is visible again.'
    : ['The amber box is still on the upper shelf.', 'The box moves down. Its destination is still unclear.', 'The bag hides the box. The team could check the display in person.', 'A similar box is now visible. The frames can’t establish whether it’s the same one.'][index];
  return {rule, discard, message, why};
}

function instrument(root, isLab) {
  const deck = select('.deck', root);
  const monitor = select('.monitor', deck);
  const transport = select('.transport', deck);
  const ticks = select('.ticks', deck);
  const play = select('.play', deck);
  const prev = select('.prev', deck);
  const next = select('.next', deck);
  const params = new URLSearchParams(location.search);
  let area = Object.hasOwn(sequences, params.get('area')) ? params.get('area') : 'checkout';
  let moment, index, timer;
  let threshold = 4;
  const setText = (name, value) => { select(name, root).textContent = value; };
  function stop() {
    clearInterval(timer);
    timer = null;
    play.classList.remove('playing');
    play.setAttribute('aria-label', 'Play sequence');
  }
  function showFrame(i) {
    index = i;
    const series = sequences[area].frames;
    const label = area === 'checkout' ? 'Check ' : 'Frame ';
    const value = series[index];
    const {message, why, rule, discard} = describe(area, moment, index, threshold);
    if (area === 'checkout') monitor.dataset.count = value;
    if (area === 'entrance') drawEntrance(monitor, index);
    if (area === 'aisles') {
      all('.film img', monitor).forEach((img, j) => { img.hidden = j !== index; });
    }
    setText('.frame-stamp', label + (index + 1) + ' of ' + series.length + (area === 'checkout' ? ' · ' + value + ' waiting' : ''));
    all('button', ticks).forEach((btn, j) => btn.setAttribute('aria-pressed', String(j === i)));
    prev.disabled = i === 0;
    next.disabled = i === series.length - 1;
    if (next.disabled) stop();
    if (isLab) {
      setText('.notice strong', message);
      setText('.notice p', why);
      setText('.rule', rule);
      setText('.omissions p', discard);
      setText('.limit strong', threshold + ' people');
      select('.limit button:first-child', root).disabled = threshold === 2;
      select('.limit button:last-child', root).disabled = threshold === 5;
    } else {
      setText('.caption', area === 'entrance' ? message + '. ' + why : why);
    }
  }
  function seek(i) {
    stop();
    showFrame(i);
  }
  function loadArea(name) {
    area = name;
    const example = sequences[area];
    mark(root, 'area', area);
    moment = example.moments[0];
    const film = select('.film', deck);
    film.hidden = area !== 'aisles';
    select('.scene', monitor).hidden = !film.hidden;
    const detail = select(isLab ? '.related a' : '.story a', root);
    detail.setAttribute('href', (isLab ? '../' : '') + 'shop-floor/' + area + '/');
    detail.textContent = example.link;
    if (isLab) {
      mark(root, 'moment', moment);
      for (const group of all('.moments .switch', root)) {
        group.hidden = !select('[data-moment="' + moment + '"]', group);
      }
      select('.limit', root).hidden = area !== 'checkout';
    } else {
      setText('.signal strong', example.summary);
      setText('.signal span', example.context);
      setText('.story h2', example.title);
      setText('.story p', example.story);
      setText('.transfer strong', example.output);
      setText('.boundary p', example.privacy);
      select('.example', deck).lastChild.textContent = ' ' + ({entrance:'Door',aisles:'Shelf',checkout:'Checkout'})[area] + ' sequence';
      for (const link of all('a[href^="trusted-eyes/"]')) {
        link.setAttribute('href', 'trusted-eyes/?area=' + area);
      }
    }
    ticks.replaceChildren();
    example.frames.forEach((v, j) => {
      const button = document.createElement('button');
      button.type = 'button';
      const check = area === 'checkout';
      const position = (check ? 'Check ' : 'Frame ') + (j + 1) + ' of ' + example.frames.length;
      if (check) button.style.setProperty('--level', v);
      button.setAttribute('aria-label', check ? position + ', ' + v + ' waiting' : position);
      button.addEventListener('click', () => seek(j));
      ticks.append(button);
    });
    seek(example.start);
  }
  transport.hidden = false;
  play.addEventListener('click', () => {
    if (timer) return stop();
    const length = sequences[area].frames.length;
    if (index === length - 1) showFrame(0);
    play.setAttribute('aria-label', 'Pause sequence');
    play.classList.add('playing');
    timer = setInterval(() => showFrame(index + 1), 1900);
  });
  prev.addEventListener('click', () => seek(index - 1));
  next.addEventListener('click', () => seek(index + 1));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  switches(root, 'view', view => {
    const privateView = view === 'private';
    const explanation = area === 'aisles' && isLab
      ? (privateView ? 'Only the shelf and the obstruction remain visible.' : 'The full frame includes the shopper beside the shelf.')
      : (privateView ? 'Uniform shapes replace the people. Amber highlights the selected area.' : 'The illustration includes people, their clothing and their baskets.');
    setText('.view-description', explanation);
    if (!isLab && view === 'private') reveal();
  });
  switches(root, 'area', loadArea);
  if (isLab) {
    select('.moments', root).hidden = false;
    switches(root, 'moment', value => {
      moment = value;
      seek(({queue:4, easing:6, entries:3, exits:4, shelf:1, blocked:2})[value]);
    });
    all('.limit button', root).forEach((btn, i) => {
      btn.addEventListener('click', () => {
        threshold += i ? 1 : -1;
        seek(index);
      });
    });
  }
  function reveal() {
    if (area !== 'checkout' || !matchMedia('(min-width:1001px) and (prefers-reduced-motion:no-preference)').matches) return;
    const stage = select('.showcase', root);
    stage.classList.add('arrive');
    function clear() {
      stage.classList.remove('arrive');
      stage.removeEventListener('pointerdown', clear);
      stage.removeEventListener('keydown', clear);
      clearTimeout(timeout);
    }
    const timeout = setTimeout(clear, 1100);
    stage.addEventListener('pointerdown', clear);
    stage.addEventListener('keydown', clear);
  }
  loadArea(area);
  if (!isLab) reveal();
}

const overview = select('.experience');
const lab = select('.lab');
if (overview) instrument(overview, false);
if (lab) instrument(lab, true);

const compare = select('.comparison');
if (compare) {
  const slider = select('input', compare);
  for (const el of [slider, select('.divider'), select('.slide-tip')]) el.hidden = false;
  const update = () => {
    compare.style.setProperty('--split', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% raw view, ' + (100 - slider.value) + '% private view');
    select('.before-tag').hidden = slider.value < 34;
    select('.after-tag').hidden = slider.value > 61;
  };
  slider.addEventListener('input', update);
  update();
}

const door = select('.threshold');
if (door) {
  function positionLine(line) {
    door.dataset.mode = line;
    select('.takeaway blockquote').textContent = line === 'door'
      ? '“Three inward crossings at the door.”'
      : '“Two inward crossings at the inner line.”';
    all('[data-panel]', door).forEach(item => item.hidden = item.dataset.panel !== line);
  }
  switches(door, 'line', positionLine);
  positionLine('door');
}

const frames = select('.storyboard');
if (frames) {
  select('.review-choice').hidden = false;
  frames.classList.add('pending');
  switches(frames, 'answer', answer => {
    frames.classList.remove('pending');
    select('.review-choice p').textContent = {
      shelf: 'A matching box appears in frame 4. Frame 3 alone can’t place it on that shelf.',
      bag: 'The bag hides the shelf. We never see the box go inside it.',
      unknown: 'Exactly. The box is out of sight until a similar one appears on the shelf below.'
    }[answer];
  });
}

const queue = select('.queue-demo');
if (queue) {
  const bars = all('.bars button', queue);
  function inspect(i) {
    bars.forEach((btn,j) => btn.setAttribute('aria-pressed', String(i === j)));
    queue.dataset.count = waiting[i];
    select('.frame-stamp', queue).textContent = 'Check ' + (i + 1) + ' · ' + waiting[i] + ' waiting';
  }
  bars.forEach((btn,i) => {
    btn.disabled = false;
    btn.addEventListener('click', () => inspect(i));
  });
  switches(queue, 'rule', rule => {
    const [first, explanation] = {
      one: [2, 'The first four people trigger a prompt. The line falls back to two at the very next check.'],
      two: [5, 'Four people are waiting at both checks 4 and 5. The first brief rush passes without a prompt.'],
      three: [6, 'The queue stays at four or more for three checks, then drops to two. This rule delays the call for help.']
    }[rule];
    queue.dataset.mode = rule;
    select('.outcomes h2').textContent = 'First prompt at check ' + first;
    select('.outcomes p').textContent = explanation;
    const count = waiting[first - 1] === 5 ? 'Five' : 'Four';
    select('.takeaway blockquote').textContent = '“' + count + ' people waiting at checkout. Check whether another till would help.”';
    inspect(first - 1);
  });
}
