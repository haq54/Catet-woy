/* Catet Woy service worker.
   Naikkan VERSION setiap kali ada berkas yang berubah, dan samakan daftar ASSETS
   dengan isi folder css/ dan js/. */
var VERSION='v11';
var CACHE='catet-woy-'+VERSION;
var ASSETS=[
  './',
  './index.html',
  './manifest.json',
  './manifest-light.json',
  './icon-dark-180.png',
  './icon-dark-192.png',
  './icon-dark-512.png',
  './icon-light-180.png',
  './icon-light-192.png',
  './icon-light-512.png',
  './css/base.css',
  './css/components.css',
  './css/editor.css',
  './js/app.js',
  './js/nav.js',
  './js/exit-prompt.js',
  './js/render.js',
  './js/folders.js',
  './js/plan-editor.js',
  './js/paste-list.js',
  './js/editor.js',
  './js/folder-manager.js',
  './js/state.js',
  './js/model.js',
  './js/utils.js',
  './js/version.js'
];

self.addEventListener('install',function(e){
  /* Satu berkas gagal tidak boleh membatalkan seluruh pemasangan. */
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(ASSETS.map(function(u){
      return c.add(new Request(u,{cache:'reload'})).catch(function(){});
    }));
  }));
  self.skipWaiting();
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(k){
    return Promise.all(k.filter(function(x){return x!==CACHE}).map(function(x){return caches.delete(x)}));
  }));
  self.clients.claim();
});

/* Network-first: selalu ambil versi terbaru, jatuh ke cache saat offline. */
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET')return;
  var url=new URL(req.url);
  if(url.origin!==location.origin)return;
  e.respondWith(fetch(req).then(function(r){
    /* Simpan hanya jawaban sukses; jawaban galat tidak boleh menimpa cache yang baik. */
    if(r&&r.ok){var cp=r.clone();caches.open(CACHE).then(function(c){c.put(req,cp)})}
    return r;
  }).catch(function(){
    return caches.match(req).then(function(m){
      return m||(req.mode==='navigate'?caches.match('./index.html'):Response.error());
    });
  }));
});
