/* 陽だまり学園(これできたよ版) service worker (GitHub Pages 配布版用)
   zip ではこのファイルをリポジトリ直下に sw.js として置く。
   更新が届くよう、ページ本体はネットワーク優先（取れたら最新、ダメならキャッシュ）。 */
"use strict";

var CACHE = "hidamari-cache-v2";
var PRECACHE = [
  "./",
  "./index.html",
  "./assets/manifest.webmanifest",
  "./assets/cat.webp",
  "./assets/apple-touch-icon.png",
  "./assets/favicon-32.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* フォント等はそのまま */

  var isPage = req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith(".webmanifest");

  if (isPage) {
    /* ネットワーク優先：更新があればすぐ届く。オフラインならキャッシュで開く。 */
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match("./index.html");
        });
      })
    );
    return;
  }

  /* 画像・アイコン等：キャッシュ優先＋裏で更新（次回から新しいもの） */
  event.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
