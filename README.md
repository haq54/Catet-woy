# Catet Woy

Catatan ringan, offline, dan rapi. Satu halaman, tanpa build step.

## Struktur

- `index.html` kerangka halaman
- `css/` gaya (base, components, editor)
- `js/` kode aplikasi (ES module)
- `sw.js` service worker (offline)

## Menjalankan secara lokal

Modul ES tidak jalan jika `index.html` dibuka langsung dari `file://`. Jalankan server lokal:

    python3 -m http.server 8000

lalu buka `http://localhost:8000`.

## Rilis

Setiap berkas di `css/` atau `js/` yang ditambah, diganti nama, atau diubah: samakan daftar `ASSETS` di `sw.js` dan naikkan `VERSION`.
