# Catet Woy

Catatan ringan, offline, dan rapi. Satu halaman, tanpa build step.

## Struktur

- `index.html` kerangka halaman
- `css/` gaya (base, components, editor)
- `js/` kode aplikasi (ES module): `utils.js`, `model.js`, `state.js`, `version.js`, `folders.js`, `render.js`, `folder-manager.js`, dan `app.js` (sisanya, dipecah bertahap)
- `manifest.json` dan `icons/` pemasangan sebagai aplikasi (PWA)
- `sw.js` service worker (offline)

## Menjalankan secara lokal

Modul ES tidak jalan jika `index.html` dibuka langsung dari `file://`. Jalankan server lokal:

    python3 -m http.server 8000

lalu buka `http://localhost:8000`.

## Rilis

Setiap berkas di `css/`, `js/`, atau `icons/` yang ditambah, diganti nama, atau diubah (termasuk `manifest.json`): samakan daftar `ASSETS` di `sw.js` dan naikkan `VERSION`. Ubah juga teks `APP_BUILD` di `js/version.js`.
