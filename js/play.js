/* Player (team phone) page. */
(function () {
  const app = document.getElementById('app');
  const params = new URLSearchParams(location.search);
  const P = {
    room: (params.get('room') || localStorage.getItem('jq-room') || '').toUpperCase(),
    name: localStorage.getItem('jq-name') || '',
    color: '#46178f', score: 0, joined: false, q: null, qi: -1, endsAt: 0,
  };
  let peer = null, conn = null, timer = null, map = null, retryTimer = null;

  function setColor(c) { P.color = c; document.documentElement.style.setProperty('--team', c); }

  // ---------- networking ----------
  function connect() {
    clearTimeout(retryTimer);
    if (!peer || peer.destroyed) {
      peer = new Peer(peerOptions);
      peer.on('open', () => openConn());
      peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => peer.reconnect(), 1000); });
      peer.on('error', err => {
        console.warn('peer error', err.type, err);
        if (err.type === 'peer-unavailable') {
          if (!P.joined) { renderJoin('Hittar inget quiz med koden ' + P.room + '. Kolla koden!'); return; }
        }
        scheduleRetry();
      });
    } else if (peer.open) openConn();
  }

  function openConn() {
    if (conn) { try { conn.close(); } catch { } }
    conn = peer.connect(PEER_PREFIX + P.room, { reliable: true });
    conn.on('open', () => conn.send({ t: 'join', name: P.name }));
    conn.on('data', onMessage);
    conn.on('close', () => { if (P.joined) { renderStatus('Tappade anslutningen – återansluter…'); scheduleRetry(); } });
    conn.on('error', () => scheduleRetry());
  }

  function scheduleRetry() {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(connect, 2500);
  }

  function sendAnswer(value) {
    if (!conn || !conn.open) { renderStatus('Inte ansluten – försöker igen…'); scheduleRetry(); return; }
    conn.send({ t: 'answer', q: P.qi, value });
    renderStatus('Svar skickat! 🤞', 'Väntar på de andra lagen…');
  }

  function onMessage(msg) {
    switch (msg.t) {
      case 'welcome':
        P.joined = true; P.name = msg.name; P.score = msg.score; setColor(msg.color);
        localStorage.setItem('jq-name', P.name); localStorage.setItem('jq-room', P.room);
        break;
      case 'lobby':
        renderStatus('Ni är med! 🎉', 'Titta på storskärmen – quizet startar snart.'); break;
      case 'question':
        P.qi = msg.q; P.q = msg.data; P.label = msg.label; P.endsAt = Date.now() + msg.remaining;
        renderQuestion(); break;
      case 'answered':
        renderStatus('Svar skickat! 🤞', 'Väntar på de andra lagen…'); break;
      case 'reveal':
        P.score = msg.score; renderReveal(msg); break;
      case 'end':
        P.score = msg.score; renderEnd(msg); break;
    }
  }

  // ---------- rendering ----------
  function destroyMap() { if (map) { map.remove(); map = null; } }

  function topbar() {
    return `<div class="p-top"><span class="p-team">${esc(P.name)}</span>
      ${P.label ? `<span>${esc(P.label)}</span>` : ''}
      <span id="p-timer" class="p-timer"></span><span class="p-score">${P.score} p</span></div>`;
  }

  function show(html) { clearInterval(timer); destroyMap(); app.innerHTML = html; }

  function renderJoin(error) {
    show(`
      <div class="center-screen"><form class="card big-card join-form" id="join">
        <h1>🎂 Jacob-quiz</h1>
        <label>Rumskod<input id="room" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(P.room)}" placeholder="ABCD" required></label>
        <label>Lagnamn<input id="name" maxlength="24" autocomplete="off" value="${esc(P.name)}" placeholder="t.ex. Tårtgänget" required></label>
        ${error ? `<p class="error">${esc(error)}</p>` : ''}
        <button class="btn btn-primary btn-big" type="submit">Gå med!</button>
      </form></div>`);
    document.getElementById('join').onsubmit = e => {
      e.preventDefault();
      P.room = document.getElementById('room').value.trim().toUpperCase();
      P.name = document.getElementById('name').value.trim();
      if (!P.room || !P.name) return;
      P.joined = false;
      renderStatus('Ansluter…');
      connect();
    };
  }

  function renderStatus(title, sub) {
    show(`${P.joined ? topbar() : ''}<div class="center-screen"><div class="card big-card">
      <h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : '<div class="spinner"></div>'}</div></div>`);
  }

  function startTimer() {
    const t = () => {
      const left = Math.max(0, Math.ceil((P.endsAt - Date.now()) / 1000));
      const el = document.getElementById('p-timer');
      if (el) el.textContent = '⏱ ' + left;
      if (left <= 0) { clearInterval(timer); renderStatus('Tiden är ute! ⌛', 'Titta på storskärmen.'); }
    };
    clearInterval(timer); t(); timer = setInterval(t, 250);
  }

  function renderQuestion() {
    const q = P.q;
    let body = '';
    if (q.type === 'quiz' && q.images) body = `${imageGridHtml(q, () => ({ tag: 'button' }))}
        <div class="row-buttons"><button class="btn btn-primary btn-big" id="send" disabled>Tryck på en bild för att sätta nålen</button></div>`;
    else if (q.type === 'quiz') body = `<div class="p-answers">${q.options.map((o, k) => `<button class="answer c${k}" data-v="${k}"><span class="shape">${SHAPES[k]}</span>${esc(o)}</button>`).join('')}</div>`;
    if (q.type === 'truefalse') body = `<div class="p-answers"><button class="answer c1" data-v="1"><span class="shape">${SHAPES[1]}</span>Sant</button><button class="answer c0" data-v="0"><span class="shape">${SHAPES[0]}</span>Falskt</button></div>`;
    if (q.type === 'slider') body = sliderHtml(q);
    if (q.type === 'order') body = `<div class="order-picked" id="picked"></div><div class="p-answers" id="pool"></div>
        <div class="row-buttons"><button class="btn btn-light" id="undo">↩ Ångra</button><button class="btn btn-primary" id="send" disabled>Skicka</button></div>`;
    if (q.type === 'map') body = `<div id="map" class="map p-map"></div><div class="row-buttons"><button class="btn btn-primary btn-big" id="send" disabled>Tryck på kartan för att sätta nålen</button></div>`;

    show(`${topbar()}<div class="p-screen"><h2 class="p-question">${esc(q.text)}</h2>${body}</div>`);
    startTimer();

    if (q.type === 'quiz' && q.images) wirePick();
    else if (q.type === 'quiz') app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => sendAnswer(Number(b.dataset.v)));
    if (q.type === 'truefalse') app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => sendAnswer(b.dataset.v === '1'));
    if (q.type === 'slider') wireSlider(q);
    if (q.type === 'order') wireOrder(q);
    if (q.type === 'map') wireMap(q);
  }

  function sliderHtml(q) {
    return `<div class="card slider-card">
        <div class="slider-value" id="sv"></div>
        <input type="range" id="range" min="${q.min}" max="${q.max}" step="${q.step}">
        <div class="slider-minmax"><span>${esc(fmtValue(q, q.min))}</span><span>${esc(fmtValue(q, q.max))}</span></div>
        <div class="nudge">
          <button class="btn btn-light" data-d="${-q.bigStep}">−${esc(q.unit === 'time' ? q.bigStep + ' min' : q.bigStep)}</button>
          <button class="btn btn-light" data-d="${-q.step}">−${esc(q.unit === 'time' ? q.step + ' min' : q.step)}</button>
          <button class="btn btn-light" data-d="${q.step}">+${esc(q.unit === 'time' ? q.step + ' min' : q.step)}</button>
          <button class="btn btn-light" data-d="${q.bigStep}">+${esc(q.unit === 'time' ? q.bigStep + ' min' : q.bigStep)}</button>
        </div>
      </div>
      <button class="btn btn-primary btn-big" id="send">Skicka svar</button>`;
  }

  function wireSlider(q) {
    const r = document.getElementById('range'), sv = document.getElementById('sv');
    const mid = Math.round((q.min + q.max) / 2 / q.step) * q.step;
    r.value = mid;
    const upd = () => sv.textContent = fmtValue(q, Number(r.value));
    r.oninput = upd; upd();
    app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      r.value = Math.min(q.max, Math.max(q.min, Number(r.value) + Number(b.dataset.d))); upd();
    });
    document.getElementById('send').onclick = () => sendAnswer(Number(r.value));
  }

  function wireOrder(q) {
    const picked = [];
    const draw = () => {
      document.getElementById('picked').innerHTML = q.items.map((_, k) => {
        const it = picked[k] !== undefined ? q.items.find(x => x.i === picked[k]) : null;
        return `<div class="slot ${it ? 'filled' : ''}"><b>${k + 1}.</b> ${it ? esc(it.text) : ''}</div>`;
      }).join('');
      document.getElementById('pool').innerHTML = q.items.map((it, k) => picked.includes(it.i) ? '' :
        `<button class="answer c${k}" data-i="${it.i}"><span class="shape">${SHAPES[k]}</span>${esc(it.text)}</button>`).join('');
      app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { picked.push(Number(b.dataset.i)); draw(); });
      document.getElementById('send').disabled = picked.length !== q.items.length;
    };
    document.getElementById('undo').onclick = () => { picked.pop(); draw(); };
    document.getElementById('send').onclick = () => sendAnswer(picked.slice());
    draw();
  }

  function wireMap(q) {
    let pin = null, pos = null;
    const btn = document.getElementById('send');
    map = makeMap(document.getElementById('map'), q, p => {
      pos = p;
      if (pin) pin.setLatLng(p); else pin = L.marker(p, { icon: pinIcon(P.color) }).addTo(map);
      btn.disabled = false; btn.textContent = 'Skicka svar 📍';
    });
    btn.onclick = () => pos && sendAnswer(pos);
  }

  /** Picture question: tapping a picture drops the team's pin where you tapped. */
  function wirePick() {
    let choice = null;
    const btn = document.getElementById('send');
    app.querySelectorAll('.pick').forEach(tile => tile.onclick = e => {
      app.querySelectorAll('.pick-pin').forEach(p => p.remove());
      app.querySelectorAll('.pick').forEach(t => t.classList.toggle('picked', t === tile));
      const r = tile.getBoundingClientRect();
      tile.insertAdjacentHTML('beforeend', `<span class="pick-pin" style="left:${e.clientX - r.left}px;top:${e.clientY - r.top}px"><span class="pin" style="background:${P.color}"></span></span>`);
      choice = Number(tile.dataset.v);
      btn.disabled = false; btn.textContent = 'Skicka svar 📍';
    });
    btn.onclick = () => choice !== null && sendAnswer(choice);
  }

  function renderReveal(m) {
    const good = m.correct;
    const partial = !good && m.points > 0;
    show(`${topbar()}<div class="center-screen reveal-screen ${good ? 'good' : partial ? 'partial' : 'bad'}">
      <div class="big-icon">${good ? '✅' : partial ? '👌' : m.answered ? '❌' : '⌛'}</div>
      <h1>${good ? 'Rätt!' : partial ? 'Nära!' : m.answered ? 'Fel' : 'Inget svar'}</h1>
      <div class="points">+${m.points}</div>
      <p>Rätt svar: <b>${esc(m.answerText)}</b></p>
      ${m.explanation ? `<p class="explain-text">💡 ${esc(m.explanation)}</p>` : ''}
      ${m.practice ? '<p>🧪 Testfråga – poängen räknas inte. Ju närmare, desto fler poäng!</p>' : `<p>Ni ligger på plats <b>${m.rank}</b> av ${m.of}</p>`}
    </div>`);
    if (good) confetti(2000);
  }

  function renderEnd(m) {
    show(`${topbar()}<div class="center-screen reveal-screen good">
      <div class="big-icon">${['🥇', '🥈', '🥉'][m.rank - 1] || '🎉'}</div>
      <h1>Plats ${m.rank} av ${m.of}</h1>
      <div class="points">${m.score} poäng</div>
      <p>Grattis Jacob! 🎂</p>
    </div>`);
    if (m.rank <= 3) confetti(6000);
  }

  // Auto-rejoin if this phone already joined this room (e.g. after a refresh).
  if (P.room && P.name && localStorage.getItem('jq-room') === P.room) { renderStatus('Återansluter…'); connect(); }
  else renderJoin();
})();
