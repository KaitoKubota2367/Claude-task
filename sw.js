// ホーム画面（ルートのページ）専用。キャッシュするのはルート直下の自分のファイルだけ。
// 他のアプリ（各フォルダ）は、それぞれの service worker が担当するので一切触らない。
// ・他のアプリのフォルダへの通信には応答しない（素通しにする）
// ・古いキャッシュの削除は「home-」で始まる自分のものだけ
const CACHE = 'home-v1';
const FILES = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...FILES.map(f => './' + f)])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('home-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope).pathname;
  const rest = url.pathname.slice(scope.length);
  if (!url.pathname.startsWith(scope) || !(rest === '' || FILES.includes(rest))) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || c.match('./'))))
  );
});
