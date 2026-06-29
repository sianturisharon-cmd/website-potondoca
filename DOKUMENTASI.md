# Potondoca Elite — Dokumentasi Lengkap

Sistem manajemen kafe berbasis web dengan tiga role: **Owner**, **Kasir**, dan **Customer**. Fitur utama meliputi manajemen menu, pesanan real-time via WebSocket, pembayaran QRIS (Midtrans), stok bahan baku, laporan penjualan, dan sistem promo/voucher.

---

## Daftar Isi

1. [Tech Stack](#1-tech-stack)
2. [Prasyarat](#2-prasyarat)
3. [Setup Awal](#3-setup-awal)
4. [Konfigurasi Environment](#4-konfigurasi-environment)
5. [Setup Midtrans](#5-setup-midtrans)
6. [Setup Fonnte (OTP WhatsApp)](#6-setup-fonnte-otp-whatsapp)
7. [Setup Database](#7-setup-database)
8. [Menjalankan Aplikasi](#8-menjalankan-aplikasi)
9. [Akun Default (Seed)](#9-akun-default-seed)
10. [Fitur Lengkap per Role](#10-fitur-lengkap-per-role)
11. [Alur Aplikasi](#11-alur-aplikasi)
12. [Sistem Promo](#12-sistem-promo)

---

## 1. Tech Stack

| Bagian | Teknologi |
|---|---|
| Runtime | Bun |
| Backend | Express 5 + TypeScript |
| Database | MySQL + Prisma ORM |
| Frontend | Vite + React + TypeScript |
| Styling | Tailwind CSS v4 + Base UI |
| State & Data | TanStack Query + Zustand |
| Routing | TanStack Router |
| Real-time | WebSocket (ws) |
| Payment | Midtrans (QRIS via Snap.js) |
| OTP Login | Fonnte (WhatsApp) |

---

## 2. Prasyarat

Pastikan sudah terinstall:

- **Bun** v1.0+ → [bun.sh](https://bun.sh)
- **MySQL** 8.0+ (lokal atau cloud, misal PlanetScale / Aiven)
- **Akun Midtrans Sandbox** → [sandbox.midtrans.com](https://sandbox.midtrans.com)
- **Akun Fonnte** → [fonnte.com](https://fonnte.com)

---

## 3. Setup Awal

```bash
# 1. Clone repository
git clone <url-repo>
cd potondoca-elite

# 2. Install semua dependencies (backend + frontend sekaligus)
bun install
```

---

## 4. Konfigurasi Environment

### Backend — `backend/.env`

Buat file `backend/.env` berdasarkan template berikut:

```env
# Server
PORT=5000
NODE_ENV=development

# Database MySQL
DATABASE_URL="mysql://root:password@localhost:3306/potondoca_elite"

# JWT — ganti dengan string random yang panjang dan aman
JWT_ACCESS_SECRET=ganti_dengan_secret_acak_panjang
JWT_REFRESH_SECRET=ganti_dengan_secret_acak_lain
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

# Fonnte (OTP WhatsApp)
FONNTE_API_KEY=isi_dari_dashboard_fonnte
OTP_EXPIRES_MINUTES=5

# Midtrans
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxxxxxxxxxx
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxxxxxxxxxx
MIDTRANS_IS_PRODUCTION=false

# URL Frontend (untuk CORS)
CLIENT_URL=http://localhost:5173
```

> **Tips JWT Secret:** Generate dengan perintah:
> ```bash
> node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
> ```

### Frontend — `frontend/.env`

Buat file `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_WS_URL=ws://localhost:5000
VITE_MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxxxxxxxxxx
```

> `VITE_MIDTRANS_CLIENT_KEY` harus sama dengan `MIDTRANS_CLIENT_KEY` di backend.

---

## 5. Setup Midtrans

### A. Buat Akun Sandbox

1. Buka [https://sandbox.midtrans.com](https://sandbox.midtrans.com) dan daftar akun
2. Masuk ke **Dashboard Sandbox** → **Settings → Access Keys**
3. Salin:
   - **Server Key** → isi ke `MIDTRANS_SERVER_KEY`
   - **Client Key** → isi ke `MIDTRANS_CLIENT_KEY` dan `VITE_MIDTRANS_CLIENT_KEY`

### B. Aktifkan QRIS di Sandbox

1. Di Dashboard Midtrans Sandbox → **Settings → Payment Methods**
2. Pastikan **QRIS / GoPay** dalam status aktif
3. Jika belum aktif, hubungi support Midtrans atau gunakan akun yang sudah aktif

### C. Setup Webhook (Opsional untuk Localhost)

Karena Midtrans tidak bisa kirim webhook ke `localhost`, ada dua opsi:

**Opsi 1 — Tanpa webhook (sudah didukung):**
Gunakan tombol **sinkronisasi manual** yang tersedia di halaman kasir. Klik badge **"Menunggu QRIS"** di kartu pesanan → status otomatis sync dari Midtrans.

**Opsi 2 — Dengan ngrok (untuk testing webhook):**
```bash
# Install ngrok dan jalankan
ngrok http 5000

# Salin URL ngrok, misalnya: https://abc123.ngrok.io
# Masuk ke Midtrans Sandbox → Settings → Configuration
# Isi Notification URL: https://abc123.ngrok.io/api/v1/payments/webhook
```

### D. Testing Pembayaran QRIS

1. Customer klik **"Bayar Sekarang"** → Snap popup terbuka
2. Catat/copy **URL QRIS** yang muncul di halaman pesanan (panel "URL QRIS untuk Payment Simulator")
3. Buka **Midtrans Payment Simulator**: [https://simulator.sandbox.midtrans.com/qris/index](https://simulator.sandbox.midtrans.com/qris/index)
4. Paste URL QRIS → klik **"Bayar"**
5. Di halaman kasir, klik badge **"Menunggu QRIS"** untuk sync status

---

## 6. Setup Fonnte (OTP WhatsApp)

Fonnte digunakan untuk login Customer via OTP yang dikirim ke WhatsApp.

### A. Daftar & Dapatkan API Key

1. Buka [https://fonnte.com](https://fonnte.com) dan daftar akun
2. Masuk ke **Dashboard** → **API Key**
3. Salin API Key → isi ke `FONNTE_API_KEY` di `backend/.env`

### B. Hubungkan WhatsApp

1. Di Dashboard Fonnte → **Device** → **Tambah Device**
2. Scan QR Code dengan WhatsApp yang akan digunakan sebagai pengirim OTP
3. Pastikan status device **"Connected"**

### C. Catatan Penting

- Nomor WhatsApp yang terhubung di Fonnte akan menjadi pengirim OTP
- Pastikan nomor tersebut aktif dan tidak logout dari Fonnte
- Customer wajib punya nomor WhatsApp yang aktif untuk bisa login

---

## 7. Setup Database

### A. Buat Database MySQL

```sql
-- Jalankan di MySQL client
CREATE DATABASE potondoca_elite CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Atau bisa langsung set di `DATABASE_URL` dan biarkan Prisma yang buat tabelnya.

### B. Jalankan Migrasi

```bash
cd backend

# Generate Prisma client
bun run db:generate

# Jalankan migrasi (buat semua tabel)
bun run db:migrate
```

### C. Isi Data Awal (Seed)

```bash
# Dari folder backend
bun run db:seed
```

Seed akan mengisi:
- **2 akun staff** (Owner + Kasir) — lihat [Akun Default](#9-akun-default-seed)
- **6 kategori menu**: Kopi, Non-Kopi, Minuman Dingin, Makanan Berat, Snack, Dessert
- **41 item menu** lengkap dengan deskripsi, harga, dan varian ukuran
- **10 meja** dengan nomor 1–10
- **34 bahan baku** lengkap dengan stok awal
- **7 promo contoh** — berbagai tipe, scope, dan kondisi (lihat [Sistem Promo](#12-sistem-promo))

### D. Prisma Studio (Opsional)

Untuk melihat dan edit data langsung via UI:

```bash
bun run db:studio
# Buka http://localhost:5555
```

---

## 8. Menjalankan Aplikasi

### Development (Backend + Frontend sekaligus)

```bash
# Dari root folder
bun run dev
```

Ini menjalankan backend (port 5000) dan frontend (port 5173) secara bersamaan.

### Terpisah

```bash
# Backend saja
bun run dev:backend

# Frontend saja
bun run dev:frontend
```

### URL Akses

| Halaman | URL |
|---|---|
| Frontend (Customer/Kasir/Owner) | http://localhost:5173 |
| Backend API | http://localhost:5000/api/v1 |
| Prisma Studio | http://localhost:5555 |

---

## 9. Akun Default (Seed)

Setelah `db:seed`, akun berikut langsung bisa dipakai:

| Role | Username | Password | Nomor HP |
|---|---|---|---|
| Owner | `owner` | `owner123` | 08100000001 |
| Kasir | `kasir1` | `kasir123` | 08100000002 |

> **Customer** tidak punya username/password. Login menggunakan nomor HP → OTP dikirim via WhatsApp.

---

## 10. Fitur Lengkap per Role

### Customer

| Fitur | Keterangan |
|---|---|
| Login via OTP WhatsApp | Masukkan nomor HP → terima OTP di WA → masuk |
| Lihat menu | Browse semua menu dengan kategori, harga, varian ukuran |
| Keranjang belanja | Tambah/hapus item, atur jumlah dan catatan per item |
| Auto-apply promo | Saat buka halaman keranjang, promo terbaik langsung diterapkan otomatis |
| Kode promo manual | Masukkan kode promo jika ada → klik "Terapkan" |
| Lihat daftar promo | Halaman khusus promo aktif dengan tampilan kartu voucher |
| Pilih meja | Pilih meja yang tersedia atau takeaway sebelum checkout |
| Buat pesanan | Checkout dari keranjang → pesanan terkirim ke kasir |
| Bayar via QRIS | Tap "Bayar Sekarang" → Snap popup → scan QRIS |
| Cek status pembayaran | Tombol refresh untuk sync status dari Midtrans |
| Bayar ulang | Jika pembayaran kadaluarsa, bisa buat token baru dan bayar lagi |
| Lacak status pesanan | Progress bar: Menunggu → Diproses → Siap → Selesai |
| Real-time update | Status pesanan update otomatis tanpa refresh halaman |

### Kasir

| Fitur | Keterangan |
|---|---|
| Login via username & password | |
| Lihat semua pesanan masuk | Filter per status, update real-time via WebSocket |
| Input pesanan manual | Buat pesanan untuk customer offline (takeaway atau meja) |
| Pilih promo saat input manual | Dropdown promo aktif → diskon otomatis terhitung |
| Update status pesanan | DITERIMA → SIAP → SELESAI |
| Batalkan pesanan | Khusus pesanan status MENUNGGU |
| Lihat detail pesanan | Item, harga, diskon promo, catatan, nomor meja |
| Sync status pembayaran | Klik badge "Menunggu QRIS" untuk cek ke Midtrans |
| Lihat URL QRIS | Klik badge ungu "URL QRIS" untuk copy URL payment simulator |
| Kelola stok | Tambah/kurangi stok bahan baku, lihat riwayat perubahan |
| Lihat notifikasi pesanan baru | Muncul otomatis saat ada order masuk dari customer |

### Owner

| Fitur | Keterangan |
|---|---|
| Login via username & password | |
| Dashboard ringkasan | Total pendapatan hari ini, pesanan aktif, menu terlaris |
| Kelola menu | Tambah, edit, hapus menu; upload foto; atur ketersediaan |
| Kelola varian menu | Tambah varian ukuran (Regular/Large/dst.) dengan harga berbeda |
| Kelola kategori | Atur kategori untuk menu |
| Kelola meja | Tambah, hapus, lihat status meja (tersedia/terisi) |
| Kelola pesanan | Lihat semua pesanan, update status seperti kasir |
| Sync pembayaran | Force-sync status pembayaran dari Midtrans |
| Kelola akun staff | Tambah/edit/nonaktifkan akun Owner dan Kasir |
| **Kelola promo** | Buat, edit, hapus promo dengan berbagai kondisi |
| Laporan penjualan | Grafik pendapatan harian/mingguan, rekap per menu |

---

## 11. Alur Aplikasi

### A. Alur Customer (Order via App)

```
1. Buka aplikasi → Login dengan nomor HP
   └── OTP dikirim via WhatsApp (Fonnte)
   └── Masukkan OTP → berhasil masuk

2. Halaman Menu
   └── Browse menu per kategori
   └── Pilih item + varian (Regular/Large/dst.)
   └── Tambah ke keranjang

3. Halaman Keranjang
   └── Promo terbaik otomatis dicari & diterapkan saat halaman dibuka
   └── Jika punya kode promo, masukkan kode → klik "Terapkan"
   └── Diskon ditampilkan di ringkasan harga
   └── Review item, ubah jumlah, tambah catatan
   └── Pilih meja yang tersedia
   └── Klik "Pesan Sekarang"

4. Pesanan dibuat → status MENUNGGU
   └── Kasir mendapat notifikasi real-time
   └── Customer diarahkan ke halaman Pesanan Saya

5. Halaman Pesanan Saya
   └── Klik "Bayar Sekarang"
   └── Snap popup terbuka → tampil QR QRIS
   └── URL QRIS muncul di panel bawah (untuk copy ke simulator)
   └── Customer scan QRIS dengan e-wallet / simulator

6. Setelah pembayaran
   └── Status payment berubah MENUNGGU → DIKONFIRMASI
   └── Status pesanan otomatis berubah MENUNGGU → DITERIMA
   └── Kasir mendapat notifikasi konfirmasi pembayaran
   └── Customer melihat progress bar update ke "Diproses"

7. Kasir update status → SIAP
   └── Customer mendapat notifikasi real-time "Pesanan Siap"

8. Kasir serahkan pesanan → SELESAI
   └── Meja otomatis kembali status TERSEDIA
```

### B. Alur Kasir (Order Manual)

```
1. Login → Halaman Pesanan Masuk

2. Input Pesanan Manual (untuk customer langsung di kafe)
   └── Klik "Input Pesanan"
   └── Isi nama customer
   └── Pilih meja (opsional — bisa takeaway)
   └── Pilih menu + jumlah
   └── Klik "Buat Pesanan"
   └── Pembayaran langsung tunai (tidak pakai QRIS)

3. Terima pesanan dari customer app
   └── Notifikasi muncul otomatis
   └── Pesanan APP sudah auto-DITERIMA saat payment dikonfirmasi
   └── Pesanan MANUAL perlu diklik "Terima Pesanan" secara manual

4. Update status
   └── DITERIMA → klik "Tandai Siap" saat pesanan selesai dibuat
   └── SIAP → klik "Selesai & Diserahkan" saat diserahkan ke customer

5. Cek pembayaran QRIS (jika tanpa webhook)
   └── Klik badge amber "Menunggu QRIS" → sync otomatis dari Midtrans
   └── Klik badge ungu "URL QRIS" → copy URL untuk payment simulator
```

### C. Alur Owner

```
1. Login → Dashboard
   └── Lihat ringkasan: pendapatan hari ini, pesanan aktif

2. Kelola Menu
   └── Tambah menu baru dengan foto, kategori, harga dasar
   └── Tambah varian (Regular/Large) dengan harga masing-masing
   └── Toggle ketersediaan menu (on/off)

3. Kelola Meja
   └── Tambah meja dengan nomor unik
   └── Lihat status tiap meja (Tersedia / Terisi)

4. Kelola Akun
   └── Tambah akun kasir baru
   └── Nonaktifkan akun yang tidak diperlukan

5. Laporan
   └── Lihat grafik pendapatan
   └── Rekap pesanan per hari/periode
```

### D. Alur Status Pesanan

```
MENUNGGU
  │
  ├── [APP] Saat payment DIKONFIRMASI → otomatis DITERIMA
  │
  ├── [MANUAL] Kasir klik "Terima Pesanan" → DITERIMA
  │
  └── Kasir klik "Batalkan" → DIBATALKAN

DITERIMA
  │
  └── Kasir klik "Tandai Siap" → SIAP

SIAP
  │
  └── Kasir klik "Selesai & Diserahkan" → SELESAI ✓
```

### E. Alur Status Pembayaran

```
[Belum Bayar]
  └── Customer klik "Bayar Sekarang"
  └── Backend buat Snap Token + ambil QRIS URL

MENUNGGU
  ├── Customer scan QRIS & bayar
  ├── Midtrans settlement → webhook atau sync manual
  └── DIKONFIRMASI → pesanan auto-DITERIMA

DITOLAK / Kadaluarsa
  └── Customer klik "Coba Bayar Lagi" → token baru dibuat
```

---

## Catatan Tambahan

### Real-time WebSocket

Aplikasi menggunakan WebSocket untuk update otomatis tanpa refresh:

| Event | Siapa yang terima |
|---|---|
| `ORDER_CREATED` | Semua kasir |
| `ORDER_STATUS_UPDATED` | Kasir + customer pemilik pesanan |
| `PAYMENT_CONFIRMED` | Kasir + customer pemilik pesanan |
| `TABLE_STATUS_UPDATED` | Semua (update status meja) |

### Struktur Folder

```
potondoca-elite/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma    # Definisi database
│   │   ├── seed.ts          # Data awal
│   │   └── migrations/      # Riwayat migrasi
│   └── src/
│       ├── config/          # Prisma, Midtrans config
│       ├── controllers/     # Handler HTTP request
│       ├── services/        # Business logic
│       ├── repositories/    # Query database
│       ├── routes/          # Definisi endpoint API
│       ├── middlewares/     # Auth, error handler
│       └── websocket/       # WebSocket server
└── frontend/
    └── src/
        ├── api/             # Fungsi pemanggil API
        ├── components/      # Komponen reusable
        ├── hooks/           # Custom React hooks
        ├── pages/
        │   ├── auth/        # Login, OTP
        │   ├── owner/       # Halaman Owner
        │   ├── kasir/       # Halaman Kasir
        │   └── customer/    # Halaman Customer
        ├── stores/          # Zustand state (auth, cart)
        └── lib/             # Utils, axios instance, WS client
```

### API Endpoint Utama

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/auth/login` | Publik | Login staff (username+password) |
| POST | `/auth/request-otp` | Publik | Minta OTP WhatsApp |
| POST | `/auth/verify-otp` | Publik | Verifikasi OTP customer |
| GET | `/menus` | Publik | Ambil semua menu |
| POST | `/orders` | Customer | Buat pesanan dari app |
| POST | `/orders/manual` | Kasir | Buat pesanan manual |
| PATCH | `/orders/:id/status` | Kasir/Owner | Update status pesanan |
| POST | `/payments/orders/:id/snap-token` | Customer | Buat Snap Token QRIS |
| GET | `/payments/orders/:id/check-status` | Customer | Cek status bayar milik sendiri |
| POST | `/payments/orders/:id/sync` | Kasir/Owner | Force-sync status dari Midtrans |
| GET | `/payments/orders/:id/qris-info` | Semua | Ambil URL QRIS dari Snap |
| POST | `/payments/webhook` | Midtrans | Callback notifikasi pembayaran |
| GET | `/reports/summary` | Owner | Ringkasan laporan penjualan |
| GET | `/promos` | Owner | Semua promo (termasuk nonaktif) |
| GET | `/promos/active` | Publik | Promo aktif yang berlaku sekarang |
| POST | `/promos` | Owner | Buat promo baru |
| PUT | `/promos/:id` | Owner | Edit promo |
| DELETE | `/promos/:id` | Owner | Hapus promo |
| POST | `/promos/validate` | Customer | Validasi promo (auto atau kode) |
| POST | `/promos/:id/validate-kasir` | Kasir/Owner | Validasi promo untuk order manual |

---

## 12. Sistem Promo

### Konsep Dasar

Sistem promo mendukung dua cara penerapan dan tiga cakupan menu:

**Cara Penerapan:**

| Jenis | Cara Kerja |
|---|---|
| **Otomatis** (tanpa kode) | Promo langsung diterapkan saat customer membuka halaman keranjang. Sistem mencari promo terbaik yang memenuhi syarat dan menerapkannya tanpa input apapun dari customer. |
| **Kode Promo** | Customer harus memasukkan kode (contoh: `HEMAT15K`) di halaman keranjang dan klik "Terapkan". |

> Catatan: Setiap pesanan hanya bisa menggunakan **satu promo**.

---

**Tipe Diskon:**

| Tipe | Keterangan | Contoh |
|---|---|---|
| `PERCENTAGE` | Diskon persentase dari total order | 15% off → pesanan Rp 100.000 jadi Rp 85.000 |
| `FIXED_AMOUNT` | Potongan nominal tetap | Rp 15.000 off → pesanan Rp 100.000 jadi Rp 85.000 |

---

**Cakupan (Scope):**

| Scope | Keterangan |
|---|---|
| `ALL` | Berlaku untuk semua item di keranjang |
| `CATEGORY` | Hanya berlaku untuk item dari kategori tertentu (misal: hanya menu Kopi) |
| `MENU` | Hanya berlaku untuk satu menu tertentu (misal: hanya Affogato) |

Jika scope `CATEGORY` atau `MENU` dipilih, hanya harga item yang masuk scope yang dihitung untuk diskon.

---

### Kondisi Tambahan

Saat membuat promo, owner bisa menambahkan kondisi opsional:

| Kondisi | Keterangan |
|---|---|
| Min. Order | Promo hanya berlaku jika total order ≥ nilai minimum |
| Maks. Diskon | Batas atas potongan (untuk tipe PERCENTAGE) |
| Nama Berawalan | Hanya untuk customer dengan nama berawalan huruf tertentu (pisahkan dengan koma, misal: `A,B`) |
| Hari Berlaku | Pilih hari dalam seminggu (contoh: hanya Sabtu & Minggu) |
| Jam Berlaku | Promo aktif hanya dalam rentang jam tertentu (format HH:MM) |
| Periode | Tanggal mulai dan berakhir promo |
| Total Kuota | Batas total penggunaan promo |
| Kuota per Pelanggan | Batas penggunaan per nomor HP customer |

---

### Cara Membuat Promo (Owner)

1. Login sebagai Owner → klik menu **Promo** di sidebar kiri
2. Klik tombol **"Tambah Promo"** (kanan atas)
3. Panel form terbuka dari kanan. Isi setiap seksi:

**Seksi 1 — Info Promo**
- **Nama Promo** *(wajib)* — nama yang tampil ke customer
- **Deskripsi** *(opsional)* — syarat & ketentuan singkat
- **Kode Promo** *(opsional)* — kosongkan jika ingin otomatis diterapkan; isi dengan kode unik jika butuh kode (min. 3 karakter, maks. 30)
- **Status** — toggle untuk aktif/nonaktif promo

**Seksi 2 — Besaran Diskon**
- Pilih tipe: **Persentase (%)** atau **Nominal (Rp)**
- Masukkan nilai diskon
- Isi **Min. Order** jika ada syarat minimum belanja
- Isi **Maks. Diskon** jika tipe Persentase (batas atas potongan)

**Seksi 3 — Berlaku Untuk**
- Pilih salah satu: **Semua Menu**, **Per Kategori**, atau **Per Menu**
- Jika Per Kategori: pilih kategori dari dropdown
- Jika Per Menu: pilih menu dari dropdown

**Seksi 4 — Kondisi Khusus** *(semua opsional)*
- **Nama Berawalan** — huruf awal nama customer yang mendapat promo (contoh: `A,B`)
- **Hari Berlaku** — klik chip hari (Min/Sen/Sel/dst.) untuk memilih
- **Jam Berlaku** — isi jam mulai dan jam akhir (format 24 jam, contoh: `11:00` s/d `14:00`)

**Seksi 5 — Periode & Kuota**
- **Tanggal Mulai** dan **Tanggal Berakhir** *(wajib)*
- **Total Kuota** — batas total pemakaian (kosongkan = tidak terbatas)
- **Kuota per Pelanggan** — batas per nomor HP (kosongkan = tidak terbatas)

4. Klik **"Buat Promo"** → promo langsung aktif

---

### Cara Mengedit / Menghapus Promo

- Di tabel promo, klik ikon **pensil** untuk edit
- Klik ikon **tempat sampah** untuk hapus (muncul konfirmasi)
- Promo bisa dinonaktifkan sementara via toggle Status di form edit tanpa harus menghapusnya

---

### Cara Menggunakan Promo (Customer)

**A. Promo Otomatis**

Promo otomatis adalah promo yang tidak memiliki kode (dibuat owner tanpa mengisi kolom "Kode Promo").

1. Tambahkan menu ke keranjang seperti biasa
2. Buka halaman **Keranjang**
3. Sistem otomatis memeriksa promo yang sesuai dengan isi keranjang, waktu sekarang, dan nama customer
4. Jika ditemukan, promo langsung muncul di bagian "Kode Promo" dengan badge **⚡ Auto**
5. Diskon terlihat di ringkasan harga sebelum checkout

> Jika ada beberapa promo otomatis yang berlaku, sistem memilih yang memberikan **nilai diskon terbesar**.

**B. Kode Promo**

1. Tambahkan menu ke keranjang
2. Buka halaman **Keranjang**
3. Di bagian "Kode Promo", ketikkan kode (contoh: `HEMAT15K`)
4. Klik tombol **"Terapkan"**
5. Sistem memvalidasi: cek apakah kode valid, belum kadaluarsa, kuota belum habis, dan memenuhi syarat (min. order, hari, jam, dll.)
6. Jika valid: diskon langsung ditampilkan
7. Jika tidak valid: muncul pesan error yang menjelaskan alasan

**C. Membatalkan Promo**

- Klik ikon **×** di sebelah kanan nama promo yang sudah diterapkan
- Promo dihapus dan harga kembali ke total normal
- Promo otomatis tidak akan re-apply kecuali isi keranjang berubah

---

### Cara Menggunakan Promo (Kasir — Order Manual)

1. Buka halaman **Input Pesanan**
2. Tambahkan item ke keranjang
3. Di panel kanan bawah, muncul dropdown **"Pilih Promo"**
4. Pilih promo dari daftar promo aktif
5. Sistem langsung menghitung diskon berdasarkan isi keranjang
6. Total harga yang ditagih ke customer sudah dikurangi diskon
7. Promo yang dipilih kasir tidak memerlukan kode — kasir bisa memilih promo apapun yang aktif

> Promo untuk order kasir tidak dibatasi per-customer — kasir bebas memilih promo mana yang akan digunakan.

---

### Contoh Promo Bawaan (dari Seed)

| Nama | Tipe | Nilai | Kode | Kondisi |
|---|---|---|---|---|
| Happy Hour Siang | % | 15% | — (otomatis) | Jam 11:00–14:00, maks. Rp 30.000 |
| Hemat 15 Ribu | Nominal | Rp 15.000 | `HEMAT15K` | Min. order Rp 75.000, 1x per pelanggan |
| Diskon Kopi 10% | % | 10% | `KOPI10` | Kategori Kopi saja, maks. Rp 20.000 |
| Weekend Vibes | % | 20% | — (otomatis) | Sabtu & Minggu, maks. Rp 50.000 |
| Sweet Hour | % | 10% | — (otomatis) | Kategori Dessert, jam 15:00–18:00 |
| Promo Member A–B | % | 5% | — (otomatis) | Nama customer berawalan A atau B |
| Special Affogato | Nominal | Rp 5.000 | — (otomatis) | Hanya menu Affogato, kuota 100x |

---

### Aturan Validasi Promo

Saat promo divalidasi (baik otomatis maupun kode), sistem memeriksa secara berurutan:

1. Promo masih aktif (`isActive = true`)
2. Sekarang berada dalam rentang `startDate` – `endDate`
3. Jika ada `dayOfWeek`: hari ini termasuk dalam daftar
4. Jika ada `timeStart`/`timeEnd`: jam sekarang dalam rentang tersebut
5. Jika ada `minOrder`: total harga item ≥ minimum
6. Jika scope `CATEGORY` atau `MENU`: keranjang berisi item yang masuk scope
7. Jika ada `nameStartsWith`: nama customer berawalan salah satu huruf yang ditentukan
8. Jika ada `usageLimit`: penggunaan total belum mencapai batas
9. Jika ada `perCustomerLimit`: customer (berdasarkan nomor HP) belum mencapai batas

Jika semua kondisi terpenuhi, diskon dihitung. Untuk `FIXED_AMOUNT`, diskon adalah nilai tetap. Untuk `PERCENTAGE`, diskon adalah persentase dari total item yang masuk scope, dibatasi oleh `maxDiscount` jika ada.
