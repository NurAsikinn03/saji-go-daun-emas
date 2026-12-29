# Saji Go Daun Emas

Buat aplikasi web "SajiGo" dengan slogan "Undang Saja, Kami yang Masak" untuk

pemesanan catering acara. Bahasa Indonesia, harga dalam Rupiah.

LOGIN

- Admin: username admin, password admin123.

- Client: daftar dan masuk dengan email dan password buatannya sendiri

  (minimal 6 karakter), atau tombol "Masuk dengan Google".

- Gunakan autentikasi bawaan Lovable Cloud untuk email dan Google.

- Client hanya melihat pesanannya sendiri dan tidak boleh membuka halaman admin.

HALAMAN CLIENT

1. Menu: kartu paket catering (Nasi Kotak Rapat, Tumpeng Syukuran, Prasmanan

   Keluarga, Snack Box, Paket Ulang Tahun, Ikan Bakar Rame-Rame).

2. Buat Pesanan: paket, tanggal acara, jumlah tamu, alamat, catatan. Total

   dihitung otomatis.

3. Pesanan Saya: daftar pesanan dan statusnya.

HALAMAN ADMIN

1. Dashboard: total pesanan, nilai pesanan, pesanan menunggu, acara terdekat,

   grafik pesanan per bulan.

2. Kelola Pesanan: terima, tolak, dan ubah status (Diterima, Dimasak, Diantar,

   Selesai).

3. Kelola Menu: tambah, ubah, hapus paket.

DATA

Simpan akun, menu, dan pesanan di database Lovable Cloud. Isi data mockup:

6 paket, 10 pesanan, 5 pelanggan.

DESAIN

Elegan bertema daun pisang: hijau tua dan emas, latar hijau sangat muda. Banner

bermotif garis daun, kartu bersudut melengkung dengan garis emas di atas,

ilustrasi makanan di tiap menu. Rapi di HP dan laptop.

ATURAN

Semua tombol berfungsi. Tampilkan pesan jika form kosong atau login salah.

PAKAI BAHASA PROGRAM PY

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://saji-go-daun-emas.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3fe706f1-5b07-42b2-90af-2f29dbab69f1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
