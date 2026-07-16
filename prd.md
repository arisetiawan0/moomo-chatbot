# PRD — Chatbot Customer Service Beauty Kendari
**Versi:** 1.1  
**Tanggal:** 18 Juni 2026  
**Status:** Draft  
**Dibuat oleh:** Ari Setiawan

**Changelog v1.1:**
- Platform diubah dari "embed widget" menjadi standalone web app dengan URL sendiri
- Hosting ditetapkan: Vercel / Netlify
- Arsitektur diperbarui (Next.js / React SPA + serverless backend)
- Roadmap deployment ditambahkan (standalone → embed beautykendari.id)
- Open questions diperbarui — pertanyaan embed dihapus, diganti yang relevan

---

## 1. Ringkasan Produk

Chatbot AI berbasis **standalone web app** dengan URL sendiri yang berfungsi sebagai asisten customer service 24/7 untuk Beauty Kendari. Chatbot ini membantu pembeli produk kecantikan untuk mengecek stok dan harga produk, mendapatkan rekomendasi kecantikan yang dipersonalisasi, serta melanjutkan pemesanan langsung ke WhatsApp admin.

Web app ini berdiri sendiri (bukan bagian dari beautykendari.id) dan dapat diakses melalui link yang dishare ke grup komunitas, link bio media sosial, maupun pesan langsung. Di masa depan, chatbot ini akan di-embed ke beautykendari.id sebagai widget.

---

## 2. Latar Belakang & Masalah

| Masalah | Dampak |
|---|---|
| Admin tidak bisa melayani pertanyaan di luar jam kerja | Calon pembeli tidak jadi beli karena tidak dapat info |
| Pertanyaan berulang soal stok & harga memakan waktu admin | Efisiensi operasional rendah |
| Calon pembeli tidak tahu produk mana yang cocok untuk kulit mereka | Konversi penjualan tidak optimal |
| Katalog produk besar (13.000+ produk) susah dicari manual | Customer experience buruk |

**Solusi:** Chatbot AI standalone yang bisa langsung diakses via link, terhubung ke API katalog live, aktif 24/7, bisa konsultasi kecantikan, dan meneruskan intent beli ke WhatsApp.

---

## 3. Target Pengguna

**Primary User:** Pembeli produk kecantikan (perempuan, berbagai usia, familiar dengan WhatsApp dan belanja online).

**Karakteristik:**
- Menemukan chatbot dari link di grup WA, Telegram, atau link bio sosmed
- Ingin info cepat tanpa harus DM admin dulu
- Sering bingung memilih produk yang sesuai jenis kulit
- Terbiasa komunikasi santai/informal
- Device utama: smartphone

---

## 4. Tujuan Produk

| # | Tujuan | Indikator Keberhasilan |
|---|---|---|
| 1 | Kurangi beban pertanyaan admin soal stok/harga | ≥ 60% pertanyaan stok terjawab oleh chatbot tanpa eskalasi ke admin |
| 2 | Tingkatkan konversi dari "tanya-tanya" ke "beli" | ≥ 30% sesi chat diakhiri dengan klik WA |
| 3 | Tersedia 24/7 tanpa intervensi admin | Uptime ≥ 99% |
| 4 | Jadikan chatbot alasan user balik lagi | ≥ 40% returning users menggunakan chatbot di sesi berikutnya |

---

## 5. Fitur Utama

### 5.1 Fitur F1 — Cek Katalog Otomatis (Stok & Harga)

**Deskripsi:**  
User bisa tanya nama produk, brand, atau barcode, dan chatbot langsung menampilkan info produk beserta ketersediaan stok di semua outlet dalam format tabel yang rapi.

**Sumber data:** API live → `https://sheets-api.arimohino.workers.dev/`

**Endpoint yang dipakai:**
- Pencarian: `GET /products/search?q=KATA_KUNCI&limit=10`
- Detail stok per outlet: `GET /stock?nama=XXX` atau `GET /stock?barcode=XXX`

**Format tampilan stok produk:**

```
🔍 Hasil pencarian: "Ayumi"

📦 Ayumi Sakura Lotion 200ml
💰 Harga: Rp 45.000

| Outlet          | Stok |
|-----------------|------|
| Kendari Mall    | 12   |
| Wua-Wua         | 5    |
| Anduonohu       | 0    |
| ... (outlet lain) | ... |

Total stok: 17 pcs
```

**Edge cases:**
- Produk tidak ditemukan → chatbot minta klarifikasi nama produk
- Stok semua outlet = 0 → chatbot info "stok habis" dan tawarkan alternatif serupa
- Kata kunci terlalu umum → tampilkan maks 5 hasil, minta user perjelas

---

### 5.2 Fitur F2 — Rekomendasi Produk Cocok (Konsultasi Kecantikan AI)

**Deskripsi:**  
User bisa cerita masalah kulit atau kebutuhan kecantikan mereka, lalu chatbot memberikan rekomendasi produk yang relevan dari katalog Beauty Kendari — dijawab oleh AI secara otomatis.

**Alur konsultasi:**
1. User cerita kebutuhan (contoh: "kulitku kering banget, ada rekomendasi moisturizer?")
2. Chatbot tanya 1–2 pertanyaan singkat kalau perlu (jenis kulit, budget, dll)
3. Chatbot rekomendasikan 2–3 produk dari katalog + penjelasan singkat manfaatnya
4. User bisa langsung cek stok atau lanjut ke WA untuk beli

**Batasan AI:**
- Chatbot TIDAK memberikan saran medis (contoh: jerawat hormonal parah → sarankan ke dokter kulit)
- Rekomendasi hanya dari produk yang tersedia di katalog Beauty Kendari
- Jika produk rekomendasi stoknya habis, otomatis cari alternatif yang tersedia

---

### 5.3 Fitur F3 — Pesan via WhatsApp (Redirect dengan Detail Produk)

**Deskripsi:**  
Setelah user tertarik dengan suatu produk, chatbot menyediakan tombol untuk langsung lanjut ke WhatsApp admin dengan pesan yang sudah terisi otomatis berisi detail produk yang dimaksud.

**Format pesan WA yang di-generate otomatis:**

```
Halo kak Beauty Kendari! 👋

Saya mau tanya/pesan produk ini:

📦 Nama: [Nama Produk]
💰 Harga: Rp [Harga]
🏪 Outlet: [Outlet pilihan user / kosong jika belum pilih]

Terima kasih!
```

**Implementasi:**
- Link format: `https://wa.me/62XXXXXXXXXX?text=[URL-encoded message]`
- Nomor WA admin dikonfigurasi di environment variable (tidak hardcode di frontend)
- Tombol WA ditampilkan sebagai CTA yang prominent setelah chatbot menampilkan info produk

---

## 6. Alur Pengguna (User Flow)

```
User klik link chatbot (dari grup WA / link bio sosmed)
       ↓
Browser buka standalone web app Bella
       ↓
Chatbot sapa: "Halo kak! Aku Bella 💄 Mau cek stok/harga, atau butuh rekomendasi skincare?"
       ↓
       ├── [Cek Stok/Harga] ──────────────────→ User ketik nama produk
       │                                              ↓
       │                                    Chatbot tampilkan info + tabel stok
       │                                              ↓
       │                                    Tombol: "Pesan via WA 📲"
       │
       └── [Konsultasi Kecantikan] ────────→ Bella ajukan sesi tanya jawab bertahap:
                                                       │
                                                       ├─ Q1: "Apa jenis kulitmu kak?"
                                                       │       (Normal / Kering / Berminyak / Kombinasi / Sensitif)
                                                       │
                                                       ├─ Q2: "Apa masalah kulit utama yang ingin diatasi?"
                                                       │       (Jerawat / Kusam / Kering / Pori besar /
                                                       │        Flek hitam / Anti-aging / Lainnya)
                                                       │
                                                       ├─ Q3: "Ada bahan yang perlu dihindari?"
                                                       │       (Alkohol / Parfum / Paraben / Tidak ada)
                                                       │
                                                       ├─ Q4: "Berapa budget per produk kak?"
                                                       │       (< 50rb / 50–150rb / > 150rb / Bebas)
                                                       │
                                                       ↓
                                             Bella analisis jawaban (posisi: ahli kulit & skincare)
                                                       ↓
                                             Bella rekomendasikan 2–3 produk dari katalog
                                             + penjelasan ilmiah singkat kenapa cocok
                                                       ↓
                                             User pilih produk → cek stok
                                                       ↓
                                             Tombol: "Pesan via WA 📲"
```

**Detail alur konsultasi kecantikan:**

Bella berperan sebagai **ahli kulit dan skincare** — bukan sekadar mesin pencari produk. Setiap rekomendasi disertai penjelasan berbasis pengetahuan dermatologi ringan yang mudah dipahami.

Pertanyaan diajukan **satu per satu** (bukan sekaligus) agar terasa seperti konsultasi nyata, bukan mengisi formulir. Setiap pertanyaan disajikan dengan pilihan jawaban cepat (quick reply chips) sehingga user cukup tap, tidak perlu mengetik.

| # | Pertanyaan | Tujuan |
|---|---|---|
| Q1 | Jenis kulit | Menentukan kategori produk yang sesuai |
| Q2 | Masalah utama | Mempersempit ke kandungan/fungsi yang dibutuhkan |
| Q3 | Bahan yang dihindari | Filter produk dengan komposisi tertentu |
| Q4 | Budget | Filter harga dari katalog |

**Contoh output rekomendasi Bella:**
> "Berdasarkan kulit kombinasi kak dengan masalah jerawat dan budget 50–150rb, aku rekomendasikan ini ya:
>
> **1. [Nama Produk] — Rp XX.000**
> Mengandung *niacinamide* yang bantu kontrol sebum di area T-zone dan meredakan kemerahan akibat jerawat. Cocok banget buat kulit kombinasi!"

---

## 7. Kepribadian & Gaya Bahasa Chatbot

| Aspek | Panduan |
|---|---|
| **Nama chatbot** | "Bella" (Beauty Kendari Assistant) |
| **Tone** | Ramah, sedikit gaul, tidak kaku — seperti teman yang paham skincare |
| **Bahasa** | Indonesia + sedikit informal ("kak", "nih", "yuk", "bantu") |
| **Hindari** | Bahasa terlalu formal, jargon medis berat, kalimat panjang-panjang |
| **Emoji** | Boleh dipakai secukupnya untuk kesan hangat (✨🌸💄💅) |

**Contoh sapaan awal:**
> "Halo kak! Aku Bella, asisten Beauty Kendari 💄 Mau cek stok produk, tanya harga, atau butuh rekomendasi skincare yang cocok? Yuk, aku bantu! ✨"

**Contoh respons produk tidak ditemukan:**
> "Hmm, aku nggak nemu produk itu nih kak 🤔 Coba ketik nama brand-nya atau nama produk yang lebih lengkap ya, biar aku bisa bantu cariin!"

---

## 8. Spesifikasi Teknis

### 8.1 Arsitektur

```
[User]
  ↓ buka URL (link bio / share grup)
[Standalone Web App — Vercel/Netlify]
  ├── Frontend: React / Next.js (SPA, mobile-first)
  └── Backend: Serverless API Routes (Next.js) / Netlify Functions
        ↓                         ↓
  [Anthropic Claude API]   [sheets-api.arimohino.workers.dev]
                                   ↓
                          [Google Sheets — Katalog Live]
```

**Catatan arsitektur:**
- Frontend dan backend dalam satu repo (monorepo)
- Backend berjalan sebagai serverless function — tidak perlu server dedicated
- API key Anthropic dan nomor WA disimpan di environment variable Vercel/Netlify, tidak pernah expose ke client
- Semua request ke Anthropic API dan katalog API dilakukan dari sisi server, bukan dari browser

### 8.2 Integrasi API Katalog

| Endpoint | Kapan dipakai |
|---|---|
| `GET /products/search?q=KATA_KUNCI&limit=10` | Saat user mencari produk berdasarkan nama/brand |
| `GET /stock?nama=XXX` | Saat chatbot perlu tampilkan stok per outlet |
| `GET /products/:barcode` | Saat chatbot perlu detail lengkap satu produk |

**Catatan penting:**
- JANGAN panggil `GET /products` tanpa filter (data terlalu besar)
- Limit hasil pencarian maks 10 produk per query
- Selalu tampilkan stok per outlet dalam format tabel

### 8.3 Platform & Deployment

| Komponen | Keputusan |
|---|---|
| Deployment platform | Vercel (rekomendasi utama) atau Netlify |
| Framework frontend | Next.js (App Router) atau React + Vite |
| Backend / API | Next.js API Routes (serverless) + MySQL via TiDB |
| AI Model | Xiaomi MiMo via API |
| Domain | Subdomain atau custom domain (TBD) |
| WhatsApp redirect | `wa.me` deep link dengan pesan pre-filled |

**Kenapa Vercel:**
- Free tier cukup untuk MVP
- Deploy otomatis dari GitHub push
- Serverless functions built-in (tidak perlu backend terpisah)
- Performa edge network — loading cepat dari Indonesia

### 8.4 Roadmap Deployment

```
Fase 1 (sekarang):   Standalone web app → URL sendiri
                     Dishare via link grup / link bio sosmed

Fase 2 (next):       Embed sebagai widget di beautykendari.id
                     Kode yang sama, tambah embed script saja
```

Tidak ada perubahan kode signifikan antara fase 1 dan fase 2 — hanya perlu wrap chatbot dalam embeddable widget (iframe atau Web Component).

### 8.5 Keamanan & Privasi

- API key Anthropic TIDAK disimpan di frontend — semua request lewat serverless function
- Nomor WA admin disimpan di environment variable Vercel/Netlify, bukan hardcode
- Chatbot TIDAK menyimpan data pribadi user (nama, nomor HP, dll)
- Session chat tidak dipersisten ke database (stateless per session)
- CORS dikonfigurasi di serverless function agar hanya domain yang diizinkan bisa akses

---

## 9. Desain UI/UX

### 9.1 Prinsip Desain
- **Mobile-first** — mayoritas user akses dari smartphone
- **Satu layar penuh** — bukan widget pojok, tapi full-page chat seperti WhatsApp Web
- **Loading cepat** — tampilkan skeleton/typing indicator saat AI memproses
- **Tombol CTA jelas** — tombol "Pesan via WA" harus mudah dilihat, warna kontras

### 9.2 Komponen UI Utama

| Komponen | Deskripsi |
|---|---|
| Header | Logo/nama "Bella by Beauty Kendari", status online indicator |
| Area chat | Bubble chat AI (kiri) dan user (kanan), auto-scroll ke bawah |
| Input bar | Text input + tombol kirim, sticky di bagian bawah |
| Kartu produk | Tampilan produk dengan nama, harga, dan tabel stok outlet |
| Tombol WA | CTA button hijau "Pesan via WhatsApp" di bawah kartu produk |
| Quick replies | Tombol shortcut di awal chat ("Cek stok", "Konsultasi kulit") |

### 9.3 Desain Visual
- Warna utama mengikuti brand Beauty Kendari (TBD — konfirmasi dengan Ari)
- Font: sistem sans-serif (tidak perlu Google Fonts untuk performa)
- Dark mode: opsional, bisa ditambahkan di fase berikutnya

---

## 10. Batasan & Out of Scope (v1.0)

| Item | Status |
|---|---|
| Pemrosesan pembayaran | ❌ Out of scope |
| Manajemen pesanan | ❌ Out of scope |
| Login / akun user | ❌ Out of scope |
| Notifikasi restock | ❌ Out of scope (v2.0) |
| Dukungan multi-bahasa (Inggris) | ❌ Out of scope |
| Telegram / WhatsApp bot channel | ❌ Out of scope untuk v1.0 |
| Riwayat chat antar sesi | ❌ Out of scope |
| Embed di beautykendari.id | ⏳ Direncanakan di Fase 2 |

---

## 11. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| API katalog down | Chatbot tidak bisa jawab pertanyaan stok | Tampilkan pesan fallback + redirect ke WA admin |
| AI halusinasi rekomendasi produk | User dapat info salah | Batasi rekomendasi HANYA dari hasil API katalog, bukan pengetahuan umum AI |
| Pertanyaan di luar scope kecantikan | Chatbot bingung | Definisikan scope yang jelas, redirect ke admin untuk pertanyaan di luar cakupan |
| Stok di Google Sheets tidak real-time | Info stok tidak akurat | Tampilkan disclaimer "stok dapat berubah sewaktu-waktu, konfirmasi ke admin" |
| Cold start serverless function lambat | Respons pertama chatbot terasa lambat | Gunakan streaming response Anthropic API agar token muncul bertahap |
| Vercel free tier habis quota | Web app tidak bisa diakses | Monitor usage, upgrade ke Pro jika traffic tinggi |

---

## 12. Milestone & Prioritas Pengembangan

| Fase | Deliverable | Estimasi |
|---|---|---|
| **Fase 1 — MVP** | Setup project Next.js + deploy ke Vercel + integrasi API katalog + chat dasar | 1 minggu |
| **Fase 2** | Integrasi Claude AI + konsultasi kecantikan + redirect WA otomatis | 1–2 minggu |
| **Fase 3** | Polish UI/UX + mobile optimization + testing + share ke komunitas | 1 minggu |
| **Fase 4** | Embed sebagai widget di beautykendari.id | TBD |

---

## 13. Keputusan & Pertanyaan Terbuka

| # | Pertanyaan | Keputusan |
|---|---|---|
| 1 | Berapa nomor WA admin yang akan dipakai untuk redirect? | ⏳ TBD — akan diisi Ari |
| 2 | Warna brand chatbot — ikuti palette Beauty Kendari atau buat baru? | ✅ Ikuti palette beautykendari.id |
| 3 | Domain/URL standalone app-nya apa? | ⏳ TBD — akan disesuaikan Ari |
| 4 | Apakah ada jam operasional WA admin yang perlu dicantumkan di chatbot? | ✅ Tidak perlu dicantumkan |
| 5 | Apakah stok Google Sheets diupdate real-time atau berkala? | ✅ Real-time |

---

*PRD ini adalah dokumen hidup — akan diperbarui seiring perkembangan proyek.*