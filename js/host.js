/* Host screen: runs on the TV / laptop. Owns all game state. */
(function () {
  const Q = QUIZ.questions;
  const app = document.getElementById('app');
  const SAVE_KEY = 'jacob-quiz-host';
  const S = {
    code: null, phase: 'start', qi: -1,
    teams: new Map(),      // name -> { name, score, prevRank, color, conn, answers: { [qi]: {value, elapsed, points, correct} } }
    startAt: 0, endsAt: 0, limit: 30, orderShuffle: null,
  };
  let peer = null, timer = null, map = null, openRetries = 0;

  // ---------- persistence (survives an accidental refresh of the host page) ----------
  function save() {
    const teams = [...S.teams.values()].map(t => ({ name: t.name, score: t.score, prevRank: t.prevRank, color: t.color, answers: t.answers }));
    localStorage.setItem(SAVE_KEY, JSON.stringify({ code: S.code, qi: S.qi, phase: S.phase, teams, orderShuffle: S.orderShuffle }));
  }
  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; }
  }

  // ---------- networking ----------
  function newCode() {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    return Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  }

  function openPeer(code, resuming, onOpen) {
    S.code = code;
    renderStatus(resuming ? 'Återansluter rummet…' : 'Skapar rum…');
    peer = new Peer(PEER_PREFIX + code, peerOptions);
    peer.on('open', () => {
      openRetries = 0;
      if (onOpen) onOpen();
      else if (resuming) render();
      else { S.phase = 'lobby'; save(); render(); }
    });
    peer.on('connection', conn => {
      conn.on('data', msg => onMessage(conn, msg));
      conn.on('close', () => onClose(conn));
      conn.on('error', () => onClose(conn));
    });
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => peer.reconnect(), 1000); });
    peer.on('error', err => {
      console.warn('peer error', err.type, err);
      if (err.type === 'unavailable-id') {
        peer.destroy();
        if (resuming && openRetries++ < 10) setTimeout(() => openPeer(code, true, onOpen), 3000);
        else openPeer(newCode(), false);
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
        renderStatus('Tappade kontakten med servern – försöker igen…');
        setTimeout(() => { if (peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2000);
      }
    });
  }

  function send(team, msg) {
    if (team.conn && team.conn.open) { try { team.conn.send(msg); } catch (e) { console.warn(e); } }
  }

  function onClose(conn) {
    for (const t of S.teams.values()) if (t.conn === conn) t.conn = null;
    refreshTeams();
  }

  function onMessage(conn, msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'join') {
      const name = String(msg.name || '').trim().slice(0, 24);
      if (!name) return;
      let team = S.teams.get(name.toLowerCase());
      if (!team) {
        team = { name, score: 0, prevRank: null, color: TEAM_COLORS[S.teams.size % TEAM_COLORS.length], conn: null, answers: {} };
        S.teams.set(name.toLowerCase(), team);
      }
      if (team.conn && team.conn !== conn) { try { team.conn.close(); } catch { } }
      team.conn = conn;
      send(team, { t: 'welcome', name: team.name, color: team.color, score: team.score, title: QUIZ.title });
      syncTeam(team);
      save();
      refreshTeams();
    } else if (msg.t === 'answer') {
      const team = [...S.teams.values()].find(t => t.conn === conn);
      if (!team || S.phase !== 'question' || msg.q !== S.qi || team.answers[S.qi]) return;
      const elapsed = Math.min(S.limit, (Date.now() - S.startAt) / 1000);
      const res = scoreAnswer(Q[S.qi], msg.value, elapsed, S.limit);
      team.answers[S.qi] = { value: msg.value, elapsed, points: res.points, correct: res.correct };
      send(team, { t: 'answered' });
      refreshTeams();
      const online = [...S.teams.values()].filter(t => t.conn && t.conn.open);
      if (online.length && online.every(t => t.answers[S.qi])) setTimeout(reveal, 700);
    }
  }

  /** Bring a (re)joining phone up to date with the current phase. */
  function syncTeam(team) {
    if (S.phase === 'lobby') send(team, { t: 'lobby' });
    else if (S.phase === 'question') {
      if (team.answers[S.qi]) send(team, { t: 'answered' });
      else send(team, questionMsg());
    } else if (S.phase === 'reveal' || S.phase === 'scoreboard') send(team, revealMsg(team));
    else if (S.phase === 'final') send(team, finalMsg(team));
  }

  function broadcast(fn) { for (const t of S.teams.values()) send(t, typeof fn === 'function' ? fn(t) : fn); }

  function questionMsg() {
    const pos = questionPos(Q, S.qi);
    return { t: 'question', q: S.qi, label: pos.practice ? 'Test' : pos.num + '/' + pos.total, remaining: Math.max(0, S.endsAt - Date.now()), data: publicQuestion(Q[S.qi], S.orderShuffle) };
  }

  function ranking() { return [...S.teams.values()].sort((a, b) => b.score - a.score); }
  function rankOf(team) { return ranking().indexOf(team) + 1; }

  function revealMsg(team) {
    const a = team.answers[S.qi];
    return { t: 'reveal', q: S.qi, answered: !!a, correct: a ? a.correct : false, points: a ? a.points : 0, score: team.score, rank: rankOf(team), of: S.teams.size, answerText: answerText(Q[S.qi]), explanation: Q[S.qi].explanation, practice: !!Q[S.qi].practice };
  }
  function finalMsg(team) { return { t: 'end', score: team.score, rank: rankOf(team), of: S.teams.size }; }

  // ---------- game flow ----------
  function startQuestion(i) {
    S.qi = i; S.phase = 'question';
    const q = Q[i];
    S.limit = q.time || QUIZ.defaultTime || 30;
    if (q.type === 'order') {
      const idx = q.items.map((_, k) => k);
      do { S.orderShuffle = shuffle(idx); } while (S.orderShuffle.every((v, k) => v === k));
    } else S.orderShuffle = null;
    S.startAt = Date.now();
    S.endsAt = S.startAt + S.limit * 1000;
    for (const t of S.teams.values()) delete t.answers[i];
    broadcast(questionMsg());
    save();
    render();
    clearInterval(timer);
    timer = setInterval(tick, 200);
  }

  function tick() {
    const left = Math.max(0, Math.ceil((S.endsAt - Date.now()) / 1000));
    const el = document.getElementById('timer');
    if (el) { el.textContent = left; el.classList.toggle('urgent', left <= 5); }
    if (Date.now() >= S.endsAt) reveal();
  }

  function reveal() {
    if (S.phase !== 'question') return;
    clearInterval(timer);
    const before = ranking();
    before.forEach((t, k) => t.prevRank = k + 1);
    for (const t of S.teams.values()) {
      const a = t.answers[S.qi];
      t.lastPoints = a && !Q[S.qi].practice ? a.points : 0;
      t.score += t.lastPoints;
    }
    S.phase = 'reveal';
    broadcast(t => revealMsg(t));
    save();
    render();
  }

  function next() {
    if (S.phase === 'lobby') startQuestion(0);
    else if (S.phase === 'question') reveal();
    else if (S.phase === 'reveal' && !Q[S.qi].practice) { S.phase = 'scoreboard'; save(); render(); }
    else if (S.phase === 'reveal' || S.phase === 'scoreboard') {
      if (S.qi + 1 < Q.length) startQuestion(S.qi + 1);
      else { S.phase = 'final'; broadcast(t => finalMsg(t)); save(); render(); }
    }
  }

  // ---------- rendering ----------
  function destroyMap() { if (map) { map.remove(); map = null; } }

  function renderStatus(text) {
    destroyMap();
    app.innerHTML = `<div class="center-screen"><div class="card big-card"><div class="spinner"></div><p>${esc(text)}</p></div></div>`;
  }

  function joinUrl() { return new URL('play.html?room=' + S.code, location.href).href; }

  function render() {
    destroyMap();
    ({ lobby: renderLobby, question: renderQuestion, reveal: renderReveal, scoreboard: renderScoreboard, final: renderFinal }[S.phase] || (() => { }))();
  }

  function teamChips() {
    const teams = [...S.teams.values()];
    if (!teams.length) return '<p class="muted">Inga lag ännu – skanna QR-koden!</p>';
    return teams.map(t => `<span class="chip ${t.conn && t.conn.open ? '' : 'offline'}" style="background:${t.color}">${esc(t.name)}</span>`).join('');
  }

  function refreshTeams() {
    const el = document.getElementById('teams');
    if (el) el.innerHTML = teamChips();
    const cnt = document.getElementById('answer-count');
    if (cnt) cnt.textContent = [...S.teams.values()].filter(t => t.answers[S.qi]).length;
    const tot = document.getElementById('team-count');
    if (tot) tot.textContent = S.teams.size;
  }

  function renderLobby() {
    const url = joinUrl();
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    app.innerHTML = `
      <div class="lobby">
        <h1 class="title">${esc(QUIZ.title)}</h1>
        <p class="subtitle">${esc(QUIZ.subtitle || '')}</p>
        <div class="lobby-grid">
          <div class="card join-card">
            <div class="qr">${qr.createSvgTag({ cellSize: 7, margin: 2, scalable: true })}</div>
            <p>Skanna eller gå till</p>
            <p class="url">${esc(url.replace(/^https?:\/\//, ''))}</p>
            <p>Rumskod</p>
            <div class="code">${esc(S.code)}</div>
          </div>
          <div class="card teams-card">
            <h2>Lag (<span id="team-count">${S.teams.size}</span>)</h2>
            <div id="teams" class="chips">${teamChips()}</div>
          </div>
        </div>
        <div class="host-actions">
          <button class="btn btn-primary btn-big" id="next">Starta quizet ▶</button>
        </div>
      </div>`;
    document.getElementById('next').onclick = next;
  }

  function mediaHtml(q) {
    if (q.images) return imageGridHtml(q);
    if (q.image) return `<img class="q-image" src="${esc(q.image)}" alt="">`;
    return `<div class="q-emoji">${q.emoji || '❓'}</div>`;
  }

  function header(q) {
    const pos = questionPos(Q, S.qi);
    const num = pos.practice ? '🧪 Testfråga – poängen räknas inte' : `Fråga ${pos.num} / ${pos.total}`;
    return `<div class="q-header"><span class="q-num">${num}</span><h1>${esc(q.text)}</h1></div>`;
  }

  function renderQuestion() {
    const q = Q[S.qi];
    let bottom = '';
    if (q.type === 'quiz' && q.images) bottom = `<p class="hint">Sätt en nål på rätt bild i mobilen 📍</p>`;
    else if (q.type === 'quiz') bottom = `<div class="answers">${q.options.map((o, k) => `<div class="answer c${k}"><span class="shape">${SHAPES[k]}</span>${esc(o)}</div>`).join('')}</div>`;
    if (q.type === 'truefalse') bottom = `<div class="answers two"><div class="answer c1"><span class="shape">${SHAPES[1]}</span>Sant</div><div class="answer c0"><span class="shape">${SHAPES[0]}</span>Falskt</div></div>`;
    if (q.type === 'slider') bottom = `<div class="card slider-host"><span>${esc(fmtValue(q, q.min))}</span><div class="slider-track"></div><span>${esc(fmtValue(q, q.max))}</span><p>Dra reglaget i mobilen!${q.practice ? ' Ju närmare rätt svar, desto fler poäng – och snabbt svar ger mer.' : ''}</p></div>`;
    if (q.type === 'order') bottom = `<div class="answers">${S.orderShuffle.map((i, k) => `<div class="answer c${k}"><span class="shape">${SHAPES[k]}</span>${esc(q.items[i])}</div>`).join('')}</div><p class="hint">Sätt alternativen i rätt ordning i mobilen</p>`;
    if (q.type === 'map') bottom = `<p class="hint">Sätt en nål på kartan i mobilen 📍</p>`;

    app.innerHTML = `
      <div class="q-screen">
        ${header(q)}
        <div class="q-middle">
          <div class="side"><div id="timer" class="timer">${S.limit}</div></div>
          <div class="media ${q.images ? 'wide' : ''}">${q.type === 'map' ? '<div id="map" class="map"></div>' : mediaHtml(q)}</div>
          <div class="side"><div class="answered"><span id="answer-count">0</span><small>av <span id="team-count">${S.teams.size}</span> svar</small></div>
            <button class="btn btn-light" id="next">Hoppa över ⏭</button></div>
        </div>
        ${bottom}
      </div>`;
    document.getElementById('next').onclick = next;
    if (q.type === 'map') map = makeMap(document.getElementById('map'), q);
    refreshTeams();
    tick();
  }

  function renderReveal() {
    const q = Q[S.qi];
    const teams = [...S.teams.values()];
    const answers = teams.map(t => ({ t, a: t.answers[S.qi] }));
    let body = '';

    if (q.type === 'quiz' && q.images) {
      // Each picture carries the pins of the teams that chose it.
      body = `
        <div class="q-middle"><div class="media wide">${imageGridHtml(q, k => ({
          cls: k === q.answer ? 'correct' : 'wrong',
          extra: (k === q.answer ? '<span class="tick">✔</span>' : '') + `<div class="pins">${answers.filter(x => x.a && x.a.value === k)
            .map(x => `<span class="chip" style="background:${x.t.color}">📍 ${esc(x.t.name)}</span>`).join('')}</div>`,
        }))}</div></div>
        ${whoList(answers, x => x.a && x.a.value === q.answer, 'Rätt svar')}`;
    } else if (q.type === 'quiz' || q.type === 'truefalse') {
      const opts = q.type === 'quiz' ? optionLabels(q) : ['Sant', 'Falskt'];
      const colors = q.type === 'quiz' ? [0, 1, 2, 3] : [1, 0];
      const correctIdx = q.type === 'quiz' ? q.answer : (q.answer ? 0 : 1);
      const val = k => q.type === 'quiz' ? k : (k === 0);
      const counts = opts.map((_, k) => answers.filter(x => x.a && x.a.value === val(k)).length);
      const max = Math.max(1, ...counts);
      body = `
        <div class="bars">${opts.map((o, k) => `
          <div class="bar-col"><div class="bar-num">${counts[k]}</div><div class="bar c${colors[k]}" style="height:${16 + 130 * counts[k] / max}px"></div></div>`).join('')}
        </div>
        <div class="answers ${opts.length === 2 ? 'two' : ''}">${opts.map((o, k) => `
          <div class="answer c${colors[k]} ${k === correctIdx ? 'correct' : 'wrong'}"><span class="shape">${SHAPES[colors[k]]}</span>${esc(o)}${k === correctIdx ? '<span class="tick">✔</span>' : ''}</div>`).join('')}
        </div>
        ${whoList(answers, x => x.a && x.a.value === val(correctIdx), 'Rätt svar')}`;
    }

    if (q.type === 'slider') {
      const sorted = answers.filter(x => x.a).sort((p, r) => Math.abs(p.a.value - q.answer) - Math.abs(r.a.value - q.answer));
      body = `
        <div class="card big-answer"><small>Rätt svar</small><div>${esc(fmtValue(q, q.answer))}</div></div>
        ${q.practice ? `<p class="hint">Ju närmare, desto fler poäng. Den här gången räknas de inte – nu kör vi på riktigt!</p>` : ''}
        <div class="card guess-list">${sorted.length ? sorted.map(x => `
          <div class="guess"><span class="dot" style="background:${x.t.color}"></span><b>${esc(x.t.name)}</b>
            <span>${esc(fmtValue(q, x.a.value))}</span><span class="pts">+${x.a.points}</span></div>`).join('') : '<p class="muted">Ingen svarade 🙈</p>'}
        </div>`;
    }

    if (q.type === 'order') {
      body = `
        <div class="answers order-reveal">${q.items.map((it, k) => `<div class="answer c${k} correct"><span class="shape">${k + 1}</span>${esc(it)}</div>`).join('')}</div>
        ${whoList(answers, x => x.a && x.a.correct, 'Rätt ordning')}`;
    }

    if (q.type === 'map') {
      body = `<div class="q-middle"><div class="media wide"><div id="map" class="map"></div></div></div>
        <div class="card big-answer slim"><small>Rätt svar</small><div>${esc(q.answerLabel || '')}</div></div>
        ${whoList(answers, x => x.a && x.a.correct, 'Rätt')}`;
    }

    app.innerHTML = `
      <div class="q-screen reveal">
        ${header(q)}
        ${body}
        ${q.explanation ? `<div class="card explain">💡 ${esc(q.explanation)}</div>` : ''}
        <div class="host-actions"><button class="btn btn-primary" id="next">${q.practice ? 'Starta quizet ▶' : 'Poängställning ▶'}</button></div>
      </div>`;
    document.getElementById('next').onclick = next;

    if (q.type === 'map') {
      map = makeMap(document.getElementById('map'), q);
      L.circle(q.answer, { radius: q.radiusKm * 1000, color: '#26890c', weight: 3, fillOpacity: 0.2 }).addTo(map);
      const pts = [q.answer];
      answers.filter(x => x.a).forEach(x => {
        L.marker(x.a.value, { icon: pinIcon(x.t.color, x.t.name) }).addTo(map);
        pts.push(x.a.value);
      });
      (q.markers || []).forEach(m => pts.push(m.pos));
      map.fitBounds(pts, { padding: [50, 50] });
    }
    if (answers.some(x => x.a && x.a.correct)) confetti(2500);
  }

  function whoList(answers, isRight, label) {
    const right = answers.filter(isRight);
    return `<div class="card who"><b>${label}:</b> ${right.length ? right.map(x => `<span class="chip" style="background:${x.t.color}">${esc(x.t.name)} +${x.a.points}</span>`).join('') : '<span class="muted">ingen 😅</span>'}</div>`;
  }

  function renderScoreboard() {
    const list = ranking();
    const last = S.qi + 1 >= Q.length;
    app.innerHTML = `
      <div class="q-screen">
        <div class="q-header"><h1>Poängställning</h1></div>
        <div class="scoreboard">${list.map((t, k) => {
          const moved = t.prevRank ? t.prevRank - (k + 1) : 0;
          return `<div class="score-row" style="animation-delay:${k * 80}ms">
            <span class="rank">${k + 1}</span>
            <span class="dot" style="background:${t.color}"></span>
            <span class="name">${esc(t.name)}</span>
            ${moved > 0 ? `<span class="up">▲${moved}</span>` : ''}
            ${t.lastPoints ? `<span class="gain">+${t.lastPoints}</span>` : ''}
            <span class="score">${t.score}</span></div>`;
        }).join('') || '<p class="muted">Inga lag</p>'}</div>
        <div class="host-actions"><button class="btn btn-primary" id="next">${last ? 'Visa vinnarna 🏆' : 'Nästa fråga ▶'}</button></div>
      </div>`;
    document.getElementById('next').onclick = next;
  }

  function renderFinal() {
    const list = ranking();
    const podium = [1, 0, 2].map(k => list[k] ? `
      <div class="podium-col p${k + 1}">
        <div class="podium-name">${esc(list[k].name)}</div>
        <div class="podium-score">${list[k].score} p</div>
        <div class="podium-block">${['🥇', '🥈', '🥉'][k]}</div>
      </div>` : '<div class="podium-col"></div>').join('');
    app.innerHTML = `
      <div class="q-screen final">
        <h1 class="title">🎂 ${esc(QUIZ.subtitle || 'Grattis!')} 🎂</h1>
        <div class="podium">${podium}</div>
        <div class="host-actions"><button class="btn btn-light" id="restart">Nytt quiz</button></div>
      </div>`;
    document.getElementById('restart').onclick = () => {
      if (confirm('Starta ett helt nytt quiz? Poängen nollställs.')) { localStorage.removeItem(SAVE_KEY); location.reload(); }
    };
    confetti(10000);
  }

  // ---------- start ----------
  function renderStart(saved) {
    app.innerHTML = `
      <div class="center-screen"><div class="card big-card">
        <h2>Det finns ett pågående quiz</h2>
        <p>Rum <b>${esc(saved.code)}</b> · ${saved.teams.length} lag · ${saved.phase === 'final' ? 'avslutat' : saved.phase === 'lobby' ? 'i lobbyn' : (questionPos(Q, saved.qi).practice ? 'testfrågan' : 'fråga ' + questionPos(Q, saved.qi).num)}</p>
        <div class="row-buttons">
          <button class="btn btn-primary" id="resume">Fortsätt där vi var</button>
          <button class="btn btn-light" id="fresh">Starta nytt quiz</button>
        </div>
      </div></div>`;
    document.getElementById('resume').onclick = () => resume(saved);
    document.getElementById('fresh').onclick = () => { localStorage.removeItem(SAVE_KEY); openPeer(newCode(), false); };
  }

  function resume(saved) {
    S.qi = saved.qi;
    S.orderShuffle = saved.orderShuffle;
    saved.teams.forEach(t => S.teams.set(t.name.toLowerCase(), { ...t, conn: null }));
    // A question that was running is restarted from scratch.
    if (saved.phase === 'question') {
      openPeer(saved.code, true, () => startQuestion(saved.qi));
    } else {
      S.phase = saved.phase;
      openPeer(saved.code, true);
    }
  }

  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') && document.getElementById('next')) { e.preventDefault(); next(); }
  });

  const saved = loadSaved();
  if (saved && saved.code && saved.teams) renderStart(saved);
  else openPeer(newCode(), false);
})();
