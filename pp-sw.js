// 單詞乒乓 + 親友分享版離線 Service Worker
const CACHE_NAME = "wordpp-plus-share-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./pp-plus.webmanifest",
  "./pp-icon.svg",
  "./words.mp3",
  "./daily-words.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS.map((u) => cache.add(u)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k.startsWith("wordpp-plus-share-")).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // daily-words.json 採網路優先、失敗退回快取
  if (url.pathname.endsWith("/daily-words.json")) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match("./daily-words.json"))
    );
    return;
  }

  // 導覽請求離線退回 index.html
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put("./index.html", copy));
          }
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((hit) => {
      if (hit) return hit;
      return fetch(event.request).then((res) => {
        if (res.ok && (
          url.pathname.endsWith("/") ||
          url.pathname.endsWith("/index.html") ||
          url.pathname.endsWith("/words.mp3") ||
          url.pathname.endsWith("/pp-icon.svg") ||
          url.pathname.endsWith("/pp-plus.webmanifest")
        )) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
        }
        return res;
      });
    })
  );
});
