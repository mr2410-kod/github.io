/* 만세력 도화 서비스 워커 — 첫 방문 뒤에는 인터넷이 없어도 열린다.
   만세력 계산은 전부 index.html 안에서 이뤄지므로 캐시 파일은 몇 개뿐이다. */
const CACHE = 'dohwa-manseryeok-v2';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).catch(function () { })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* 화면 이동과 앱 설정 파일은 네트워크를 먼저, 실패하면 캐시 */
  if (req.mode === 'navigate' || url.pathname.endsWith('/manifest.webmanifest')) {
    e.respondWith(
      fetch(req).then(function (res) {
        const copy = res.clone();
        const key = req.mode === 'navigate' ? './index.html' : req;
        caches.open(CACHE).then(function (c) { c.put(key, copy); });
        return res;
      }).catch(function () {
        return caches.match(req.mode === 'navigate' ? './index.html' : req);
      })
    );
    return;
  }

  /* 나머지는 캐시 먼저, 없으면 받아서 저장 */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
