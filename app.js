// Pages, lessons and saved progress. Drawings come from signs.js.
{
  const page = document.getElementById('page');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- saved on this phone ----------
  // log: one entry per finished lesson { day, lesson, right, total }
  const KEY = 'waddle-i-say';
  // test mode keeps its own list (testLog), so trying things out never changes real progress
  const fresh = () => ({ hand: 'left', slow: false, log: [], test: false, testLog: [], account: null, asked: false, others: {}, streak: null });
  let saved = fresh(), canSave = true;
  // Skips anything damaged, so one bad entry can't blank the page or cost the rest of the progress.
  const readable = list => Array.isArray(list) ? list.filter(e => typeof e?.day === 'string' && typeof e.lesson === 'string') : [];
  try {
    const found = JSON.parse(localStorage.getItem(KEY));
    if (found) saved = { ...saved, ...found, hand: found.hand === 'right' ? 'right' : 'left', log: readable(found.log), testLog: readable(found.testLog) };
  } catch { /* nothing readable, so start fresh */ }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); canSave = true; } catch { canSave = false; }
  }
  // Every entry gets an id, so the same one is never saved to the account twice.
  const newId = () => { const b = [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join(''); return `${b.slice(0, 8)}-${b.slice(8, 12)}-4${b.slice(13, 16)}-a${b.slice(17, 20)}-${b.slice(20)}`; };
  saved.log.forEach(e => { e.id ||= newId(); });
  save();
  signingHand = saved.hand;
  const entries = () => saved.test ? saved.testLog : saved.log;

  const dayName = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // Every sign taught by a finished lesson. A lesson is done once all its signs are learned.
  const learned = () => new Set(entries().flatMap(e => LESSONS.find(l => l.id === e.lesson)?.signs || (OLD_LETTER_LESSONS.includes(e.lesson) ? [...e.lesson] : [])));
  const isDone = lesson => { const known = learned(); return lesson.signs.every(id => known.has(id)); };
  const nextLesson = topic => LESSONS.find(l => !isDone(l) && (!topic || l.topic === topic));
  const isGame = id => GAMES.some(g => g.id === id);
  const spoken = lesson => lesson.kind === 'letter' ? `letters ${lesson.signs.slice(0, -1).join(', ')} and ${lesson.signs.at(-1)}` : lesson.name.toLowerCase();

  function facts() {
    const lessons = entries().filter(e => !isGame(e.lesson)), done = LESSONS.filter(isDone), known = [...learned()];
    return {
      lessons: lessons.length, perfect: lessons.filter(e => e.right === e.total).length,
      words: done.some(l => l.id === 'WORDS1') ? 1 : 0, days: new Set(entries().map(e => e.day)).size,
      letters: known.filter(id => SIGNS[id].kind === 'letter').length, signs: known.length,
      topic: id => done.filter(l => l.topic === id).length,
      spelled: entries().filter(e => e.lesson === SPELL.id && e.right === e.total).length,
    };
  }
  const earned = () => { const f = facts(); return ACHIEVEMENTS.filter(a => a.have(f) >= a.goal); };

  // ---------- account ----------
  // Lessons are saved on the phone first, then sent to the account when there is a connection.
  // Entries marked "sent" are in the account. If one is gone from the account, it was erased on another device.
  let syncing = null;
  const waiting = () => saved.log.filter(e => !e.sent);
  function sync() {
    let late = false; // a lesson was finished while this was sending
    syncing ||= (async () => {
      const who = await ACCOUNT.session();
      if (!who) { if (saved.account) { saved.account.expired = true; save(); } return false; }
      const before = saved.account?.id;
      if (before && before !== who.id) { // someone else used this phone, so keep the two apart
        saved.others = { ...saved.others, [before]: waiting() };
        saved.log = saved.others[who.id] || [];
        delete saved.others[who.id];
        saved.streak = null;
      }
      saved.account = { id: who.id, email: who.email };
      save();
      const sending = waiting().filter(e => /^\d{4}-\d\d-\d\d$/.test(e.day));
      if (sending.length) await ACCOUNT.add(who, sending);
      const list = (await ACCOUNT.load(who)).map(e => ({ ...e, sent: true })), known = new Set(list.map(e => e.id));
      saved.log = [...list, ...waiting().filter(e => !known.has(e.id))];
      save();
      late = waiting().some(e => !sending.includes(e) && /^\d{4}-\d\d-\d\d$/.test(e.day));
      return true;
    })().finally(() => { syncing = null; if (late) quietSync(); });
    return syncing;
  }
  // Saves in the background. Without a connection the lessons wait for the next try.
  const quietSync = () => { if (saved.account && !saved.account.expired) return sync().catch(() => false); };

  // ---------- pictures ----------
  // Each letter is one pixel. Wings and props are separate so the penguin can do different things.
  const PIXELS = { N: '#0d1b45', H: '#34509c', W: '#ffffff', P: '#ffb3ab', O: '#ff8a3c', R: '#ff5a4a', B: '#1f6bff', G: '#e08a00', S: '#ffffff', Y: '#ffc933', L: '#a9c8ff', E: '#2f9e5b' };
  const BODY = [
    '......NNNNNNNN......',
    '....NNHHNNNNNNNN....',
    '...NNHNNNNNNNNNNN...',
    '...NNNNNNNNNNNNNN...',
    '...NNWWWNNNNWWWNN...',
    '...NWWWWWNNWWWWWN...',
    '...NWWNWWWWWWNWWN...',
    '...NWWNWWOOWWNWWN...',
    '...NWPPWOOOOWPPWN...',
    '...NNWWWWOOWWWWNN...',
    '...NNNWWWWWWWWNNN...',
    '...NNWWWWWWWWWWNN...',
    '...NWWWWWWWWWWWWN...',
    '...NWWWWWWWWWWWWN...',
    '...NWWWWWWWWWWWWN...',
    '...NWWWWWWWWWWWWN...',
    '...NWWWWWWWWWWWWN...',
    '...NNWWWWWWWWWWNN...',
    '....NNNWWWWWWNNN....',
    '...OOOONNNNNNOOOO...',
    '...OOOO......OOOO...',
  ];
  // Places a small pixel drawing with its top left corner at x, y.
  const pixels = (rows, x, y) => rows.map((row, dy) => [...row].map((p, dx) =>
    PIXELS[p] ? `<rect x="${x + dx}" y="${y + dy}" width="1" height="1" fill="${PIXELS[p]}"/>` : '').join('')).join('');
  const WAVE = `<g class="up">${pixels(['.NN', '.NN', 'NNN', 'NN.', 'N..', 'N..'], 17, 6)}</g><g class="out">${pixels(['.NN', 'NNN', 'NNN', 'N..'], 17, 9)}</g>`;
  const WING_DOWN = pixels(['..N', '.NN', 'NNN', 'NN.', 'NN.'], 0, 10);
  const POSES = {
    wave: { box: '0 0 20 21', label: 'Penguin waving', extra: WING_DOWN + WAVE },
    // Holding up a board of letters.
    letters: { box: '-3 -10 26 33', label: 'Penguin holding up a board that says A B C', extra:
      pixels(['NN', 'NN', 'NN', 'NN', 'NN', 'NN', '.NN', '..N'], 0, 2) + pixels(['.NN', '.NN', '.NN', '.NN', '.NN', '.NN', 'NN.', 'N..'], 17, 2) + pixels([
        'NNNNNNNNNNNNNNNNNNNNN',
        'NWWWWWWWWWWWWWWWWWWWN',
        'NWWWRRRWWBBBWWWGGGWWN',
        'NWWWRWRWWBWBWWWGWWWWN',
        'NWWWRRRWWBBWWWWGWWWWN',
        'NWWWRWRWWBWBWWWGWWWWN',
        'NWWWRWRWWBBBWWWGGGWWN',
        'NWWWWWWWWWWWWWWWWWWWN',
        'NNNNNNNNNNNNNNNNNNNNN'], 0, -8) },
    // Waving hello with a drink in the other wing.
    signs: { box: '-6 -3 32 26', label: 'Penguin waving hello and holding a drink', extra:
      pixels(['..N', 'NNN', 'NN.'], 0, 10) + pixels(['.WWWW', '.RRRR', 'RRRRR', 'R.RRR', 'RRRRR', '.RRRR'], -5, 7) + pixels(['.S..', '..S.', '.S..'], -4, 3) + WAVE + pixels(['S...', '.S..', '....', '..SS', '....', '.S..', 'S...'], 21, 3) },
  };
  // Juggling a bit of everything.
  POSES.free = { box: '-20 -8 60 31', label: 'Penguin juggling letters, a drink, a heart and a star', extra:
    pixels(['NN.', 'NN.', 'NNN', '.NN', '..N', '..N'], 0, 6) + pixels(['.NN', '.NN', 'NNN', 'NN.', 'N..', 'N..'], 17, 6)
    + pixels(['NNNNNNN', 'NWRRRWN', 'NWRWRWN', 'NWRRRWN', 'NWRWRWN', 'NWRWRWN', 'NNNNNNN'], -10, 1)
    + pixels(['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'], -5, -7)
    + pixels(['...Y...', '..YYY..', 'YYYYYYY', '.YYYYY.', '.YY.YY.', '.Y...Y.'], 7, -8)
    + pixels(['WWWW.', 'RRRR.', 'RRRRR', 'RRR.R', 'RRRRR', 'RRRR.'], 18, -6)
    + pixels(['NNNNNNN', 'NWBBBWN', 'NWBWBWN', 'NWBBWWN', 'NWBWBWN', 'NWBBBWN', 'NNNNNNN'], 23, 1) };
  const MITT_L = pixels(['..N', '.NN', 'NNN', 'NN.'], 0, 10), MITT_R = pixels(['N..', 'NN.', 'NNN', '.NN'], 17, 10);
  const POINT = pixels(['NN.', 'NN.', 'NNN', '.NN', '..N', '..N'], 0, 6), WING_R = pixels(['N..', 'NN.', 'NNN', '.NN', '.NN'], 17, 10);
  const MARK = ['.RRR.', 'RR.RR', '...RR', '..RR.', '..R..', '.....', '..R..'];
  POSES.questions = { box: '-5 -10 30 33', label: 'Penguin thinking of questions', extra: POINT + WING_R
    + pixels(MARK, -3, -4) + pixels(MARK.map(r => r.replaceAll('R', 'B')), 7, -9) + pixels(MARK.map(r => r.replaceAll('R', 'N')), 18, -4) };
  // A small chick beside the grown penguin.
  POSES.family = { box: '-3 -5 33 29', label: 'Penguin with a chick', extra: WING_DOWN + pixels(['N..', 'NN.', 'NNN', '..N'], 17, 11)
    + pixels(['..GGGG..', '.GGGGGG.', 'GWWGGWWG', 'GWNWWNWG', 'GWWOOWWG', 'GPWWWWPG', 'GGWWWWGG', 'GWWWWWWG', 'GWWWWWWG', '.GWWWWG.', '.OO..OO.'], 19, 10)
    + pixels(['.R.R.', 'RRRRR', '.RRR.', '..R..'], 20, 3) };
  const MOOD = (color, mouth) => ['.YYYYY.', 'YYYYYYY', 'YNYYYNY', 'YYYYYYY', ...mouth, '.YYYYY.'].map(r => r.replaceAll('Y', color));
  POSES.feelings = { box: '-9 -5 38 29', label: 'Penguin holding a happy face and a sad face', extra: MITT_L + MITT_R
    + pixels(MOOD('Y', ['YNYYYNY', 'YYNNNYY']), -8, 4) + pixels(MOOD('L', ['YYNNNYY', 'YNYYYNY']), 21, 4) };
  // A graduation cap and an open book.
  POSES.school = { box: '-4 -7 28 30', label: 'Penguin in a graduation cap reading a book', extra: MITT_L + MITT_R
    + pixels(['.........BB.........', '......BBBBBBBB......', '..BBBBBBBBBBBBBBBB..', '......BBBBBBBB....Y.', '....BBBBBBBBBBBB..Y.', '....BBBBBBBBBBBB.YYY'], 0, -4)
    + pixels(['RRRRRRRRRRRRRR', 'RWWWWWRRWWWWWR', 'RWNNNWRRWNNNWR', 'RWWWWWRRWWWWWR', 'RWNNNWRRWNNNWR', 'RRRRRRRRRRRRRR'], 3, 12) };
  POSES.food = { box: '-10 -5 38 29', label: 'Penguin holding pizza and an apple', extra: MITT_L + MITT_R
    + pixels(['GGGGGGGG', 'YYYYYYYY', 'YRRYYRRY', '.RRYYRR.', '.YYYYYY.', '..YRRY..', '..YRRY..', '...YY...', '...YY...'], -9, 2)
    + pixels(['...N..', '..NEE.', '.RRRR.', 'RRRRRR', 'RSRRRR', 'RSRRRR', 'RRRRRR', '.RRRR.'], 21, 4) };
  // Headphones on, with music notes.
  POSES['hanging-out'] = { box: '-6 -7 33 30', label: 'Penguin listening to music on headphones', extra: WING_DOWN + WAVE
    + pixels(['....RRRRRRRRRRRR....', '...RR..........RR...', '..RR............RR..', '..R..............R..', '.RRR............RRR.', '.RRR............RRR.', '.RRR............RRR.', '.RRR............RRR.'], 0, -2)
    + pixels(['.NNNN', '.N..N', '.N..N', 'NN.NN', 'NN.NN'], -5, -5) + pixels(['.BB', '.B.', '.B.', 'BB.', 'BB.'], 22, -5) };
  // Friends in a streak wear scarves, a different colour for each.
  ['R', 'Y', 'E'].forEach((color, i) => { POSES[`friend${i + 1}`] = { box: '0 0 20 21', label: 'Penguin in a scarf', extra: WING_DOWN + WING_R + pixels(['RRRRRRRRRRRRRR', '.RRRRRRRRRRRR.', '.........RRR..', '.........RRR..', '.........RRR..'].map(row => row.replaceAll('R', color)), 3, 10) }; });
  // Letter blocks in a row.
  const BLOCK = (rows, color) => ['NNNNNNN', ...rows.map(r => `NW${r}WN`.replaceAll('X', color)), 'NNNNNNN'];
  POSES.spell = { box: '-20 -2 60 25', label: 'Penguin with letter blocks', extra: MITT_L + MITT_R
    + pixels(BLOCK(['XXX', 'X..', 'X..', 'X..', 'XXX'].map(r => r.replaceAll('.', 'W')), 'R'), -17, 14)
    + pixels(BLOCK(['XXX', 'X.X', 'XXX', 'X.X', 'X.X'].map(r => r.replaceAll('.', 'W')), 'B'), -8, 7)
    + pixels(BLOCK(['XXX', '.X.', '.X.', '.X.', '.X.'].map(r => r.replaceAll('.', 'W')), 'G'), 22, 14) };
  const penguin = (pose = 'wave') => {
    const { box, label, extra } = POSES[pose];
    const shadow = pose === 'wave' || pose.startsWith('friend') ? '' : '<ellipse cx="10" cy="21" rx="12" ry="1.300" fill="#0d1b45" opacity=".18" shape-rendering="auto"/>';
    return `<svg viewBox="${box}" class="bird" role="img" aria-label="${label}" shape-rendering="crispEdges">${shadow}${pixels(BODY, 0, 0)}${extra}</svg>`;
  };
  const medal = on => `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M16 34l-6 22 11-5 7 9 4-22zM44 34l6 22-11-5-7 9-4-22z" fill="${on ? '#ff5a4a' : '#dbe8ff'}"/>
    <circle cx="30" cy="24" r="22" fill="${on ? '#ffc933' : '#dbe8ff'}"/><path d="M30 11l4 8.500 9.300 1.200-6.900 6.400 1.800 9.200L30 31.800l-8.200 4.500 1.800-9.200-6.900-6.400 9.300-1.200z" fill="${on ? '#0d1b45' : '#fff'}"/></svg>`;
  const tick = '<svg class="tick" viewBox="0 0 34 34" role="img" aria-label="Done"><path d="M10 17.500l5 5 9-11"/></svg>';
  const bar = (part, whole) => `<div class="bar"><i style="width:${Math.min(100, part / whole * 100)}%"></i></div>`;

  // The signing picture. Letters show the hand large, words show the whole person large.
  // The hand always starts from the front. A button turns it to how the learner sees their own.
  let stage = null, clock = 0, last = 0;
  const stageHTML = kind => `<div class="stage ${kind} ${saved.hand}" id="stage"><div class="big"></div><div class="small"></div><span class="tag"></span>${kind === 'letter' ? '<span class="dots" aria-hidden="true"></span>' : ''}<button class="turn" id="turn"></button></div>`;
  function startStage(id) {
    const box = document.getElementById('stage');
    stage = { id, big: box.querySelector('.big'), small: box.querySelector('.small'), own: false };
    clock = SIGNS[id].still;
    const turn = document.getElementById('turn'), show = () => {
      box.querySelector('.tag').textContent = `${SIGNS[id].frames[0].other ? 'Both hands' : handLabel()}, ${stage.own ? 'your POV' : 'front view'}`;
      turn.textContent = stage.own ? 'Front view' : 'Your POV';
    };
    turn.onclick = () => { stage.own = !stage.own; show(); paint(); };
    show();
    paint();
  }
  function paint() {
    const hand = closeupSVG(stage.id, clock, LOOK, stage.own), person = personSVG(stage.id, clock), sign = SIGNS[stage.id], letter = sign.kind !== 'sign';
    stage.big.innerHTML = letter ? hand : person;
    stage.small.innerHTML = letter ? person : hand;
    if (sign.letters) { // one dot per letter, so the learner can tell where the word starts
      const now = Math.floor(clock % sign.length / LETTER_TIME);
      document.querySelector('.dots').innerHTML = Array.from({ length: sign.letters }, (_, i) => `<i class="${i === now ? 'on' : ''}"></i>`).join('');
    }
  }
  function tickClock(now) {
    const passed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (stage && stage.moving !== false && SIGNS[stage.id].frames.length > 1 && !document.hidden) {
      clock += passed * (saved.slow ? 0.4 : 1);
      paint();
    }
    requestAnimationFrame(tickClock);
  }
  requestAnimationFrame(tickClock);

  // ---------- pages ----------
  function home() {
    const next = nextLesson();
    page.innerHTML = `<div class="home"><div class="group">${penguin()}<h1>Waddle I Say?</h1><p>${!entries().length ? 'Start a Streak!' : next ? `Next up: ${spoken(next)}` : 'You finished every lesson. Pick one to practice.'}</p>
      <div class="stack"><a class="btn main" id="start" href="#study">Start a Lesson</a><a class="btn" href="#activity">Check My Progress</a></div></div></div>`;
  }

  const card = t => `<a class="topic ${t.page}" href="#${t.page}">${penguin(t.page)}<span class="btn">${t.name}</span></a>`;
  const gameCard = g => `<button class="topic wide ${g.page}" id="${g.page}">${penguin(g.page)}<span class="btn">${g.name}</span></button>`;
  function study() {
    page.innerHTML = `<div class="view middle"><h1>What should we study today?</h1><div class="topics">${[...TOPICS.map(card), gameCard(SPELL), gameCard(FREE)].join('')}</div></div>`;
    document.getElementById(FREE.page).onclick = startFree;
    document.getElementById(SPELL.page).onclick = startSpell;
  }

  // The lessons in one topic.
  function topic({ page: id, name, about }) {
    const lessons = LESSONS.filter(l => l.topic === id), next = nextLesson(id);
    const note = l => isDone(l) ? 'Done. Tap to practice again.'
      : l.kind === 'sign' ? l.signs.map(s => SIGNS[s].name).join(', ')
      : l !== next ? `${l.signs.length} letters` : lessons.some(isDone) ? 'Up next' : 'Start here';
    page.innerHTML = `<div class="view"><a class="back" href="#study"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>All topics</a><h1>${name}</h1><p>${about}</p><ul class="lessons">${lessons.map(l =>
      `<li><button class="lesson ${l === next ? 'next' : ''}" data-lesson="${l.id}"><span class="grow"><b>${l.name}</b><small>${note(l)}</small></span>${isDone(l) ? tick : ''}</button></li>`).join('')}</ul></div>`;
    page.querySelectorAll('[data-lesson]').forEach(b => { b.onclick = () => startLesson(LESSONS.find(l => l.id === b.dataset.lesson)); });
  }

  const award = (a, f) => {
    const have = Math.min(a.have(f), a.goal), on = have >= a.goal;
    return `<div class="award">${medal(on)}<div style="flex:1"><b>${a.name}</b>${a.how}${on ? '<br><strong>Earned</strong>' : a.goal > 1 ? `, ${have} so far${bar(have, a.goal)}` : ''}</div></div>`;
  };

  // Completed and In Progress fold open and shut, and stay that way until the app is closed.
  const folded = {};
  const group = (name, list, f, empty) => `<details class="group" data-group="${name}" ${folded[name] ? '' : 'open'}><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>${name}<span>${list.length}</span></summary>
    <div class="awards">${list.length ? list.map(a => award(a, f)).join('') : `<p>${empty}</p>`}</div></details>`;

  // What was finished on one day. A lesson done more than once gets one line with its best score.
  let openDay = null; // the day tapped in Activity
  const lessonName = id => LESSONS.find(l => l.id === id)?.name || GAMES.find(g => g.id === id)?.name || (OLD_LETTER_LESSONS.includes(id) ? [...id].join(' ') : 'Lesson');
  function dayList(day) {
    if (!day) return '<p>Tap a day to see what you finished.</p>';
    const [y, m, d] = day.split('-').map(Number), title = new Date(y, m - 1, d).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });
    const done = new Map();
    entries().filter(e => e.day === day).forEach(e => done.set(e.lesson, [...(done.get(e.lesson) || []), e]));
    const lines = [...done].map(([id, list]) => {
      const best = list.reduce((a, b) => b.right > a.right ? b : a), score = `${Number(best.right) || 0} of ${Number(best.total) || 0} right`;
      return `<li><b>${lessonName(id)}</b><span>${list.length > 1 ? `${list.length} times, best ${score}` : score}</span></li>`;
    });
    return `<h3>${title}</h3>${lines.length ? `<ul>${lines.join('')}</ul>` : '<p>No lessons finished.</p>'}`;
  }

  function activity() {
    const f = facts(), won = earned(), total = LESSONS.reduce((n, l) => n + l.signs.length, 0);
    const active = new Set(entries().map(e => e.day)), today = new Date();
    const week = [6, 5, 4, 3, 2, 1, 0].map(back => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back), on = active.has(dayName(d));
      const full = d.toLocaleDateString('en', { weekday: 'long' });
      return `<button data-day="${dayName(d)}" aria-controls="day-list" aria-label="${full} ${d.getDate()}${back ? '' : ', today'}: ${on ? 'practiced' : 'no practice'}"><i class="${on ? 'on' : ''} ${back ? '' : 'today'}">${d.getDate()}</i>${full.slice(0, 3)}</button>`;
    }).join('');
    page.innerHTML = `<div class="view"><h1>Activity</h1>
      <div class="facts"><div><b>${f.signs}</b><span>of ${total} signs<br>learned</span></div><div><b>${f.lessons}</b><span>${f.lessons === 1 ? 'lesson' : 'lessons'}<br>finished</span></div><div><b>${f.days}</b><span>${f.days === 1 ? 'day' : 'days'}<br>practiced</span></div></div>
      <h2>Last 7 days</h2><div class="week">${week}</div><div id="day-list" role="status"></div>
      <h2>Achievements</h2>${group('Completed', won, f, 'None yet. Finish a lesson to earn your first one.')}${group('In Progress', ACHIEVEMENTS.filter(a => !won.includes(a)), f, 'Nothing left. You earned them all.')}</div>`;
    const days = page.querySelectorAll('[data-day]');
    const showDay = () => {
      if (![...days].some(b => b.dataset.day === openDay)) openDay = null; // it has dropped out of the last 7 days
      days.forEach(b => b.setAttribute('aria-expanded', b.dataset.day === openDay));
      document.getElementById('day-list').innerHTML = dayList(openDay);
    };
    days.forEach(b => { b.onclick = () => { openDay = openDay === b.dataset.day ? null : b.dataset.day; showDay(); }; });
    showDay();
    page.querySelectorAll('[data-group]').forEach(d => { d.ontoggle = () => { folded[d.dataset.group] = !d.open; }; });
  }

  // ---------- socials ----------
  const safe = words => String(words).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); // nicknames are typed by other people
  const MOST = 3; // friends at a time, also enforced in Neon
  // One entry per friend, with the count worked out. Empty when signed out or in test mode.
  function streaks() {
    if (!saved.streak?.friends || !saved.account || saved.test) return [];
    const zone = STREAK.myZone(), mine = saved.log.map(e => e.day);
    return saved.streak.friends.map((friend, i) => ({ friend, zone, mine, look: `friend${i + 1}`, total: STREAK.count({ mine, friends: friend.days, zone, friendZone: friend.zone, started: friend.started }) }));
  }
  const streakCard = (s, small) => `<div class="streak ${small ? 'small' : ''}"><b>${s.total}</b><span>${s.total === 1 ? 'day' : 'days'} with ${safe(s.friend.nickname)}</span><div class="birds">${small ? '' : penguin()}${penguin(s.look)}</div></div>`;

  // What each person still has to do today, going by the learner's own date.
  function streakNote(s) {
    const today = STREAK.dateIn(s.zone), name = safe(s.friend.nickname), me = s.mine.includes(today), friend = s.friend.days.includes(today);
    if (me && friend) return '<strong>You both practiced today.</strong>';
    const left = STREAK.timeLeft(today, s.friend.zone); // empty when this date is already over for the friend
    if (!friend && !left) return `<strong>${me ? 'You\'re done for today.' : 'Today can\'t count for this streak.'}</strong> This date is already over where ${name} is. Practice on the same date tomorrow to ${s.total ? 'keep going' : 'start a new count'}.`;
    if (!me) return `<strong>${friend ? `${name} is done for today.` : 'Practice today to keep it going.'}</strong> You have ${STREAK.timeLeft(today, s.zone)} left.`;
    return `<strong>You're done for today.</strong> ${name} has until midnight in ${safe(STREAK.city(s.friend.zone))}, ${left} from now.`;
  }

  async function loadStreak() {
    const who = await ACCOUNT.session();
    if (!who || who.id !== saved.account?.id) { if (saved.account) { saved.account.expired = true; save(); } return null; }
    const found = await ACCOUNT.streak(who, 'get_streaks', { p_time_zone: STREAK.myZone() });
    if (saved.account?.id === who.id) { saved.streak = found; save(); }
    return who;
  }

  // Saves waiting lessons and gets the latest streaks, in the background.
  async function freshStreaks() {
    await quietSync();
    if (saved.account && !saved.account.expired) await loadStreak().catch(() => {});
  }

  let backTo = 'home'; // where signing in leads
  function socials() {
    const top = '<h1>Socials</h1>';
    if (saved.test) { page.innerHTML = `<div class="view socials">${top}<p>Friend streaks use your real account. Turn off test mode to see yours.</p></div>`; return; }
    if (!saved.account || saved.account.expired) {
      page.innerHTML = `<div class="view socials">${top}<p>Keep a streak with up to 3 friends. Each one grows on the days you both practice.</p><div class="streak"><div class="birds">${penguin()}${penguin('friend1')}</div></div><p class="said">Sign in first, so your friend can find you.</p><button class="btn main" id="to-sign-in">Sign in with email</button></div>`;
      document.getElementById('to-sign-in').onclick = () => { backTo = 'socials'; go('sign-in'); };
      return;
    }
    drawSocials();
    refreshSocials();
  }
  // Gets the latest from Neon. Leaves the page alone if nothing changed or the learner is typing.
  async function refreshSocials() {
    const view = page.firstChild, before = JSON.stringify(saved.streak);
    try {
      await quietSync();
      await loadStreak();
    } catch (problem) {
      if (view.isConnected) view.querySelector('.said').textContent = saved.streak ? `${problem.message} This may be out of date.` : problem.message;
      return;
    }
    const busy = [...view.querySelectorAll('input')].some(i => i === document.activeElement || i.value !== i.defaultValue) || view.querySelector('.sure');
    if (view.isConnected && saved.account?.expired) socials();
    else if (view.isConnected && !busy && (before !== JSON.stringify(saved.streak) || saved.streak?.friends?.length)) drawSocials();
  }

  function drawSocials(words = '') {
    const list = streaks(), known = saved.streak?.friends && saved.streak, place = page.scrollTop, adding = page.querySelector('.add')?.open;
    if (!known) { page.innerHTML = '<div class="view socials"><h1>Socials</h1><p class="said" role="status">Loading.</p></div>'; return; }
    const several = list.length > 1;
    const cards = list.map(s => `<section>${streakCard(s, several)}<p class="note">${streakNote(s)}</p><div class="end" data-end="${safe(s.friend.id)}"><button class="link">End streak with ${safe(s.friend.nickname)}</button></div></section>`).join('');
    page.innerHTML = `<div class="view socials">${list.length ? `<h1>Socials</h1>${cards}${weekTable(list)}` : '<h1>Start a friend streak</h1><p>It grows each day you both practice. You can have up to 3 friends.</p>'}
      <p class="said" role="status"></p>${list.length >= MOST ? `<p>You have ${MOST} friend streaks, which is the most you can have.</p>`
        : list.length ? `<details class="group add" ${adding || known.code ? 'open' : ''}><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>Add another friend<span>${list.length} of ${MOST}</span></summary>${addForm(known)}</details>` : addForm(known)}</div>`;
    const said = page.querySelector('.said');
    said.textContent = words;
    page.querySelectorAll('.end').forEach((end, i) => { end.firstChild.onclick = () => {
      end.innerHTML = `<p class="sure"><strong>End your streak with ${safe(list[i].friend.nickname)}? The count is lost for both of you.</strong></p><div class="pair"><button class="btn">Keep it</button><button class="btn danger">End it</button></div>`;
      const [keep, stop] = end.querySelectorAll('button');
      keep.onclick = () => drawSocials();
      stop.onclick = () => change('end_streak', { p_id: end.dataset.end }, 'The streak has ended.');
      keep.focus();
    }; });
    if (list.length < MOST) startForm(known);
    page.scrollTop = place;
    if (words) said.scrollIntoView({ block: 'nearest' });
  }
  // The last 7 days, one row per person. A dashed circle means there is still time.
  function weekTable(list) {
    const { zone, mine } = list[0], today = STREAK.dateIn(zone), days = [6, 5, 4, 3, 2, 1, 0].map(back => STREAK.shift(today, -back));
    const word = d => new Date(`${d}T12:00`).toLocaleDateString('en', { weekday: 'short' });
    const row = (name, did, kind, from) => `<b>${name}</b>${days.map(d => `<i class="${did.includes(d) ? kind : d >= from ? 'open' : ''}" role="img" aria-label="${word(d)}: ${did.includes(d) ? 'practiced' : 'not practiced'}"></i>`).join('')}`;
    return `<div class="both"><span></span>${days.map(d => `<span>${word(d)}</span>`).join('')}${row('You', mine, 'me', today)}${list.map(({ friend, look }) => row(safe(friend.nickname), friend.days, look, STREAK.dateIn(friend.zone))).join('')}</div>`;
  }
  // Nickname, invite code and joining.
  function addForm({ nickname, code }) {
    return `<form id="names"><label for="nickname">Your nickname</label><input id="nickname" maxlength="20" autocomplete="nickname" required value="${safe(nickname || '')}"></form>
      <h2>Invite a friend</h2>${code ? `<p>Send this code to your friend. It works once, for 24 hours.</p><div class="code">${safe(code.match(/.{4}/g).join(' '))}</div><div class="pair"><button class="btn main" id="copy">Copy code</button><button class="btn" id="invite">Make a new code</button></div>` : '<button class="btn main" id="invite">Make a code</button>'}
      <h2>Got a code?</h2><form id="join"><label for="friend-code">Friend's code</label><input id="friend-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" required><button class="btn">Join</button></form>
      <p class="small-print">Friends see your nickname, time zone and the days you practice. They can't see your email, quiz scores or other friends.</p>`;
  }
  function startForm({ code }) {
    const nickname = document.getElementById('nickname'), names = document.getElementById('names'), zone = STREAK.myZone();
    names.onsubmit = e => e.preventDefault();
    document.getElementById('invite').onclick = () => { if (names.reportValidity()) change('create_invite', { p_nickname: nickname.value, p_time_zone: zone }, 'Your code is ready.'); };
    document.getElementById('join').onsubmit = e => {
      e.preventDefault();
      if (names.reportValidity()) change('join_streak', { p_code: document.getElementById('friend-code').value, p_nickname: nickname.value, p_time_zone: zone }, 'You are in. Practice today to start the streak.');
    };
    if (code) document.getElementById('copy').onclick = async () => {
      const said = page.querySelector('.said');
      try { await navigator.clipboard.writeText(document.querySelector('.code').textContent); said.textContent = 'Code copied.'; } catch { said.textContent = 'Copying is blocked here. Press and hold the code to copy it.'; }
      said.scrollIntoView({ block: 'nearest' });
    };
  }
  // Runs one streak action, then shows the result.
  async function change(name, body, words) {
    const view = page.firstChild, said = view.querySelector('.said'), buttons = view.querySelectorAll('button');
    buttons.forEach(b => { b.disabled = true; });
    said.textContent = 'One moment.';
    try {
      const who = await ACCOUNT.session();
      if (!who || who.id !== saved.account?.id) throw Error('You were signed out. Sign in again in Settings.');
      await ACCOUNT.streak(who, name, body);
      await loadStreak();
      if (view.isConnected) drawSocials(words);
    } catch (problem) {
      said.textContent = problem.message;
      said.scrollIntoView({ block: 'nearest' });
      buttons.forEach(b => { b.disabled = false; });
    }
  }

  // Sign in with a code sent by email, then go Home, or back to Socials if they came from there.
  const PENDING = 'waddle-code-sent'; // remembered in case the phone reloads the page while the learner reads the email
  function signIn() {
    let email = '';
    try { email = sessionStorage.getItem(PENDING) || ''; } catch { /* start from the email step */ }
    const remember = () => { try { if (email) sessionStorage.setItem(PENDING, email); else sessionStorage.removeItem(PENDING); } catch { /* fine without it */ } };
    const notNow = '<button type="button" class="btn" id="later">Not now</button>';
    const draw = words => {
      page.innerHTML = `<div class="view signin">${email
        ? `<h1>Check your email</h1><p class="email">We sent a code to <strong id="sent-to"></strong>. Check spam if it isn't there.</p>${penguin()}
          <form><label for="code">Code</label><input id="code" inputmode="numeric" autocomplete="one-time-code" required><button class="btn main">Sign in</button><button type="button" class="btn" id="change">Use a different email or send a new code</button>${notNow}</form>`
        : `<h1>Save your progress</h1><p>Sign in with your email. If this browser's data gets erased, sign in again and your lessons come back.</p>${penguin()}
          <form><label for="email">Email</label><input id="email" type="email" autocomplete="email" required><button class="btn main">Email me a code</button>${notNow}</form>`}
        <p class="said" role="status"></p></div>`;
      const said = page.querySelector('.said'), form = page.querySelector('form');
      said.textContent = words || '';
      if (email) document.getElementById('sent-to').textContent = email;
      const work = async job => {
        const buttons = form.querySelectorAll('button');
        buttons.forEach(b => { b.disabled = true; });
        said.textContent = 'One moment.';
        try { await job(); } catch (problem) { if (form.isConnected) said.textContent = problem.message; }
        buttons.forEach(b => { b.disabled = false; });
      };
      form.onsubmit = e => {
        e.preventDefault();
        if (!email) return work(async () => {
          const typed = document.getElementById('email').value.trim();
          await ACCOUNT.sendCode(typed);
          email = typed;
          remember();
          if (!form.isConnected) return; // they left this page while it was sending
          draw();
          document.getElementById('code').focus();
        });
        work(async () => {
          await ACCOUNT.enterCode(email, document.getElementById('code').value.trim());
          await syncing?.catch(() => {});
          if (!await sync()) throw Error('The code worked, but this browser did not keep the sign-in. Try regular Chrome, not Incognito.');
          email = '';
          remember();
          saved.asked = true;
          save();
          if (form.isConnected) { go(backTo); backTo = 'home'; }
        });
      };
      if (email) document.getElementById('change').onclick = () => { email = ''; remember(); draw(); };
      document.getElementById('later').onclick = () => { email = ''; remember(); saved.asked = true; save(); go(backTo); backTo = 'home'; };
    };
    draw();
  }

  // The part of Settings about where progress is kept.
  function progressNote() {
    const who = saved.account, count = waiting().length;
    if (!canSave) return 'This browser is not letting the app save, so progress will be lost when you close it.';
    if (!who) return 'Progress is saved in this browser only. Sign in to keep it if the browser data gets erased.';
    if (who.expired) return 'You were signed out. Sign in again to keep saving to your account.';
    return count ? `${count} finished ${count === 1 ? 'lesson is' : 'lessons are'} waiting for a connection.` : 'All your lessons are saved to your account.';
  }

  function settings() {
    const choice = (key, value, label) => `<button class="btn choice" data-key="${key}" data-value="${value}" aria-pressed="${String(saved[key]) === value}">${label}</button>`;
    page.innerHTML = `<div class="view"><h1>Settings</h1>
      <fieldset><legend>Signing hand</legend><p>The person in the lessons signs with this hand. Pick the one that feels natural and stick with it.</p><div class="pair">${choice('hand', 'left', 'Left')}${choice('hand', 'right', 'Right')}</div></fieldset>
      <fieldset><legend>Signing speed</legend><p>You can also change this inside a lesson.</p><div class="pair">${choice('slow', 'false', 'Normal')}${choice('slow', 'true', 'Slow')}</div></fieldset>
      <h2>About the signs</h2><p>The signs come from published ASL guides. A fluent signer has not checked these drawings yet, so some details may be off.</p>
      ${saved.test ? '' : `<h2>Your progress</h2>${saved.account ? '<p class="email">Signed in as <strong id="who"></strong></p>' : ''}<p id="saved-note" role="status" style="margin-bottom:10px">${progressNote()}</p><div class="stack">${saved.account && !saved.account.expired ? '<button class="btn" id="sign-out">Sign out</button>' : '<a class="btn main" href="#sign-in">Sign in with email</a>'}<div id="erase"><button class="btn danger">Erase my progress</button></div></div>`}
      <fieldset id="test"><legend>Test mode</legend><p>For trying the app out. It keeps its own progress, so real progress stays as it is.</p><div class="pair">${choice('test', 'false', 'Off')}${choice('test', 'true', 'On')}</div>
      ${saved.test ? '<div class="stack tools"><button class="btn" id="all">Earn every achievement</button><button class="btn" id="day">Add a practice day</button><button class="btn" id="over">Start test over</button></div><p id="said" role="status"></p>' : ''}</fieldset></div>`;
    page.querySelectorAll('[data-key]:not([data-key=test])').forEach(b => {
      b.onclick = () => {
        saved[b.dataset.key] = b.dataset.key === 'slow' ? b.dataset.value === 'true' : b.dataset.value;
        signingHand = saved.hand;
        save();
        page.querySelectorAll(`[data-key=${b.dataset.key}]`).forEach(x => x.setAttribute('aria-pressed', x === b));
      };
    });
    page.querySelectorAll('[data-key=test]').forEach(b => { b.onclick = () => {
      setTest(b.dataset.value === 'true');
      page.querySelector('#test [aria-pressed=true]').focus({ preventScroll: true });
    }; });
    if (saved.test) return testTools();
    const note = document.getElementById('saved-note'), leave = document.getElementById('sign-out');
    if (saved.account) document.getElementById('who').textContent = saved.account.email;
    if (leave) leave.onclick = async () => {
      leave.disabled = true;
      note.textContent = 'Saving your lessons, then signing out.';
      try {
        await syncing?.catch(() => {});
        await sync(); // everything must be in the account before it leaves this phone
        await ACCOUNT.signOut();
        saved.log = waiting();
        saved.account = null;
        saved.streak = null;
        save();
        if (note.isConnected) { settings(); document.getElementById('saved-note').textContent = 'Signed out. Your lessons are in your account and come back when you sign in.'; }
      } catch (problem) { note.textContent = problem.message; leave.disabled = false; }
    };
    const erase = document.getElementById('erase');
    erase.firstChild.onclick = () => {
      erase.innerHTML = '<p style="margin-bottom:10px"><strong>Erase all lessons and achievements? This also resets a friend streak and can\'t be undone.</strong></p><div class="pair"><button class="btn">Keep it</button><button class="btn danger">Erase</button></div>';
      const [keep, wipe] = erase.querySelectorAll('button');
      keep.onclick = () => settings();
      wipe.onclick = async () => {
        keep.disabled = wipe.disabled = true;
        try {
          if (saved.account) {
            await syncing?.catch(() => {});
            const who = await ACCOUNT.session();
            if (!who || who.id !== saved.account.id) throw Error('Sign in again first, so your account can be erased too.');
            await ACCOUNT.eraseAll(who);
          }
          saved.log = [];
          save();
          erase.innerHTML = '<p role="status"><strong>Progress erased.</strong></p>';
          note.textContent = progressNote();
        } catch (problem) { note.textContent = problem.message; keep.disabled = wipe.disabled = false; }
      };
      keep.focus();
    };
  }

  // ---------- test mode ----------
  // A strip above the page shows that test mode is on. In a lesson or game it can jump to the end.
  const strip = document.createElement('div');
  strip.className = 'strip';
  page.before(strip);
  function showStrip(run) {
    strip.hidden = !saved.test;
    strip.innerHTML = `<b>Test mode</b><button>${run ? 'Skip to the end' : 'Turn off'}</button>`;
    strip.lastChild.onclick = () => {
      if (!run) return setTest(false);
      run.right = run.lesson.signs.length; // counts as every answer right
      run.step = run.steps.length;
      showStep(run);
    };
  }
  // Redraws the page that is open and keeps its place.
  function setTest(on) {
    const place = page.scrollTop;
    saved.test = on;
    save();
    open();
    page.scrollTop = place;
  }
  function testTools() {
    const tool = (id, words, work) => { document.getElementById(id).onclick = () => { work(); save(); document.getElementById('said').textContent = words(); }; };
    // Goes back one day at a time from the earliest day in the test.
    const addDay = () => {
      const first = saved.testLog.map(e => e.day).sort()[0], d = first ? new Date(`${first}T12:00`) : new Date();
      if (first) d.setDate(d.getDate() - 1);
      saved.testLog.push({ day: dayName(d), lesson: FREE.id, right: FREE.size, total: FREE.size });
    };
    const days = () => facts().days;
    tool('day', () => `Added. That makes ${days()} ${days() === 1 ? 'day' : 'days'} practiced.`, addDay);
    tool('over', () => 'Test progress is empty again.', () => { saved.testLog = []; });
    tool('all', () => `${earned().length} of ${ACHIEVEMENTS.length} earned. See them in Activity.`, () => {
      const day = dayName(new Date()), add = (lesson, total) => saved.testLog.push({ day, lesson, right: total, total });
      LESSONS.forEach(l => add(l.id, l.signs.length));
      add(SPELL.id, SPELL.size);
      while (days() < 3) addDay();
    });
  }

  // ---------- lesson ----------
  const shuffle = list => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };

  // Steps: learn each sign, then a question for each. A missed question comes back at the end.
  function startLesson(lesson) {
    const run = { lesson, step: 0, right: 0, steps: [
      ...lesson.signs.map(id => ({ id, ask: false })),
      ...shuffle(lesson.signs).map(id => ({ id, ask: true, first: true })),
    ] };
    showStep(run);
  }

  // A quiz only: mostly signs from finished lessons, plus a few new ones.
  function startFree() {
    const all = shuffle(LESSONS.flatMap(l => l.signs)), known = learned();
    const picked = all.filter(id => known.has(id)).slice(0, FREE.known);
    const signs = shuffle([...picked, ...all.filter(id => !picked.includes(id))].slice(0, FREE.size));
    showStep({ lesson: { ...FREE, signs }, step: 0, right: 0, steps: signs.map(id => ({ id, ask: true, first: true })) });
  }

  // She spells a word, the learner picks it. Words made of learned letters come first, then short ones.
  function startSpell() {
    SPELL.words.forEach(w => { SIGNS[`spell-${w}`] ||= spellSign(w); });
    const known = learned();
    const fresh = w => [...w].filter(c => !known.has(c)).length;
    const words = shuffle(SPELL.words).sort((a, b) => Math.min(1, fresh(a)) - Math.min(1, fresh(b)) || a.length - b.length);
    const signs = shuffle(words.slice(0, SPELL.size)).map(w => `spell-${w}`);
    showStep({ lesson: { ...SPELL, signs }, step: 0, right: 0, steps: signs.map(id => ({ id, ask: true, first: true })) });
  }
  // Wrong words are the same length and share as many letters as possible.
  const alike = id => { const word = id.slice(6); return shuffle(SPELL.words.filter(w => w !== word && w.length === word.length))
    .sort((a, b) => [...b].filter(c => word.includes(c)).length - [...a].filter(c => word.includes(c)).length).map(w => `spell-${w}`); };

  const frame = (run, extra, inside) => {
    page.innerHTML = `<div class="view play ${extra}"><div class="head"><button class="close" aria-label="Leave lesson"><svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg></button>${bar(run.step, run.steps.length)}</div>${inside}</div>`;
    page.querySelector('.close').onclick = () => go(run.lesson.topic || 'study');
    showStrip(run);
    page.scrollTop = 0;
  };

  function showStep(run) {
    stage = null;
    markMenu('study');
    if (run.step >= run.steps.length) return finish(run);
    run.steps[run.step].ask ? question(run) : teach(run);
    page.focus({ preventScroll: true });
  }
  const forward = run => { run.step++; showStep(run); };

  // Slow for a moving sign. With reduced motion on it is Play instead, and the sign waits until the learner asks for it.
  function motionButton() {
    const slow = document.getElementById('slow');
    if (calm.matches) {
      stage.moving = false;
      slow.textContent = 'Play';
      slow.onclick = () => { stage.moving = !stage.moving; slow.textContent = stage.moving ? 'Pause' : 'Play'; };
      return;
    }
    slow.textContent = 'Slow';
    const show = () => slow.setAttribute('aria-pressed', saved.slow);
    slow.onclick = () => { saved.slow = !saved.slow; save(); show(); };
    show();
  }

  function teach(run) {
    const { id } = run.steps[run.step], sign = SIGNS[id], moves = sign.frames.length > 1;
    frame(run, '', `${stageHTML(sign.kind)}<div class="words"><h1>${sign.name}</h1><p>${sign.how}</p></div>
      <div class="foot ${moves && run.step ? 'three' : moves || run.step ? 'pair' : ''}">${run.step ? '<button class="btn" id="back">Back</button>' : ''}${moves ? '<button class="btn choice" id="slow"></button>' : ''}<button class="btn main" id="next">Got it</button></div>`);
    startStage(id);
    if (moves) motionButton();
    if (run.step) document.getElementById('back').onclick = () => { run.step--; showStep(run); };
    document.getElementById('next').onclick = () => forward(run);
  }

  function question(run) {
    const step = run.steps[run.step], sign = SIGNS[step.id], spell = sign.kind === 'spell';
    const button = spell || (calm.matches && sign.frames.length > 1);
    // Wrong answers come from this lesson first, then from the rest of the same kind.
    const pool = Object.keys(SIGNS).filter(id => SIGNS[id].kind === sign.kind && id !== step.id);
    const near = shuffle(pool.filter(id => run.lesson.signs.includes(id))), far = shuffle(pool.filter(id => !run.lesson.signs.includes(id)));
    const options = shuffle([step.id, ...(spell ? alike(step.id) : [...near, ...far]).slice(0, 3)]);
    frame(run, 'quiz', `<h1>${spell ? 'What word is this?' : sign.kind === 'letter' ? 'Which letter is this?' : 'What does this mean?'}</h1>${stageHTML(spell ? 'letter' : sign.kind)}
      <div class="answers pair">${options.map(id => `<button class="btn" data-answer="${id}">${SIGNS[id].name}</button>`).join('')}</div>
      <p class="result" role="status"></p><div class="foot ${button ? 'pair' : ''}">${button ? '<button class="btn choice" id="slow"></button>' : ''}<button class="btn main" id="next" style="visibility:hidden">Next</button></div>`);
    document.querySelectorAll('#stage > div').forEach(d => d.setAttribute('aria-hidden', 'true')); // the label would give the answer away
    startStage(step.id);
    if (button) motionButton();
    const next = document.getElementById('next');
    next.onclick = () => forward(run);
    page.querySelectorAll('[data-answer]').forEach(b => {
      b.onclick = () => {
        const ok = b.dataset.answer === step.id;
        page.querySelectorAll('[data-answer]').forEach(x => { x.disabled = true; if (x.dataset.answer === step.id) x.classList.add('right'); });
        if (ok && step.first) run.right++;
        if (!ok) { b.classList.add('wrong'); run.steps.push({ id: step.id, ask: true, first: false }); }
        page.querySelector('.result').textContent = ok ? 'That\'s right.' : `This is ${sign.name}. You'll see it again before the end.`;
        next.style.visibility = 'visible';
        next.focus({ preventScroll: true });
      };
    });
  }

  function finish(run) {
    showStrip();
    const game = GAMES.find(g => g.id === run.lesson.id);
    const before = earned(), total = run.lesson.signs.length;
    entries().push({ id: newId(), day: dayName(new Date()), lesson: run.lesson.id, right: run.right, total });
    save();
    const won = earned().filter(a => !before.includes(a)), next = nextLesson(run.lesson.topic) || nextLesson(), f = facts();
    const top = () => {
      const going = streaks().filter(s => s.total);
      return going.length ? going.map(s => streakCard(s, going.length > 1)).join('') + (going.length > 1 ? '' : `<p class="note">${streakNote(going[0])}</p>`) : penguin(game ? game.page : 'wave');
    };
    const shown = top();
    page.innerHTML = `<div class="view middle done ${game ? 'round' : ''}"><div class="top">${shown}</div><h1>${game ? game.name : 'Lesson'} finished</h1><p>You got ${run.right} of ${total} right on the first try.</p>
      ${won.length ? `<div class="earned"><h2>New ${won.length === 1 ? 'achievement' : 'achievements'}</h2><div class="awards">${won.map(a => award(a, f)).join('')}</div></div>` : '<br>'}
      <div class="stack">${next ? `<button class="btn main" id="more">Next: ${next.name}</button>` : ''}<button class="btn" id="again">${game ? 'Play another round' : 'Practice this again'}</button><a class="btn" href="#activity">Check My Progress</a></div></div>`;
    if (next) document.getElementById('more').onclick = () => startLesson(next);
    document.getElementById('again').onclick = () => game === FREE ? startFree() : game ? startSpell() : startLesson(run.lesson);
    page.scrollTop = 0;
    page.focus({ preventScroll: true });
    // Friends may have practiced since the streaks were last loaded, so check again.
    const at = page.querySelector('.top');
    freshStreaks().then(() => { const now = top(); if (at.isConnected && now !== shown) at.innerHTML = now; });
  }

  // ---------- moving between pages ----------
  const PAGES = { home, study, activity, socials, 'my-settings': settings, 'sign-in': signIn };
  TOPICS.forEach(t => { PAGES[t.page] = () => topic(t); });
  const markMenu = name => document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === `#${name}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  function open() {
    const name = location.hash.slice(1), known = PAGES[name] ? name : 'home';
    stage = null;
    if (known !== 'sign-in') backTo = 'home';
    markMenu(TOPICS.some(t => t.page === known) ? 'study' : known);
    showStrip();
    PAGES[known]();
    page.scrollTop = 0;
  }
  // Tapping the page you are already on does not change the address, so open it directly.
  const go = name => { if (location.hash === `#${name}`) open(); else location.hash = name; };
  document.querySelectorAll('nav a').forEach(a => { a.onclick = e => { e.preventDefault(); go(a.hash.slice(1)); }; });
  addEventListener('hashchange', open);
  // The first visit starts at sign-in. "Not now" skips it for good, and Settings always has it.
  if (!location.hash && !saved.account && !saved.asked) location.replace('#sign-in');
  open();
  // Bring in lessons finished on another device, unless the learner has already moved on.
  const refresh = async () => {
    const at = page.firstChild, before = JSON.stringify([saved.log.length, saved.account]);
    await quietSync();
    if (at === page.firstChild && !stage && !page.querySelector('.done, form, #erase .pair') && before !== JSON.stringify([saved.log.length, saved.account])) { const place = page.scrollTop; open(); page.scrollTop = place; }
  };
  refresh();
  addEventListener('online', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && location.hash === '#socials' && !stage && page.querySelector('.socials') && saved.account && !saved.account.expired) refreshSocials(); });
}
