const CACHE_NAME = "lexflex-offline-v1";

const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./data.js",
  "./scripts/state.js",
  "./scripts/laws-data.js",
  "./scripts/ui-stage.js",
  "./scripts/ui-drawers.js",
  "./scripts/ui-modals.js",
  "./scripts/cases.js",
  "./scripts/app.js",
  "./pp/конституция.js",
  "./pp/апк.js",
  "./pp/занн.js",
  "./pp/зсв.js",
  "./pp/збг.js",
  "./pp/згр.js",
  "./pp/зпп.js",
  "./np/нк.js",
  "./np/нпк.js",
  "./np/змвр.js",
  "./gp/гпк.js",
  "./gp/ззд.js",
  "./gp/зс.js",
  "./gp/кт.js",
  "./gp/ск.js",
  "./gp/тз.js",
  "./практика/кс.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return Promise.all(
        PRECACHE_ASSETS.map(url =>
          cache.add(encodeURI(url)).catch(() => null)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => {
        if (event.request.mode === "navigate") {
          return caches.match("./index.html");
        }
      });
    })
  );
});
