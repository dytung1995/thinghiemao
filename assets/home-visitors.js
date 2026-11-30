(() => {
  'use strict';

  if (location.hostname !== 'dytung1995.github.io' || !/^\/thinghiemao(?:\/|$)/.test(location.pathname)) return;

  const visits = document.getElementById('home-visits-image');
  const fallback = document.getElementById('home-visits-unavailable');
  visits.addEventListener('load', () => {
    fallback.hidden = true;
    visits.hidden = false;
  });
  visits.addEventListener('error', () => {
    visits.hidden = true;
    fallback.hidden = false;
  });
  const badge = new URL('https://hits.sh/dytung1995.github.io/thinghiemao.svg');
  badge.searchParams.set('label',' ');
  badge.searchParams.set('color','175e79');
  badge.searchParams.set('style','flat-square');
  badge.searchParams.set('v',String(Date.now()));
  visits.src = badge.href;

  const online = document.createElement('iframe');
  online.title = 'Số người đang online do whos.amung.us ước tính';
  // Keep the third-party executable in an opaque-origin document.
  online.setAttribute('sandbox','allow-scripts');
  online.referrerPolicy = 'no-referrer';
  online.srcdoc = `<!doctype html><html lang="vi">
    <meta charset="utf-8"><meta name="referrer" content="no-referrer">
    <style>
      html,body{margin:0;width:100%;height:100%;overflow:hidden}
      body{display:flex;justify-content:flex-end;align-items:center;font:600 11px Arial;color:#174d75}
      #value{max-width:100%} img,iframe{display:block;max-width:100%;max-height:17px}
    </style>
    <div id="value"><script id="_waupresence">
      var _wau = _wau || []; _wau.push(["small","b905d93de074","presence"]);
    </script></div>
    <span id="pending" aria-label="Chưa có số liệu">—</span>
    <script>
      const widget = document.getElementById('value');
      const pending = document.getElementById('pending');
      const update = () => {
        const image = widget.querySelector('img');
        const count = Array.from(widget.querySelectorAll('a,span')).some(el => /^\\d+$/.test(el.textContent.trim()));
        pending.hidden = Boolean(count || (image && image.complete && image.naturalWidth > 1));
      };
      widget.addEventListener('load',update,true);
      widget.addEventListener('error',update,true);
      new MutationObserver(update).observe(widget,{childList:true,subtree:true,characterData:true,attributes:true});
    </script>
    <script async src="https://waust.at/s.js"></script>
  </html>`;
  document.getElementById('home-online-value').replaceChildren(online);
})();
