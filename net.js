// Two devices playing together. A free matchmaking service introduces them by room code;
// after that everything goes straight from one to the other (WebRTC).
const NET = (() => {
  const version = +new URL(document.currentScript.src).searchParams.get('v');
  const PREFIX = 'toy-city-drive-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LENGTH = 5;
  // only ever a direct line: no relay servers in between
  const options = { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } };
  // status: off, opening, waiting (for the other one), joining, on
  // trouble: noRoom, noLink, offline, roomFull, versions, lost
  let peer = null, link = null, status = 'off', code = '', hosting = false, heard = 0, timer = 0;
  const net = { onchange() {}, onopen() {}, onmessage() {}, onclose() {} };

  const clean = text => String(text).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LENGTH);
  const makeCode = () => [...crypto.getRandomValues(new Uint32Array(LENGTH))].map(n => LETTERS[n % LETTERS.length]).join('');

  let library;
  const load = () => library ||= Promise.all(['vendor/peerjs.min.js', 'vendor/qrcode.js'].map(src => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = no; document.head.append(s);
  }))).catch(e => { library = null; throw e; });

  function set(next, trouble = '') { status = next; net.onchange(trouble); }
  function shut() {
    clearTimeout(timer);
    const p = peer, was = link;
    peer = link = null;
    if (p) p.destroy();
    if (was) net.onclose();
  }
  function leave(trouble = '') { shut(); hosting = false; set('off', trouble); }

  function drop(conn) {
    if (conn !== link) return;
    link = null; conn.close(); net.onclose();
    // the room stays open, so that the other one can come back
    if (hosting) set('waiting', 'lost'); else leave('lost');
  }
  function use(conn) {
    let greeted = false;
    const hello = () => conn.send({ t: 'hello', v: version });
    if (!hosting) conn.on('open', hello);   // the host answers once it has let the other one in
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (conn === link) heard = Date.now();
      if (m.t === 'full' && !hosting) return leave('roomFull');
      if (m.t === 'hello' && !greeted) {
        greeted = true;
        if (m.v !== version) { if (hosting) { hello(); net.onchange('versions'); setTimeout(() => conn.close(), 1000); } else leave('versions'); return; }
        if (link && link !== conn) {
          // somebody is here already, unless they have gone quiet
          if (Date.now() - heard < 5000) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 1000); return; }
          const old = link; link = null; old.close(); net.onclose();
        }
        if (hosting) hello();
        clearTimeout(timer);
        link = conn; heard = Date.now();
        set('on'); net.onopen();
      } else if (conn === link && m.t !== 'ping') net.onmessage(m);
    });
    conn.on('close', () => drop(conn));
    conn.on('error', () => drop(conn));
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
      else if (!link) use(p.connect(PREFIX + room, { reliable: true, serialization: 'json' }));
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
    if (!link) return;
    net.send({ t: 'ping' });
    if (Date.now() - heard > 15000) drop(link);
  }, 2000);
  // back from the lock screen: do not count the time spent asleep
  addEventListener('visibilitychange', () => { if (!document.hidden) heard = Date.now(); });
  addEventListener('pagehide', () => { if (peer) peer.destroy(); });

  return Object.defineProperties(net, Object.getOwnPropertyDescriptors({   // keeps the getters live
    LENGTH, clean, leave,
    host: () => open(true, makeCode()),
    join: text => open(false, clean(text)),
    send(m) { if (link && link.open) link.send(m); },
    // a picture of the code for the other device's camera
    qr() {
      const q = qrcode(0, 'M');
      q.addData(location.origin + location.pathname + '?room=' + code); q.make();
      return q.createDataURL(6, 12);
    },
    get status() { return status; }, get code() { return code; }, get hosting() { return hosting; },
    get on() { return !!link; }, get quiet() { return !!link && Date.now() - heard > 5000; },
  }));
})();
