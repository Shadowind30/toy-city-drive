// Tells the player when a newer build has been published, and loads it on request.
// The build number is the ?v= on the script tags; version.json holds the newest one. Change both together.
(() => {
  const mine = +new URL(document.currentScript.src).searchParams.get('v');
  const $ = id => document.getElementById(id);
  $('build').textContent = 'v' + mine;
  if (location.protocol === 'file:') return;

  let latest = mine, asked = 0;
  async function check() {
    if (Date.now() - asked < 30000) return;
    asked = Date.now();
    try {
      const res = await fetch('version.json?t=' + asked, { cache: 'no-store' });
      if (!res.ok) return;
      latest = +(await res.json()).v;
      $('update').hidden = !(latest > mine);
    } catch {}   // offline: ask again later
  }
  addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  addEventListener('online', check);
  setInterval(check, 5 * 60000);
  check();

  $('updateNow').onclick = async () => {
    $('updateNow').disabled = true;
    // fetch the new page past the browser's saved copy, then reload on to it
    try { await fetch('./', { cache: 'reload' }); } catch {}
    location.replace(location.pathname + '?u=' + latest);
  };
})();
