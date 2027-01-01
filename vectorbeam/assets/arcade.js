(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const machine = $('.machine');
  const field = $('.field');
  const ships = all('.lanes .ship');
  const pilots = all('.score');
  const pads = all('.pad');
  const speeds = all('.speed button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pace = [
    { jump: 3200, think: 1620, step: 300 },
    { jump: 1900, think: 855, step: 200 },
    { jump: 1000, think: 372, step: 120 }
  ];
  const key = 'vectorbeam:duel:2';
  let level = 1;
  let players = 0;
  let wins = [0, 0];
  let score, lanes, target, cooldown, flash, delay, jump, hold, history, phase;
  let paused = reduced.matches;
  let stamp = 0;
  let frame = 0;
  let visible = true;
  let audio;
  let sound = false;
  const held = new Map();
  const nameOf = i => players === 1 && i === 1 ? 'CPU' : 'P' + (i + 1);
  const place = (node, lane) => node.style.setProperty('--lane', lane);
  const say = text => { $('#message').textContent = text; };
  const series = () => 'Match wins · P1 ' + wins[0] + ' – ' + wins[1] + ' ' + nameOf(1);

  // Short synthesized cues only. The audio context is created on request.
  function effect(from, to, duration, type = 'square') {
    if (!sound || !audio || paused) return;
    const time = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + duration);
    gain.gain.setValueAtTime(0.035, time);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(time);
    osc.stop(time + duration);
  }
  $('#sound').addEventListener('click', () => {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      sound = !sound;
      $('#sound').setAttribute('aria-pressed', String(sound));
      $('#sound span').textContent = sound ? 'Sound on' : 'Sound off';
      effect(320, 970, .16);
    } catch {
      $('#sound span').textContent = 'No audio';
      $('#sound').disabled = true;
    }
  });

  function sync() {
    pilots.forEach((pilot, i) => {
      pilot.querySelector('span').textContent = nameOf(i);
      pilot.querySelector('strong').textContent = String(score[i]).padStart(2, '0');
      pilot.querySelectorAll('i').forEach((pip, j) => pip.classList.toggle('lit', j < score[i]));
      place(ships[i], lanes[i]);
      ships[i].classList.toggle('aligned', lanes[i] === target);
      ships[i].classList.toggle('firing', flash[i] > 0);
      ships[i].classList.toggle('reloading', cooldown[i] > 0);
    });
    place($('.target'), target);
    $('.target').classList.toggle('warning', jump < 300 && phase === 'live');
  }
  function controls() {
    const over = phase === 'over';
    const stop = !!players && paused;
    machine.dataset.paused = String(paused);
    machine.dataset.mode = players;
    $('.join').hidden = !!players;
    $('.pads').hidden = !players;
    pads[1].hidden = players !== 2;
    pads.forEach(pad => pad.inert = stop || over);
    $('#rules').hidden = !!players;
    $('#message').hidden = !players;
    $('#pause').disabled = over;
    $('#pause').setAttribute('aria-label', (paused ? 'Resume' : 'Pause') + (players ? ' match' : ' demo'));
    $('.overlay').hidden = !stop && !over;
    if (over || stop) {
      $('.overlay h2').textContent = over ? nameOf(score.indexOf(5)) + ' wins!' : 'Paused';
      $('.overlay p').textContent = nameOf(0) + '  ' + score[0] + '  —  ' + score[1] + '  ' + nameOf(1);
      $('#resume').textContent = over ? 'Rematch' : 'Resume';
      $('#quit').textContent = over ? 'Change mode' : 'End match';
    }
    speeds.forEach((btn, i) => btn.setAttribute('aria-pressed', String(level === i)));
    sync();
  }
  function announce() {
    if (!players || phase !== 'live') return;
    say('Crystal lane ' + (target + 1) + '   ·   P1 ' + (lanes[0] + 1) + '   ·   ' + nameOf(1) + ' ' + (lanes[1] + 1));
  }
  function reactions() {
    const {think, step} = pace[level];
    delay = [0, 1].map(i => {
      if (!players) return (think * (.7 + Math.random() * .82)) + Math.random() * 250;
      if (!history.length && i === 1) return think + Math.min(550, think * .6);
      return think * (.82 + Math.random() * .42) + Math.random() * step;
    });
  }
  function changeLane() {
    const choices = [0,1,2,3,4].filter(slot => slot !== target);
    target = choices[Math.floor(Math.random() * choices.length)];
    jump = pace[level].jump;
    reactions();
    announce();
    sync();
    effect(450, 730, .12, 'triangle');
  }
  function focusGame() {
    field.focus({preventScroll: true});
    const r = machine.getBoundingClientRect();
    if (r.bottom > innerHeight || r.top < 0) {
      // Keep the HUD, touch controls and field together on short screens.
      const y = r.height <= innerHeight ? r.top : Math.min($('.score').getBoundingClientRect().top - 4, $('.console').getBoundingClientRect().bottom - innerHeight);
      window.scrollBy({top: y, behavior: 'instant'});
    }
  }
  function clearKeys() {
    held.clear();
    all('.held').forEach(btn => btn.classList.remove('held'));
  }
  function start(count) {
    clearKeys();
    if (!count || count !== players) wins = [0, 0];
    players = count;
    paused = !players && reduced.matches;
    phase = 'live';
    score = players ? [0,0] : [2,1];
    lanes = players ? [2,2] : [2,3];
    target = players ? (Math.random() < .5 ? 1 : 3) : 2;
    cooldown = [0,0];
    flash = [0,0];
    hold = 0;
    history = [];
    jump = pace[level].jump;
    reactions();
    if (!players) delay = [1250,780];
    $('.burst').replaceChildren();
    controls();
    if (players) {
      announce();
      focusGame();
      effect(180,820,.25);
    }
    animate();
  }
  function setPaused(value, focus = true) {
    if (phase === 'over' || value === paused) return;
    clearKeys();
    paused = value;
    controls();
    if (players && focus) {
      if (paused) $('#resume').focus({preventScroll: true});
      else focusGame();
    }
    animate();
  }
  function burst(i) {
    if (reduced.matches) return;
    const root = $('.burst');
    place(root, target);
    root.classList.toggle('pink', i === 1);
    root.replaceChildren();
    for (let j = 0; j < 24; j++) {
      const spark = document.createElement('i');
      spark.style.setProperty('--angle', (j * 15) + 'deg');
      spark.style.setProperty('--distance', (36 + Math.random() * 74) + 'px');
      root.append(spark);
    }
  }
  function act(i, direction) {
    if (phase !== 'live' || paused) return;
    if (direction) {
      const next = lanes[i] + direction;
      if (next < 0 || next > 4) return;
      lanes[i] = next;
      effect(i ? 320 : 240, 150, .065, 'triangle');
      announce();
    } else {
      if (cooldown[i] > 0) return;
      if (lanes[i] !== target) {
        cooldown[i] = 500;
        flash[i] = 145;
        say(nameOf(i) + ' missed · Crystal ' + (target + 1));
        effect(160, 42, .22);
      } else {
        score[i]++;
        phase = 'hit';
        hold = 820;
        flash[i] = 540;
        burst(i);
        effect(1050, 135, .31, 'sawtooth');
        if (players) {
          history.push({winner:i, lanes:[...lanes], target, rival:nameOf(1)});
          replay(history);
          say(nameOf(i) + ' scores!   ' + score.join(' – '));
        }
      }
    }
    sync();
  }
  function nextPoint() {
    if (score.includes(5)) {
      if (!players) { start(0); return; }
      phase = 'over';
      wins[score.indexOf(5)]++;
      clearKeys();
      controls();
      effect(160, 1050, .62);
      say(series());
      if (machine.contains(document.activeElement)) $('#resume').focus({preventScroll:true});
    } else {
      phase = 'live';
      changeLane();
    }
  }
  function step(dt) {
    let dirty = false;
    for (let i = 0; i < 2; i++) {
      if (cooldown[i] > 0 && (cooldown[i] -= dt) <= 0) { dirty = true; announce(); }
      if (flash[i] > 0 && (flash[i] -= dt) <= 0) dirty = true;
    }
    if (dirty) sync();
    if (phase === 'hit') {
      if ((hold -= dt) <= 0) nextPoint();
      return;
    }
    if ((jump -= dt) <= 0) changeLane();
    else if (jump < 300) $('.target').classList.add('warning');
    for (const input of held.values()) {
      if (input.dir && (input.wait -= dt) <= 0) {
        act(input.id, input.dir);
        input.wait = 110;
      }
    }
    // Both attract pilots use the same movement, cooldown and scoring rules as humans.
    for (let i = players; i < 2 && phase === 'live'; i++) {
      if ((delay[i] -= dt) > 0) continue;
      act(i, Math.sign(target - lanes[i]));
      delay[i] = pace[level].step * (players ? 1 : 1.32);
    }
  }
  function tick(now) {
    frame = 0;
    if (!visible || paused || phase === 'over') return;
    step(Math.min(64, now - stamp));
    stamp = now;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function animate() {
    cancelAnimationFrame(frame);
    stamp = performance.now();
    frame = requestAnimationFrame(tick);
  }
  all('[data-players]').forEach(btn => btn.onclick = () => start(+btn.dataset.players));
  $('#pause').onclick = () => setPaused(!paused);
  $('#resume').onclick = () => phase === 'over' ? start(players) : setPaused(false);
  $('#quit').onclick = () => {
    const old = players;
    start(0);
    $('[data-players="' + old + '"]').focus({preventScroll: true});
  };
  speeds.forEach((btn, i) => btn.onclick = () => {
    if (level === i) return;
    level = i;
    jump = pace[i].jump;
    reactions();
    controls();
    effect(260 + i * 90,560,.13);
  });

  const keys = {w:[0,-1], s:[0,1], d:[0,0], ArrowUp:[1,-1], ArrowDown:[1,1], ArrowLeft:[1,0]};
  function press(key, id, dir) {
    if (paused || !players || phase === 'over' || held.has(key)) return;
    const btn = pads[id].querySelector('[data-move="' + dir + '"]');
    held.set(key,{id, dir, btn, wait:245});
    btn.classList.add('held');
    act(id, dir);
  }
  function release(key) {
    const input = held.get(key);
    if (input) input.btn.classList.remove('held');
    held.delete(key);
  }
  const binding = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  machine.addEventListener('keydown', e => {
    if (!players || phase === 'over' || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape' || (e.key === ' ' && e.target === field)) {
      e.preventDefault();
      if (!e.repeat) setPaused(!paused);
      return;
    }
    const key = binding(e);
    if (!keys[key] || paused) return;
    e.preventDefault();
    if (!e.repeat) press(key, players === 1 ? 0 : keys[key][0], keys[key][1]);
  });
  window.addEventListener('keyup', e => release(binding(e)));
  pads.forEach((pad, i) => pad.querySelectorAll('button').forEach(btn => {
    const dir = Number(btn.dataset.move);
    btn.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      press(e.pointerId, i, dir);
    });
    btn.onlostpointercapture = btn.onpointerup = btn.onpointercancel = e => release(e.pointerId);
    btn.onclick = e => { if (!e.detail) act(i, dir); };
    btn.oncontextmenu = e => e.preventDefault();
  }));
  const suspend = () => { if (players) setPaused(true, false); };
  window.addEventListener('blur', suspend);
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
  machine.addEventListener('focusout', e => {
    if (e.relatedTarget && !machine.contains(e.relatedTarget)) suspend();
  });
  reduced.addEventListener('change', () => { if (reduced.matches) setPaused(true, false); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) suspend();
    else animate();
  }).observe(field);

  // Store just the last point sequence and local match in this tab.
  const sample = [
    {winner:1, lanes:[0,1], target:1, rival:'P2'},
    {winner:0, lanes:[3,1], target:3, rival:'P2'},
    {winner:0, lanes:[2,3], target:2, rival:'P2'}
  ];
  let recorded;
  function replay(points) {
    recorded = points;
    if ($('#latest') && points !== sample) {
      const left = points.filter(point => point.winner === 0).length;
      $('#latest span').textContent = 'P1 ' + left + ' – ' + (points.length - left) + ' ' + points[0].rival;
      $('#latest').hidden = false;
    }
    const root = $('.points');
    if (!root) return;
    $('.review .example').textContent = points === sample ? 'Example' : 'Your match';
    const shots = all('.tape .ship');
    function show(index) {
      const point = points[index];
      const delta = point.lanes[1 - point.winner] - point.target;
      const rival = point.winner ? 'P1' : point.rival;
      const text = delta ? ' was ' + Math.abs(delta) + (Math.abs(delta) === 1 ? ' lane' : ' lanes') + (delta > 0 ? ' too low.' : ' too high.') : ' was lined up too.';
      shots.forEach((shot, i) => {
        place(shot, point.lanes[i]);
        shot.classList.toggle('winner', i === point.winner);
      });
      place($('.still'), point.target);
      [...root.children].forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === index)));
      $('.review p').textContent = (point.winner ? point.rival : 'P1') + ' hit lane ' + (point.target + 1) + ' first. ' + rival + text;
    }
    root.hidden = false;
    root.replaceChildren();
    points.forEach((point, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = point.winner ? 'pink' : 'cyan';
      button.textContent = index + 1;
      button.setAttribute('aria-label','Point ' + (index + 1));
      button.onclick = () => show(index);
      root.append(button);
    });
    show(points.length - 1);
  }
  function save() {
    const game = players ? {players, wins, score, lanes, target, cooldown, flash, delay, jump, hold, history, phase} : null;
    try {
      sessionStorage.setItem(key, JSON.stringify({level,game,recorded: recorded === sample ? null : recorded}));
    } catch { /* Each page also runs independently with browser storage blocked. */ }
  }
  function load() {
    let state;
    try { state = JSON.parse(sessionStorage.getItem(key)); } catch { /* No saved game */ }
    level = state?.level ?? 1;
    replay(state?.recorded || sample);
    if (!state?.game) return start(0);
    ({players, wins = [0, 0], score, lanes, target, cooldown, flash, delay, jump, hold, history, phase} = state.game);
    paused = phase !== 'over';
    controls();
    if (phase === 'live') announce();
    else if (phase === 'over') say(series());
    else say(nameOf(history.at(-1).winner) + ' scores!   ' + score.join(' – '));
  }
  $('.speed').hidden = $('.switches').hidden = false;
  window.addEventListener('pagehide', save);
  window.addEventListener('pageshow', e => { if (e.persisted) load(); });
  load();
})();
