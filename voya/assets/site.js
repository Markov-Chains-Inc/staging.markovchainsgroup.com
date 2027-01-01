'use strict';

const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
function menu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
toggle.hidden = false;
document.documentElement.classList.add('has-js');
toggle.addEventListener('click', () => menu(!nav.classList.contains('open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) menu(false);
});
document.addEventListener('focusin', event => {
  if (!toggle.contains(event.target) && !nav.contains(event.target)) menu(false);
});
window.matchMedia('(min-width: 861px)').addEventListener('change', () => menu(false));

// Peak envelopes measured from the local audio. Playback remains entirely local.
const peaks = {
  harbour: [47,67,72,62,70,73,64,65,69,65,62,68,74,63,58,69,66,62,74,64,60,72,71,57,63,69,68,65,68,61,69,71,60,75,73,58,63,69,69,62,70,78,66,65,76,68,66,65,54,50,64,38,36,37,56,56,39,34,36,35,45,36,30,36,38,33,63,42,31,37,46,32,33,35,56,56,35,31,35,38,35,65,40,31,44,35,34,57,57,61,53,51,60,52,49,33,37,64,100,91,81,72,65,70,65,96,91,87,79,76,68,54,67,78,64,55,81,76,64,72,91,80,69,62,64,62,64,93,73,66,65,66,75,75,61,53,69,81,62,53,54,49,39,29],
  market: [31,66,85,75,72,71,78,71,71,68,84,58,54,56,73,65,65,66,91,65,65,68,80,93,74,59,73,52,51,99,77,55,53,53,79,60,63,66,69,62,58,86,82,57,97,66,60,48,47,50,63,61,62,62,67,61,59,59,100,63,56,51,63,50,49,53,73,62,57,61,69,65,68,69,82,70,53,51,65,64,59,57,65,67,54,62,69,71,68,65,63,70,60,63,64,64,55,55,59,66,59,62,63,78,63,61,63,77,65,72,61,85,64,54,50,78,59,57,57,56,65,68,64,67,68,64,70,70,57,65,58,57,52,51,51,54,60,63,61,55,48,36,24,13],
  bridge: [33,58,56,53,51,68,54,55,69,61,59,58,76,61,57,76,66,59,50,76,61,53,72,67,61,59,79,67,59,75,66,59,52,79,59,51,72,62,56,51,79,60,56,76,64,59,55,76,60,54,71,53,49,53,64,54,54,64,56,54,56,56,49,47,46,47,48,51,51,54,55,55,55,55,56,53,51,49,45,44,63,100,100,96,93,90,88,86,85,82,82,80,79,78,76,72,54,53,52,54,55,58,57,58,59,58,56,55,55,55,54,55,57,57,59,59,62,61,58,57,55,52,49,47,45,42,42,42,44,47,50,51,53,55,55,54,54,53,50,43,36,32,26,18],
  preview: [29,40,46,51,58,62,64,66,69,68,68,65,62,56,55,57,58,67,66,70,71,71,67,64,62,57,61,60,52,67,57,63,64,66,66,65,63,60,60,61,59,58,57,58,58,60,66,48,50,56,50,46,42,38,36,59,61,61,62,54,38,37,34,32,30,34,34,36,36,36,34,33,32,29,60,61,60,60,33,36,38,37,36,33,32,31,31,33,31,35,35,35,34,31,34,25,28,34,36,39,44,52,64,69,67,100,100,96,86,93,85,77,80,80,73,71,72,69,66,65,62,59,61,62,63,66,67,66,63,62,60,60,61,92,98,96,94,88,77,77,74,79,87,60],
};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const speech = window.speechSynthesis;

let speaking;

// The figure has two independent knees, ankles and shoulders. The distance
// travelled controls its stride, even when jumping back to an earlier stop.
function makeWalker(front) {
  const walker = front.querySelector('.walker');
  const wave = front.querySelector('.trail-wave');
  const body = walker.querySelector('.stride');
  const parts = ['.leg', '.knee', '.shoe', '.arm'].map(selector => walker.querySelectorAll(selector));
  const bars = Array.from({length: 31}, () => {
    const line = document.createElementNS(wave.namespaceURI, 'line');
    wave.append(line);
    return line;
  });
  const points = [761, 978, 1188, 1260];
  let position = points[0], target = position, last, frame;
  function rotate(part, angle) {
    part.setAttribute('transform', 'rotate(' + angle.toFixed(1) + ')');
  }
  function draw(x, time, stride) {
    const t = (x - 761) / 500;
    const y = 540 - 43 * Math.sin(1.55 * t);
    walker.style.left = x / 14.4 + '%';
    walker.style.top = y / 5.9 + '%';
    const phase = (x - points[0]) / 34;
    body.setAttribute('transform', 'translate(0 ' + (stride ? -8 * Math.sin(phase) ** 2 : 0) + ')');
    for (let i = 0; i < 2; i++) {
      const k = i ? 1 : -1;
      const swing = k * (stride ? Math.cos(phase) : Math.sign(Math.cos(phase)));
      const bend = stride ? 7 + 34 * Math.max(0, k * Math.sin(phase)) : 4;
      rotate(parts[0][i], 24 * swing - bend / 2);
      rotate(parts[1][i], bend);
      rotate(parts[2][i], -10 * swing - bend / 2);
      rotate(parts[3][i], -24 * swing - 5);
    }
    const narrow = window.innerWidth <= 740;
    wave.setAttribute('transform', 'translate(' + (x - 56) + ' ' + (y - (narrow ? 270 : 245)) + ')');
    const level = peaks.preview[Math.min(143, Math.floor(time * 4.8))] / 100;
    bars.forEach((line, i) => {
      const offset = (i - 30) * (narrow ? 5.6 : 5.15);
      const amp = 2 + (1 + Math.cos(1.47 * i + time * 3)) * (1.5 + (6 + 7 * level) * Math.sin(i / 5)**2);
      const mid = 19 * Math.sin(offset / 48);
      line.setAttribute('x1', offset);
      line.setAttribute('x2', offset);
      line.setAttribute('y1', mid - amp);
      line.setAttribute('y2', mid + amp);
    });
  }
  function advance(now) {
    const distance = target - position;
    const delta = Math.min(40, now - last) * .48;
    last = now;
    position += Math.sign(distance) * Math.min(Math.abs(distance), delta);
    if (Math.abs(target - position) < .1 || reduceMotion.matches) {
      position = target;
      draw(target, 0, false);
      frame = null;
      return;
    }
    draw(position, now / 1000, true);
    frame = requestAnimationFrame(advance);
  }
  draw(position, 0, false);
  return (time, index, playing) => {
    const within = (time - index * 10) / 10;
    // Step into the view, pause to listen, then approach the next landmark.
    const travel = Math.min(1, within * 6) * .53 + Math.max(0, within * 6 - 5) * .47;
    target = points[index] + (points[index + 1] - points[index]) * travel;
    if (reduceMotion.matches) {
      position = points[index];
      draw(position, 0, false);
    } else if (Math.abs(position - target) > 20 && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(advance);
    } else if (!frame) {
      position = target;
      draw(target, time, playing && (within < 1/6 || within > 5/6));
    }
  };
}

function enablePlayer(player) {
  const find = selector => player.querySelector(selector);
  const track = player.dataset.track;
  const audio = find('audio');
  const play = find('.listen');
  const voice = find('.narrate');
  const error = find('.error');
  const label = play.querySelector('span');
  const initial = label.textContent;
  const seek = find('input');
  const length = Number(seek.max);
  const lines = Array.from(player.querySelectorAll('.script li'));
  const stops = [...new Set(lines.map(line => +line.dataset.stop))].map(index =>
    +lines.find(line => +line.dataset.stop === index).dataset.at);
  const spots = [...player.querySelectorAll('[data-place]')];
  const frames = player.querySelectorAll('.frame');
  const nextPage = find('[data-continue]');
  const href = nextPage?.getAttribute('href');
  const walker = find('.walker') && makeWalker(player);
  const rail = find('.itinerary');
  const bars = peaks[track].filter((_, i) => i % 3 === 0).map(peak => {
    const bar = document.createElement('b');
    bar.style.height = (8 + .94 * (peak / 100) ** 2 * 90) + '%';
    find('.wave').append(bar);
    return bar;
  });
  let line = -1, stop = -1, voiceChoice, utterance, animation, lastTime = -1;
  const query = new URLSearchParams(location.search);
  let spoken = query.get('voice') !== 'off', started = false;

  const zoom = find('.zoom');
  function setZoom(closer) {
    const labels = ['See the tide line', 'See the stitches', 'Look down at the boats'];
    find('.scene').classList.toggle('closer', closer);
    zoom.querySelector('span').textContent = closer ? 'Wide view' : labels[stop];
  }
  if (zoom) {
    zoom.hidden = false;
    zoom.addEventListener('click', () => setZoom(!find('.scene').classList.contains('closer')));
  }

  function silence() {
    if (speaking !== audio) return;
    speaking = null;
    utterance = null;
    speech.cancel();
    audio.volume = 1;
  }
  function loadVoices() {
    const choices = window.SpeechSynthesisUtterance
      ? speech?.getVoices?.().filter(v => v.localService && /^en([-_]|$)/i.test(v.lang)) || []
      : [];
    voiceChoice = choices.find(v => v.default) || choices.find(v => /Samantha|Daniel|Karen/.test(v.name)) || choices[0];
    voice.hidden = !voiceChoice;
    find('.effects').hidden = !!voiceChoice;
    voice.setAttribute('aria-pressed', String(spoken));
    voice.querySelector('span').textContent = spoken ? 'Voice on' : 'Voice off';
    voice.title = spoken ? 'Mute device narration' : 'Enable device narration';
  }
  function speak() {
    silence();
    if (!spoken || !voiceChoice || audio.paused || audio.seeking || audio.ended) return;
    const phrase = new SpeechSynthesisUtterance(lines[line].querySelector('span').textContent);
    phrase.voice = voiceChoice;
    phrase.lang = voiceChoice.lang;
    phrase.rate = 1.04;
    audio.volume = .32;
    speaking = audio;
    utterance = phrase;
    phrase.onend = phrase.onerror = e => {
      if (phrase !== utterance) return;
      audio.volume = 1;
      speaking = utterance = null;
      if (e.type === 'error' && !['canceled','interrupted'].includes(e.error)) {
        spoken = false;
        loadVoices();
        error.textContent = 'Device voice unavailable. Follow the guide in the transcript.';
      }
    };
    speech.speak(phrase);
  }
  loadVoices();
  speech?.addEventListener?.('voiceschanged', loadVoices);
  voice.addEventListener('click', () => {
    spoken = !spoken;
    error.textContent = '';
    loadVoices();
    render();
    speak();
  });
  function button() {
    const on = !audio.paused;
    const text = on ? 'Pause' : audio.ended ? 'Replay' : started || audio.currentTime > 0 ? 'Resume' : initial;
    player.classList.toggle('playing', on);
    transcriptButtons();
    label.textContent = text;
    play.setAttribute('aria-label', text + ' · ' + audio.getAttribute('aria-label'));
  }
  function transcriptButtons() {
    lines.forEach((row, i) => {
      const control = row.querySelector('button');
      if (!control) return;
      const action = i === line && !audio.paused ? 'Pause' : 'Play from ' + control.textContent;
      control.setAttribute('aria-label', action);
      control.classList.toggle('pause-here', action === 'Pause');
    });
  }
  function render() {
    const t = Math.min(length, audio.currentTime);
    seek.value = t;
    seek.setAttribute('aria-valuetext', Math.floor(t) + ' of ' + length + ' seconds');
    const remaining = Math.ceil(length - t);
    find('.clock').textContent = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2,'0');
    bars.forEach((bar, i) => bar.classList.toggle('ahead', t > 0 && i / bars.length > t / length));
    let idx = 0;
    lines.forEach((item, i) => { if (+item.dataset.at <= t) idx = i; });
    if (line !== idx) {
      line = idx;
      transcriptButtons();
      lines.forEach((item, i) => {
        item.classList.toggle('current', i === idx);
        if (i === idx) item.setAttribute('aria-current','true');
        else item.removeAttribute('aria-current');
      });
      find('.caption p').textContent = lines[idx].querySelector('span').textContent;
      find('.caption em').textContent = lines[idx].querySelector('em').textContent;
      if (!audio.seeking) speak();
    }
    const index = +lines[line].dataset.stop;
    if (stop !== index) {
      stop = index;
      player.dataset.current = stop;
      if (zoom) setZoom(false);
      if (spots.length) {
        spots.forEach((spot, i) => spot.setAttribute('aria-pressed', String(i === stop)));
        frames.forEach((frame, i) => {
          frame.classList.toggle('visible', i === stop);
          frame.setAttribute('aria-hidden',String(i !== stop));
        });
        find('.stop-name').textContent = spots[stop].querySelector('span').textContent;
        find('.counter').textContent = 'Stop ' + (stop + 1) + ' of 3';
        find('[data-jump="-1"]').disabled = stop === 0;
        find('[data-jump="1"]').disabled = stop === 2;
      }
    }
    if (rail) rail.style.setProperty('--progress', Math.min(1, t / stops[2]) * 66.666 + '%');
    if (nextPage) {
      // Each preview is the first ten seconds of the corresponding longer stop.
      const point = track === 'preview' ? stop * 40 + t - stops[stop] : t;
      const at = track !== 'preview' && audio.ended ? 0 : point;
      const dest = href + '?t=' + Math.floor(at * 100) / 100 + (spoken ? '' : '&voice=off');
      nextPage.setAttribute('href', dest);
      find('.cover')?.setAttribute('href', dest);
    }
    if (walker && (!animation || audio.paused || audio.seeking || reduceMotion.matches)) walker(t, stop, !audio.paused);
  }
  function animate() {
    if (audio.paused || !walker || reduceMotion.matches) {
      animation = null;
      return;
    }
    if (Math.abs(audio.currentTime - lastTime) >= 1/40) {
      lastTime = audio.currentTime;
      walker(lastTime, Math.min(2, Math.floor(lastTime / 10)), true);
    }
    animation = requestAnimationFrame(animate);
  }
  function start() {
    error.textContent = '';
    audio.play().catch(e => {
      if (e.name !== 'AbortError') {
        error.textContent = 'Audio unavailable. You can still read each stop.';
        button();
      }
    });
  }
  function move(to, autoplay) {
    silence();
    audio.currentTime = Math.min(Math.max(0, to), length - .01);
    render();
    if (autoplay && audio.paused) start();
    button();
  }
  play.addEventListener('click', () => {
    if (!audio.paused) {
      audio.pause();
      render();
    }
    else {
      if (audio.ended || audio.currentTime >= length) move(0, false);
      start();
    }
  });
  if (nextPage) {
    // A click can land between media timeupdate events.
    for (const link of [nextPage, find('.cover')]) {
      link?.addEventListener('click', render);
      link?.addEventListener('pointerdown', render);
    }
  }
  audio.addEventListener('play', () => {
    started = true;
    button();
  });
  audio.addEventListener('playing', () => {
    render();
    if (speaking !== audio && !audio.seeking) speak();
    if (!animation) animate();
  });
  audio.addEventListener('pause', () => {
    silence();
    cancelAnimationFrame(animation);
    animation = null;
    render();
    button();
  });
  audio.addEventListener('timeupdate', render);
  audio.addEventListener('ended', () => { silence(); render(); button(); });
  audio.addEventListener('seeked', () => {
    render();
    if (speaking !== audio) speak();
  });
  seek.addEventListener('input', () => move(+seek.value, false));
  spots.forEach((spot, i) => {
    spot.hidden = false;
    spot.addEventListener('click', () => move(stops[i],true));
  });
  player.querySelectorAll('[data-jump]').forEach(button => {
    button.addEventListener('click', () => move(stops[stop + +button.dataset.jump], true));
  });
  if (find('.arrows')) find('.arrows').hidden = false;
  if (rail) rail.hidden = false;
  if (find('.replay')) {
    find('.replay').hidden = false;
    find('.replay').addEventListener('click', () => move(stops[stop], true));
    lines.forEach(item => {
      const time = item.querySelector('time');
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label','Play from ' + time.textContent);
      button.append(find('.i-play').cloneNode(true), find('.i-pause').cloneNode(true), time.textContent);
      time.replaceChildren(button);
      button.addEventListener('click', () => {
        if (!audio.paused && item === lines[line]) audio.pause();
        else move(+item.dataset.at, true);
      });
    });
    const initialTime = Number(query.get('t'));
    if (initialTime > 0 && initialTime < length) move(initialTime, false);
  }
  if (walker) {
    matchMedia('(max-width:740px)').addEventListener('change', render);
    reduceMotion.addEventListener('change', () => {
      render();
      if (!animation) animate();
    });
  }
  audio.controls = false;
  label.dataset.label = initial;
  find('.deck').hidden = false;
  render();
  button();

}

const tracks = document.querySelectorAll('audio');
tracks.forEach(track => track.addEventListener('play', () => {
  if (!track.paused) tracks.forEach(other => { if (other !== track) other.pause(); });
}));
document.querySelectorAll('.player').forEach(enablePlayer);
window.addEventListener('pagehide', () => tracks.forEach(track => track.pause()));

const calculator = document.querySelector('.calculator');
if (calculator) {
  const estimate = document.querySelector('.estimate');
  const total = document.querySelector('.total');
  const controls = [...calculator.querySelectorAll('input')];
  function calculate() {
    const [km, speed, stopped] = controls.map(input => {
      const label = input.value + ' ' + input.dataset.unit;
      document.getElementById('v-' + input.id).textContent = label;
      input.setAttribute('aria-valuetext', label);
      return Number(input.value);
    });
    const walking = Math.round(km / speed * 60);
    for (const result of [estimate, total]) {
      result.querySelector('strong').textContent = (result === estimate ? 'Example · ' : '') + (walking + stopped) + ' min';
      result.querySelector('span').textContent = walking + ' min walking + ' + stopped + ' min listening';
    }
    total.querySelector('i').style.width = walking * 100 / (walking + stopped) + '%';
  }
  calculator.addEventListener('input', calculate);
  calculator.querySelector('.reset').addEventListener('click', () => {
    controls.forEach(input => { input.value = input.defaultValue; });
    calculate();
  });
  calculate();
  total.setAttribute('aria-live','polite');
  calculator.hidden = estimate.hidden = total.hidden = false;
  document.querySelector('.no-calc').hidden = true;
}
