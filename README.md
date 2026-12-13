# Catet Woy

Catatan ringan, offline, dan rapi. Satu halaman, tanpa build step.

## Struktur

- `index.html` kerangka halaman
- `css/` gaya (base, components, editor)
- `js/` kode aplikasi (ES module): `utils`, `model`, `state`, `version`, `nav` (tombol back HP), `folders`, `render`, `plan-editor`, `paste-list`, `editor`, `folder-manager`, dan `app` (sisanya, dipecah bertahap)
- `manifest.json`, `manifest-light.json`, dan `icon-dark-*.png` / `icon-light-*.png`: pemasangan sebagai aplikasi (PWA); ikon mengikuti mode terang/gelap perangkat
- `sw.js` service worker (offline)

## Menjalankan secara lokal

Modul ES tidak jalan jika `index.html` dibuka langsung dari `file://`. Jalankan server lokal:

    python3 -m http.server 8000

lalu buka `http://localhost:8000`.

## Rilis

Setiap berkas di `css/`, `js/`, atau ikon (`icon-*.png`) yang ditambah, diganti nama, atau diubah (termasuk kedua `manifest*.json`): samakan daftar `ASSETS` di `sw.js` dan naikkan `VERSION`. Ubah juga teks `APP_BUILD` di `js/version.js`.
