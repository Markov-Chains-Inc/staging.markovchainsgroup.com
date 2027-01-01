(() => {
  const $ = selector => document.querySelector(selector);
  const list = selector => [...document.querySelectorAll(selector)];
  function choose(group, update) {
    group.hidden = false;
    for (const [index, button] of [...group.children].entries()) {
      button.onclick = () => {
        for (const item of group.children) item.setAttribute('aria-pressed', String(item === button));
        update(index);
      };
    }
  }
  function results(index) {
    list('.results p').forEach((p, i) => p.hidden = i !== index);
  }

  if ($('.tactics')) {
    let defense = 0;
    let pass = 0;
    // Endpoints correspond to the defender, forward or midfielder in this formation.
    const stops = [[390,185],[94,210],[373,132],[81,154]];
    function align() {
      const index = defense * 2 + pass;
      const [x,y] = stops[index];
      $('.tactics').dataset.state = defense;
      $('#pass-line').setAttribute('d', 'M452 151L' + x + ' ' + y);
      $('#ball').style.transform = 'translate(' + (x - 452) + 'px,' + (y - 151) + 'px)';
      results(index);
    }
    $('.plans').hidden = false;
    const plans = list('.plans .options');
    choose(plans[0], i => { defense = i; align(); });
    choose(plans[1], i => { pass = i; align(); });
    align();
  }
  if ($('.crossing')) {
    const paths = [
      [[130,118],[250,118],[370,118],[490,118]],
      [[130,118],[190,208],[310,208],[430,208],[490,118]]
    ];
    let route = 0;
    let turn = 0;
    const [back, forward] = list('.turns button');
    function move() {
      const path = paths[route];
      const [x,y] = path[turn];
      $('#cargo').style.transform = 'translate(' + x + 'px,' + y + 'px)';
      back.disabled = turn === 0;
      forward.disabled = turn === path.length - 1;
      $('.turns span').textContent = forward.disabled ? 'Port reached · ' + turn + ' turns' : 'Turn ' + turn + ' of ' + (path.length - 1);
    }
    choose($('.crossing .options'), index => {
      route = index;
      turn = 0;
      $('.crossing').dataset.state = route;
      results(route);
      move();
    });
    back.onclick = () => { turn--; move(); };
    forward.onclick = () => { turn++; move(); };
    results(0);
    $('.turns').hidden = false;
    move();
  }
  if ($('.vote')) {
    // For each statement, list the hypothetical thieves for whom it would be true.
    const rounds = [
      [['B took the key.', 'B'], ['A took the key.', 'A'], ['B didn’t take the key.', 'AC']],
      [['C is innocent.', 'AB'], ['A took it.', 'A'], ['A is innocent.', 'BC']],
      [['B didn’t take it.', 'AC'], ['C took it.', 'C'], ['It wasn’t me.', 'AB']]
    ];
    const explanations = [
      'A and C contradict each other. One of them must be the only liar. That means B tells the truth, so A took the key.',
      'B and C disagree about A. One of those two must be lying, so A is telling the truth. C is innocent. That leaves B.',
      'B and C contradict each other. A must be telling the truth, so B is innocent. That makes B’s accusation true. C took the key.'
    ];
    let index = 0;
    const pilots = 'ABC';
    const statements = list('.witnesses dd');
    choose($('.vote'), choice => {
      const suspect = pilots[choice];
      const lies = rounds[index].flatMap(([,valid], i) => valid.includes(suspect) ? [] : [pilots[i]]);
      let answer;
      if (lies.length === 1 && lies[0] === suspect) {
        answer = 'Right. Only ' + suspect + ' lies. The other two statements fit.';
      } else if (!lies.length) {
        answer = 'That would make all three statements true. One pilot has to lie.';
      } else if (lies.length === 1) {
        answer = 'That makes ' + lies[0] + ' the liar. The thief has to be the one who lies.';
      } else {
        answer = 'If ' + suspect + ' took it, ' + lies.join(' and ') + ' would be lying. Only one pilot lies.';
      }
      $('#verdict').textContent = answer;
    });
    $('#another').hidden = false;
    $('#another').onclick = () => {
      index = (index + 1) % rounds.length;
      $('.witnesses details').open = false;
      $('.witnesses details p').textContent = explanations[index];
      statements.forEach((dd,i) => dd.textContent = '“' + rounds[index][i][0] + '”');
      list('.vote button').forEach(btn => btn.setAttribute('aria-pressed','false'));
      $('#verdict').textContent = 'Round ' + (index + 1) + ' of 3. Compare the new statements.';
    };
  }
  if ($('.experiment')) {
    const notes = [
      'In our website demo, the beam from the left reaches the crystal. The burst marks a hit.',
      'The right pilot fires too low. You can see the empty lane between the beam and the crystal.',
      'Even without color, the direction of the beam and the burst tell you the left pilot scored.'
    ];
    choose($('.experiment .options'), index => {
      $('.experiment').dataset.view = index;
      $('#observation').textContent = notes[index];
      $('.experiment svg').setAttribute('aria-label', notes[index]);
    });
  }
})();
