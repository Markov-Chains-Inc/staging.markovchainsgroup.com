const menu = document.querySelector('.menu');
const nav = document.getElementById('primary');

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

menu.hidden = false;
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.menu')) toggleMenu(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.mast')) toggleMenu(false);
});
const find = (sel, root = document) => root.querySelector(sel);
const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
function choose(group, index) {
  all('button', group).forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
}
function reveal(node) {
  const box = node.getBoundingClientRect();
  if (box.bottom > innerHeight && box.top < innerHeight) {
    node.scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
}
function react(root) {
  root.classList.remove('react');
  void root.offsetWidth;
  root.classList.add('react');
}

const exchange = find('.exchange');
if (exchange) {
  const replies = [
    ['half', 'One half. It takes up more of the pizza.', 'You saw the size! Two quarters would cover that half.', 'How can we check that two quarters really cover a half? Saem could draw two strips of the same length.'],
    ['quarter', 'I think a quarter. Four is bigger than two!', 'Four counts the pieces. More slices, less pizza in each!', '“Four is bigger than two” makes sense when you’re counting. For fractions, Saem could draw two strips of the same length.'],
    ['unsure', 'I’m not sure what to compare.', 'Look at the bright slices. Which covers more of its plate?', 'It can be hard to compare two curved slices. Saem could show the same fractions on two strips of paper.']
  ];
  const group = find('.answers', exchange);
  function reply(i) {
    choose(group, i);
    exchange.dataset.reply = i;
    const [route, pupil, tutor, followUp] = replies[i];
    find('.why p').textContent = followUp;
    find('.pupil span:last-child', exchange).textContent = pupil;
    find('.tutor span:last-child', exchange).textContent = tutor;
    find('.child', exchange).src = 'assets/learner.svg' + (i === 0 ? '#aha' : '');
    find('.action', exchange).href = 'examples/fractions/#' + route;
  }
  group.hidden = find('.choose', exchange).hidden = false;
  all('button', group).forEach((el, i) => el.addEventListener('click', () => {
    reply(i);
    react(exchange);
  }));
  reply(1);
}

const align = find('.align');
if (align) {
  const notebook = find('.notebook');
  function compare(open) {
    notebook.classList.toggle('compared', open);
    align.setAttribute('aria-pressed', String(open));
    align.textContent = open ? 'Show both strips' : 'Compare the folds';
    find('p', notebook).textContent = open
      ? 'Two quarters reach the very same line as one half.'
      : 'Look at the first fold on the top strip. Which fold lines up with it below?';
  }
  align.hidden = false;
  compare(false);
  align.addEventListener('click', () => compare(!notebook.classList.contains('compared')));
}

// Each reply contains the learner's line, Saem's response and the next scene.
// Branches can rejoin at a new problem. The script holds no learner history.
const lessons = {
  math: {
    start: {
      question: 'Which would give you more pizza?',
      picture: [2, 4],
      replies: [
        ['One half', 'You spotted the larger slice. Let’s check how many quarters fit inside it using two strips of paper.', 'cover'],
        ['One quarter', 'Four is bigger than two. Here it counts equal pieces. Sharing the same pizza four ways leaves less for each person. Let’s try paper.', 'fold'],
        ['I’m not sure', 'Forget the numbers for a moment. Look at the bright part on each plate. Let’s try sharing with friends.', 'share']
      ]
    },
    fold: {
      question: 'Which piece reaches farther along the paper?',
      picture: 'paper',
      replies: [
        ['One half', 'Yes. It goes all the way to the middle. A quarter stops halfway there.', 'thirds'],
        ['One quarter', 'Start at the left edge. One yellow piece stops at the first fold. The blue piece reaches the second fold.', 'cover'],
        ['They match', 'The whole strips match. Compare just the first piece of each. The blue one reaches twice as far.', 'cover']
      ]
    },
    cover: {
      question: 'How many quarters would cover one half?',
      picture: 'paper',
      replies: [
        ['One', 'One quarter only gets to the first fold. It takes a second quarter to reach the middle.', 'thirds'],
        ['Two', 'Exactly. Two of the four yellow pieces line up with one of the two blue ones.', 'thirds'],
        ['Four', 'Four quarters cover the whole strip. Stop at the middle instead and you’ll count two.', 'thirds']
      ]
    },
    share: {
      question: 'If four friends share one pizza equally, how many slices like theirs make the whole?',
      picture: [2, 4],
      replies: [
        ['Two', 'That would feed two friends on the first plate. Count the pieces on the second plate. Each of the four friends gets a quarter.', 'fold'],
        ['Four', 'Right. Each friend gets a quarter. See how two of their shares fit into a half?', 'cover'],
        ['I need a hint', 'Give each friend one slice. Four friends need four pieces. Let’s try it with paper.', 'fold']
      ]
    },
    thirds: {
      question: 'New pizzas. Which is bigger now?',
      picture: [6, 3],
      replies: [
        ['One sixth', 'Six people have to share the first pizza. Only three share the second, so each of those three gets twice as much.', 'pairs'],
        ['One third', 'Yes. Each third spans two sixths. Now try explaining why without using the numbers.', 'why'],
        ['They’re equal', 'The whole pizzas are equal. The bright slice for one person changes when we share with more friends.', 'pairs']
      ]
    },
    pairs: {
      question: 'Imagine cutting each third in two. How many pieces will there be?',
      picture: [3, 6],
      replies: [
        ['Three', 'Three is where we started. Each piece becomes a pair. Counting three pairs gives six.', 'why'],
        ['Five', 'There are three slices to split. One extra piece from each gives three more, making six.', 'why'],
        ['Six', 'Yes. Three pairs make six. Each new piece is half as big as the one you started with.', 'why']
      ]
    },
    why: {
      question: 'Why does a half beat a quarter here?',
      picture: [2, 4],
      replies: [
        ['Fewer equal parts', 'That’s it. Divide the same amount among fewer people and each gets more. Can you make a slice twice as big as another below?'],
        ['Two is bigger', 'Four is still the bigger number. Two people get bigger shares because they split the same amount fewer ways. Try it below.'],
        ['The pizza is bigger', 'Both pizzas are the same size. It’s the number of equal pieces that changes. Try cutting your own below.']
      ]
    }
  },
  science: {
    start: {
      question: 'Where does the blue come from?',
      picture: 0,
      replies: [
        ['The lake', 'Both look blue, so that’s a good connection to test. Imagine taking the lake away.', 'desert'],
        ['Sunlight and air', 'Yes. Air molecules scatter blue light more strongly than red light. That’s why so much blue reaches us from all over the sky.', 'path'],
        ['Blue air', 'Think of the air in a clear glass. It looks clear. Air scatters the blue in sunlight more strongly than the red.', 'scatter']
      ]
    },
    desert: {
      question: 'Would a clear sky above a dry desert still look blue?',
      picture: 0,
      replies: [
        ['Yes', 'Exactly. In both places, air scatters blue light more strongly than red. The sky can look blue without a lake.', 'path'],
        ['No water, no blue', 'A desert has air above it too. It scatters blue light more strongly than red, even without water below.', 'scatter'],
        ['I’m unsure', 'Keep the white beam and the air above the lake. Replace the water with sand. The blue arrows still point in all directions.', 'scatter']
      ]
    },
    scatter: {
      question: 'What do the blue arrows show?',
      picture: 0,
      replies: [
        ['Light changing direction', 'Yes. We call that scattering. Some blue light reaches us from parts of the sky far from the sun.', 'path'],
        ['Light turning into air', 'The air stays air. The arrows show where some of the blue light goes after meeting air molecules.', 'path'],
        ['A reflection', 'A reflection could bounce off the water. These arrows turn up in the air, before the beam reaches the lake.', 'path']
      ]
    },
    path: {
      question: 'Switch between the two views. When is sunlight’s path through the air longer?',
      picture: 1,
      replies: [
        ['High sun', 'Imagine walking straight across a room, then diagonally across it. The low sun’s light takes the longer, slanting path.', 'warmth'],
        ['Sunset', 'Yes. Light from the low sun travels through more air. That gives blue light more chances to scatter away.', 'warmth'],
        ['Same distance', 'The layer of air stays about the same thickness. A beam crossing at a shallow angle travels farther inside it.', 'warmth']
      ]
    },
    warmth: {
      question: 'Why can the light near the setting sun look orange?',
      picture: 1,
      replies: [
        ['Blue scattered away', 'Yes. Less blue stays in the direct beam. The red and orange light left in that mix becomes easier to see.'],
        ['The sun cooled down', 'The sun didn’t change temperature for sunset. The longer path through air changes which colors reach us directly.'],
        ['The lake changed', 'Even over dry land, blue scatters out of the longer path. That leaves a warmer mix near the sun.']
      ]
    }
  },
  reading: {
    start: {
      question: 'What would you say about the walk?',
      replies: [
        ['It definitely rained', 'You found signs of rain. Let’s check which things the writer actually tells us.', 'words'],
        ['It probably rained', '“Probably” leaves room for another explanation. Which clue makes your guess strongest?', 'clue'],
        ['It was sunny', 'You spotted the sun at the end. Could the weather have changed during the walk?', 'time', 2]
      ]
    },
    words: {
      question: 'Which detail is written in the story?',
      replies: [
        ['A shower ended', 'That fits the gap in the clouds, but the story only tells us that the sun peeked through.', 'clue', 2],
        ['The boots were muddy', 'Exactly. That’s written down. What made the mud is something we work out.', 'clue', 0],
        ['It was raining', 'We see water under the umbrella. Rain is one explanation for that water.', 'clue', 1]
      ]
    },
    time: {
      question: 'When did the sun peek through?',
      picture: 2,
      replies: [
        ['At the door', 'Yes. That tells us about the end of the walk. The wet umbrella might tell us about an earlier part.', 'clue', 1],
        ['All the way home', 'The story only mentions the sun after the boots come off. It could have rained earlier.', 'clue', 0]
      ]
    },
    clue: {
      question: 'Which clue gives the strongest reason to suspect rain?',
      replies: [
        ['Muddy boots', 'Mud fits rain, but crossing a stream could leave the same marks. A wet umbrella is harder to explain that way.', 'test', 0],
        ['Wet umbrella', 'It’s the strongest clue here. People often open umbrellas in rain. But could something else have made it wet?', 'test', 1],
        ['A gap in the clouds', 'That tells us there were clouds. Plenty of clouds pass without rain. The wet umbrella tells us more.', 'test', 2]
      ]
    },
    test: {
      question: 'What if the walkers washed the umbrella under a tap?',
      picture: 1,
      replies: [
        ['Less sure of rain', 'Yes. The tap could explain the water. There’s still mud, but we have less reason to think it rained.'],
        ['More sure of rain', 'The tap gives the water a second possible source. The strongest clue for rain just got weaker.'],
        ['It stayed dry', 'Washing the umbrella doesn’t rule out rain. Now we have two possible reasons it got wet.']
      ]
    }
  }
};

function drawPie(pie, count) {
  const point = i => {
    const angle = Math.PI * 2 * i / count;
    return (110 * Math.sin(angle)) + ' ' + (-110 * Math.cos(angle));
  };
  find('.fade', pie).setAttribute('d', 'M0 0L' + point(1) + 'A110 110 0 1 1 0 -110Z');
  const cuts = Array.from({length: count}, (_, i) => 'M0 0L' + point(i)).join('');
  all('.cuts,.cut-shadow', pie).forEach(line => line.setAttribute('d', cuts));
  find('.portion', pie).textContent = '1/' + count;
  pie.setAttribute('aria-label', 'One of ' + count + ' equal slices');
}

const sky = find('.sunlight');
function showSun(i) {
  const view = i ? ['Sunset', 'Light from the low sun crosses more air. Much of the blue scatters away, leaving a warmer mix in the beam.']
    : ['High sun', 'The white beam carries many colors. Notice where the blue arrows split away from it.'];
  choose(find('.period'), i);
  sky.classList.toggle('evening', i === 1);
  find('.sky-art').setAttribute('aria-label', view[0] + ' over a sailboat. ' + view[1]);
  find('.observation h2').textContent = view[0];
  find('.observation p').textContent = view[1];
}
if (sky) {
  find('.observation').setAttribute('aria-live', 'polite');
  find('.period').hidden = false;
  all('.period button').forEach((b, i) => b.addEventListener('click', () => showSun(i)));
}

const pins = find('.pins');
function clue(i) {
  const notes = [
    'Mud suggests wet ground. A stream could make boots muddy too.',
    'Water collects under the umbrella. Someone may have used it in the rain.',
    'Sunlight breaks through now. The story doesn’t tell us when the clouds arrived.'
  ];
  choose(pins, i);
  all('.passage mark').forEach((word, n) => word.classList.toggle('lit', n === i));
  find('.evidence').textContent = notes[i] || 'Pick a number in the picture to examine a clue.';
}
if (pins) {
  pins.hidden = false;
  all('button', pins).forEach((b, i) => b.addEventListener('click', () => clue(i)));
}

const lesson = find('[data-lesson]');
if (lesson) {
  const subject = lesson.dataset.lesson;
  const script = lessons[subject];
  const question = find('.question');
  const group = find('.answers');
  const progress = find('.progress');
  const feedback = find('.response');
  const advance = find('.advance');
  const reset = find('.restart', lesson);
  const finish = find('.finish');
  let current, next, turn, loading;

  function picture(value, selected = false) {
    if (subject === 'science') {
      showSun(value);
    } else if (subject === 'reading') {
      clue(value);
    } else {
      const paper = value === 'paper';
      find('.fold-study').hidden = !paper;
      find('.pair', lesson).hidden = paper;
      if (paper) {
        find('.fold-study').classList.toggle('compared', selected);
      } else {
        all('.pie', lesson).forEach((pie, i) => drawPie(pie, value[i]));
      }
    }
  }
  function respond(i) {
    const [, text, branch, detail] = current.replies[i];
    next = branch;
    choose(group, i);
    find('p', feedback).textContent = text;
    feedback.hidden = false;
    advance.hidden = !branch;
    finish.hidden = Boolean(branch);
    progress.textContent = branch ? 'Question ' + turn : 'Lesson complete';
    reset.hidden = false;
    if (subject !== 'science') picture(detail ?? current.picture, true);
    if (!loading) reveal(find('.coach'));
    react(lesson);
  }
  function ask(key, number, focus = true) {
    current = script[key];
    turn = number;
    question.textContent = current.question;
    progress.textContent = 'Question ' + turn;
    picture(current.picture);
    group.replaceChildren();
    current.replies.forEach(([line], i) => {
      const b = document.createElement('button');
      b.textContent = line;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => respond(i));
      group.appendChild(b);
    });
    advance.hidden = feedback.hidden = finish.hidden = true;
    reset.hidden = key === 'start';
    if (subject === 'math') {
      find('.heading p').textContent = current.picture === 'paper'
        ? 'Both paper strips are the same length. Line up the folds to compare the pieces.'
        : 'Both pizzas are the same size. Compare one bright slice from each.';
    }
    if (focus) {
      question.focus({preventScroll:true});
      const top = lesson.getBoundingClientRect().top;
      if (top < 0) {
        const crop = Math.max(0, question.getBoundingClientRect().top - top - innerHeight * 0.5);
        window.scrollBy({top: top + crop - 12});
      }
    }
  }
  function begin() {
    loading = true;
    const route = location.hash.slice(1);
    const index = subject === 'math' ? ['half', 'quarter', 'unsure'].indexOf(route) : -1;
    ask(subject === 'math' && route === 'thirds' ? 'thirds' : 'start', 1, false);
    if (index >= 0) respond(index);
    loading = false;
  }
  advance.addEventListener('click', () => ask(next, turn + 1));
  reset.addEventListener('click', () => {
    if (location.hash) history.replaceState(null, '', location.pathname);
    ask('start', 1);
  });
  group.hidden = progress.hidden = false;
  window.addEventListener('hashchange', begin);
  begin();
}

const lab = find('.pizza-lab');
if (lab) {
  const counts = [2, 3];
  function draw() {
    all('.pie-box').forEach((box, i) => {
      const n = counts[i];
      drawPie(find('.pie', box), n);
      find('.pieces span', box).textContent = n + ' slices';
      all('button', box).forEach((b,j) => b.setAttribute('aria-disabled', String(n === (j ? 8 : 2))));
    });
    const [a,b] = counts;
    find('.symbol').textContent = a === b ? '=' : a < b ? '>' : '<';
    const big = Math.max(a,b), small = Math.min(a,b);
    const relation = a === b ? 'the same size as' : a < b ? 'larger than' : 'smaller than';
    find('.result').textContent = '1/' + a + ' is ' + relation + ' 1/' + b + '.' +
      (big === 2 * small ? ' Two of the smaller slices fit into the larger one!' : '');
  }
  all('.pieces').forEach((group, i) => {
    group.hidden = false;
    all('button',group).forEach((button, j) => button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      counts[i] += j ? 1 : -1;
      draw();
    }));
  });
  find('.reset').hidden = false;
  find('.reset').addEventListener('click', () => {
    counts[0] = 2;
    counts[1] = 3;
    draw();
  });
  draw();
}

const pads = find('.pads');
if (pads) {
  const lines = [
    ['More flowers, yes. How many more?', 'Look at the yellow rings. Each one circles the two new flowers. Count on from six, one flower at a time. Seven, eight.', 'That reply spots growth. Saem could help put a number to the change.'],
    ['Let’s test doubling.', 'Double two and you get four. That works! Double four and you’d get eight, but the third pad has six. Each pad adds just one pair.', 'The first two pads fit both rules. Saem could use the third to help a learner tell them apart.'],
    ['You found the pair. Try a bigger jump.', 'The first pad has one pair. The fourth has four pairs. How many flowers would ten pairs make?', 'Once the learner sees the rule, Saem could connect counting in twos to multiplication. Ten pairs make twenty flowers.']
  ];
  const group = find('.garden-lesson .answers');
  group.hidden = false;
  pads.classList.add('mystery');
  const last = find('.pad:last-child .blooms');
  last.setAttribute('aria-label','How many flowers?');
  find('.pad:last-child strong').textContent = '?';
  find('.thought h2').textContent = 'What would you say?';
  find('.thought p').textContent = 'Try a reply above. Watch which flowers Saem points out and how the next question changes.';
  find('.reason').textContent = 'Even a guess can show a tutor where to start.';
  all('button', group).forEach((b, i) => b.addEventListener('click', () => {
    choose(group, i);
    pads.className = 'pads focus-' + i;
    last.setAttribute('aria-label', '8 flowers');
    find('.pad:last-child strong').textContent = '8';
    all('.thought > *').forEach((el, j) => el.textContent = lines[i][j]);
    react(pads);
    reveal(find('.reasoning'));
  }));
}

const folds = find('.folds');
if (folds) {
  const steps = [
    ['Do the ends line up?', 'Cut two paper strips of equal length. Place one above the other and ask the learner to check both ends.'],
    ['Where is the middle?', 'Fold each strip in half, then open it. Ask the learner to show you one half of each color. Do the folds line up?'],
    ['How many quarters make a half?', 'Refold just the yellow strip and fold it in half once more. Open it. Two yellow pieces reach the same fold as one blue piece.']
  ];
  const board = find('.paperplay');
  function fold(i) {
    choose(folds, i);
    board.dataset.fold = i;
    find('.family-prompt h3').textContent = steps[i][0];
    find('.family-prompt p').textContent = steps[i][1];
    if (i === 2) find('.junior').src = '../assets/learner.svg#aha';
    else find('.junior').src = '../assets/learner.svg';
    find('.strips').setAttribute('aria-label', [
      'Two strips the same length.', 'Both strips in halves.', 'One blue half lines up with two yellow quarters.'
    ][i]);
  }
  folds.hidden = false;
  all('button', folds).forEach((b, i) => b.addEventListener('click', () => {
    fold(i);
    reveal(find('.family-prompt'));
  }));
  fold(0);
  board.classList.add('ready');
}
