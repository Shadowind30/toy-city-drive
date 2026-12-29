// Up to four devices playing together. A free matchmaking service introduces them by room code; after that everything
// goes straight between each guest and the host (WebRTC), who passes on to the other guests what one of them says.
// Everybody has a seat: the host is 0, the guests 1 to 3. Whenever two want the same thing, the lower seat gets it.
const NET = (() => {
  const version = +new URL(document.currentScript.src).searchParams.get('v');
  function makeId() { return [...crypto.getRandomValues(new Uint32Array(2))].join('-'); }
  const PREFIX = 'toy-city-drive-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LENGTH = 5, SEATS = 4;
  // only ever a direct line: no relay servers in between
  const options = { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } };
  // status: off, opening, waiting (for the first guest), joining, on
  // trouble: noRoom, noLink, offline, roomFull, versions, lost
  let peer = null, status = 'off', code = '', hosting = false, me = 0, timer = 0;
  // the direct lines by the seat at the other end (a guest has only the one to the host), and when each player was last heard
  const links = new Map(), heard = new Map(), self = makeId();
  // onopen and onclose are told the seat, onmessage the message and the seat it comes from
  const net = { onchange() {}, onopen() {}, onmessage() {}, onclose() {} };

  const clean = text => String(text).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LENGTH);
  const makeCode = () => [...crypto.getRandomValues(new Uint32Array(LENGTH))].map(n => LETTERS[n % LETTERS.length]).join('');

  let library;
  const load = () => library ||= Promise.all(['vendor/peerjs.min.js', 'vendor/qrcode.js'].map(src => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = no; document.head.append(s);
  }))).catch(e => { library = null; throw e; });

  function set(next, trouble = '') { status = next; net.onchange(trouble); }
  function gone(seat) { if (heard.delete(seat)) net.onclose(seat); }
  function shut() {
    clearTimeout(timer);
    const p = peer;
    peer = null; links.clear();
    if (p) p.destroy();
    for (const seat of [...heard.keys()]) gone(seat);
    me = 0;
  }
  function leave(trouble = '') { shut(); hosting = false; set('off', trouble); }

  const post = (conn, m) => { if (conn.open) conn.send(m); };
  const seatOf = conn => { for (const [seat, c] of links) if (c === conn) return seat; return -1; };
  function drop(conn) {
    const seat = seatOf(conn);
    if (seat < 0) return;
    if (!hosting) return leave('lost');
    links.delete(seat); conn.close();
    for (const c of links.values()) post(c, { t: 'out', seat });
    gone(seat);
    // the room stays open, so that they can come back
    set(links.size ? 'on' : 'waiting', 'lost');
  }
  // the host lets somebody in: on a free seat, or on that of someone who has gone quiet
  function seatFor(id) {
    for (const c of [...links.values()]) if (c.player === id) drop(c);
    for (let seat = 1; seat < SEATS; seat++) if (!links.has(seat)) return seat;
    for (const [seat, c] of links) if (Date.now() - heard.get(seat) > 5000) { drop(c); return seat; }
    return -1;
  }
  const isSeat = n => Number.isInteger(n) && n >= 0 && n < SEATS && n !== me;
  function use(conn) {
    let greeted = false;
    if (!hosting) conn.on('open', () => conn.send({ t: 'hello', v: version, id: self }));   // the host answers once it has let the other one in
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (greeted) return hear(conn, m);
      if (m.t === 'full' && !hosting) return leave('roomFull');
      if (m.t !== 'hello') return;
      greeted = true;
      if (m.v !== version) { if (hosting) { conn.send({ t: 'hello', v: version }); net.onchange('versions'); setTimeout(() => conn.close(), 1000); } else leave('versions'); return; }
      if (hosting) {
        conn.player = String(m.id);
        const seat = seatFor(conn.player);
        if (seat < 0) { greeted = false; conn.send({ t: 'full' }); setTimeout(() => conn.close(), 1000); return; }
        conn.send({ t: 'hello', v: version, seat, here: [...links.keys()] });
        for (const c of links.values()) post(c, { t: 'in', seat });
        links.set(seat, conn); heard.set(seat, Date.now());
        set('on'); net.onopen(seat);
      } else {
        if (!isSeat(m.seat) || !m.seat) return leave('noLink');
        clearTimeout(timer);
        links.set(0, conn); me = m.seat;
        const here = [0, ...(Array.isArray(m.here) ? m.here.filter(isSeat) : [])];
        for (const seat of here) heard.set(seat, Date.now());
        set('on'); for (const seat of here) net.onopen(seat);
      }
    });
    conn.on('close', () => drop(conn));
    conn.on('error', () => drop(conn));
  }
  function hear(conn, m) {
    let from = seatOf(conn);
    if (from < 0) return;
    heard.set(from, Date.now());
    if (hosting) {
      if (!m.o) for (const [seat, c] of links) if (seat !== from) post(c, { ...m, f: from });
    } else if (m.t === 'in') {
      if (isSeat(m.seat) && !heard.has(m.seat)) { heard.set(m.seat, Date.now()); net.onchange(''); net.onopen(m.seat); }
      return;
    } else if (m.t === 'out') { if (m.seat) { gone(m.seat); net.onchange(''); } return; }
    else if (m.f !== undefined) {
      if (!heard.has(m.f)) return;
      from = m.f; heard.set(from, Date.now());
    }
    if (m.t !== 'ping') net.onmessage(m, from);
  }

  async function open(asHost, room) {
    shut();
    hosting = asHost; code = room; set(asHost ? 'opening' : 'joining');
    try { await load(); } catch { return leave('offline'); }
    if (code !== room || hosting !== asHost || peer || status === 'off') return;   // changed their mind meanwhile
    const p = peer = asHost ? new Peer(PREFIX + room, options) : new Peer(options);
    timer = setTimeout(() => { if (p === peer) leave(asHost ? 'offline' : 'noLink'); }, 20000);
    p.on('open', () => {
      if (p !== peer) return;
      if (asHost) { clearTimeout(timer); if (status === 'opening') set('waiting'); }
      else if (!links.size) use(p.connect(PREFIX + room, { reliable: true, serialization: 'json' }));
    });
    if (asHost) p.on('connection', use);
    p.on('disconnected', () => {   // from the matchmaking only; needed again if somebody has to come back
      if (asHost) setTimeout(() => { if (p === peer && p.disconnected && !p.destroyed) p.reconnect(); }, 3000);
    });
    p.on('error', e => {
      if (p !== peer) return;
      if (e.type === 'unavailable-id' && status === 'opening') return open(true, makeCode());
      if (e.type === 'peer-unavailable') return leave('noRoom');
      if (status === 'opening' || status === 'joining') leave(e.type === 'webrtc' ? 'noLink' : 'offline');
    });
  }

  setInterval(() => {
    net.send({ t: 'ping' });
    for (const [seat, c] of [...links]) if (Date.now() - heard.get(seat) > 15000) drop(c);
  }, 2000);
  // back from the lock screen: do not count the time spent asleep
  addEventListener('visibilitychange', () => { if (!document.hidden) for (const seat of heard.keys()) heard.set(seat, Date.now()); });
  addEventListener('pagehide', () => { if (peer) peer.destroy(); });

  return Object.defineProperties(net, Object.getOwnPropertyDescriptors({   // keeps the getters live
    LENGTH, SEATS, clean, leave,
    host: () => open(true, makeCode()),
    join: text => open(false, clean(text)),
    // to everybody; or, with a seat, to that one only: the host to any guest, a guest to the host
    send(m, seat) { for (const [n, c] of links) if (seat === undefined || seat === n) post(c, seat === undefined ? m : { ...m, o: 1 }); },
    quietOf: seat => heard.has(seat) && Date.now() - heard.get(seat) > 5000,
    // a picture of the code for the other device's camera
    qr() {
      const q = qrcode(0, 'M');
      q.addData(location.origin + location.pathname + '?room=' + code); q.make();
      return q.createDataURL(6, 12);
    },
    get status() { return status; }, get code() { return code; }, get hosting() { return hosting; },
    get on() { return heard.size > 0; }, get me() { return me; }, get players() { return heard.size + 1; },
  }));
})();
