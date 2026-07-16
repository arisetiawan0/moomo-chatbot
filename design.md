# DESIGN.md — Chatbot Bella by Beauty Kendari
**Versi:** 2.0  
**Tanggal:** 18 Juni 2026  
**Berkaitan dengan:** PRD v1.1

**Changelog v2.0:**
- Font diupgrade: Plus Jakarta Sans (heading/UI) + DM Sans (body chat)
- Tambah accent color rose-gold dan warna teks on-pink
- Tipografi diperinci: letter-spacing, line-height per elemen
- Header diperbarui: gradient pink + detail visual
- Bubble AI & user diperbarui dengan warna teks yang lebih hangat
- Kartu produk: label outlet uppercase + shadow pink subtle
- Chips: font Plus Jakarta Sans, border 1.5px

---

## 1. Design Brief

**Produk:** Standalone web chatbot "Bella" — asisten kecantikan 24/7 Beauty Kendari  
**Audiens:** Perempuan berbagai usia, akses via smartphone, familiar dengan WhatsApp  
**Platform utama:** Mobile web (smartphone), secondary: desktop  
**Job satu kalimat:** Bantu user cek produk & konsultasi kecantikan secepat chat WA biasa

**Tone visual:** Hangat, feminin, premium tapi bersahabat — seperti beauty advisor di toko kosmetik kelas atas, bukan chatbot generik.

**Signature element:** Header pink solid + bubble AI bernuansa rose-pink hangat — setiap sentuhan warna terasa seperti brand Beauty Kendari, bukan aplikasi chat biasa.

---

## 2. Color Palette

Diambil dan diturunkan dari palette resmi beautykendari.id (`#ec4899` sebagai warna brand utama).

| Token | Hex | Penggunaan |
|---|---|---|
| `--color-primary` | `#ec4899` | Header, CTA utama, aksen brand |
| `--color-primary-dark` | `#c4287a` | Hover tombol, avatar background |
| `--color-primary-light` | `#fce7f3` | Bubble AI background, highlight |
| `--color-primary-xlight` | `#fff0f8` | Background area chat, tabel header |
| `--color-primary-border` | `#f9a8d4` | Border bubble AI |
| `--color-user-bubble` | `#ffffff` | Bubble chat user |
| `--color-user-border` | `#f0d9ea` | Border bubble user |
| `--color-wa-green` | `#25d366` | Tombol redirect WhatsApp |
| `--color-wa-green-dark` | `#128c4e` | Hover tombol WA |
| `--color-text-primary` | `#1f2937` | Teks utama (bubble user, body) |
| `--color-text-on-bubble` | `#4a0030` | Teks dalam bubble AI (rose gelap) |
| `--color-text-secondary` | `#6b7280` | Timestamp, label sekunder |
| `--color-text-muted` | `#a78baa` | Label outlet, teks sangat ringan |
| `--color-text-on-primary` | `#ffffff` | Teks di atas warna primary |
| `--color-border` | `#f3e8f0` | Border kartu, divider |
| `--color-background` | `#ffffff` | Background kartu, bubble user |
| `--color-surface` | `#fff0f8` | Background area chat |
| `--color-stok-empty` | `#ef4444` | Teks "Habis" pada stok 0 |
| `--color-online` | `#4ade80` | Dot indikator online di header |

### Hierarki warna
```
#ec4899 (primary pink)   →  header, tombol utama — elemen paling penting
#fce7f3 (pink light)     →  bubble AI, luas dipakai
#fff0f8 (pink xlight)    →  area chat background, sangat luas
#25d366 (WA green)       →  EKSKLUSIF tombol WhatsApp saja
Gray/rose scale          →  semua teks, divider, border
```

---

## 3. Typography

### Font Stack

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=DM+Sans:wght@400;500&display=swap');
```

| Font | Role | Alasan |
|---|---|---|
| **Plus Jakarta Sans** | Heading, nama bot, tombol, label, harga | Tegas, modern, feminin — cocok untuk brand kecantikan premium |
| **DM Sans** | Body chat, bubble teks, timestamp | Terasa santai, nyaman dibaca panjang, natural seperti WA |

### Skala Tipografi

| Elemen | Font | Size | Weight | Line-height | Letter-spacing |
|---|---|---|---|---|---|
| Nama bot di header | Plus Jakarta Sans | 15px | 700 | 1.2 | -0.2px |
| Subtitle header | DM Sans | 11px | 400 | 1.3 | 0 |
| Teks bubble AI | DM Sans | 13.5px | 400 | 1.55 | 0 |
| Teks bubble user | DM Sans | 13.5px | 400 | 1.55 | 0 |
| Nama produk | Plus Jakarta Sans | 13px | 600 | 1.3 | -0.1px |
| Harga produk | Plus Jakarta Sans | 15px | 700 | 1.2 | -0.2px |
| Label outlet (STOK PER OUTLET) | DM Sans | 11px | 500 | 1 | +0.5px |
| Teks tabel stok | DM Sans | 12px | 400 | 1.4 | 0 |
| Header tabel (Outlet / Stok) | DM Sans | 11px | 600 | 1 | 0 |
| Teks tombol | Plus Jakarta Sans | 13px | 600 | 1 | 0 |
| Teks quick reply chip | Plus Jakarta Sans | 12px | 500 | 1 | 0 |
| Input placeholder | DM Sans | 13px | 400 | 1 | 0 |
| Timestamp | DM Sans | 10px | 400 | 1 | 0 |
| Section label (uppercase) | Plus Jakarta Sans | 11px | 600 | 1 | +0.8px |

**Prinsip:**
- Sentence case di seluruh UI kecuali label uppercase (STOK PER OUTLET, dll)
- Ukuran minimum 10px (hanya timestamp) — semua teks utama ≥ 12px
- Tidak pernah pakai font-weight di bawah 400

---

## 4. Spacing & Layout

```
Base unit: 4px

4px   — gap dot typing indicator
7px   — gap antar chip
8px   — gap avatar ke bubble, padding chip vertikal
10px  — padding bubble chat vertikal, padding input vertikal
12px  — gap antar komponen kecil, padding chip horizontal
13px  — padding bubble horizontal
14px  — padding header horizontal, padding input horizontal
16px  — padding card, padding area chat horizontal
```

**Layout global (mobile-first, full screen):**
```
┌─────────────────────────────┐
│       HEADER (66px)         │  ← sticky top, background #ec4899
├─────────────────────────────┤
│                             │
│   AREA CHAT (#fff0f8)       │  ← scroll, flex-grow, padding 14px 12px
│                             │
│  [avatar] [bubble AI]       │
│           [bubble AI+card]  │
│                 [bubble user│
│                  + ts]      │
│                             │
├─────────────────────────────┤
│ [chip] [chip]               │  ← muncul saat relevan, bg #fff
├─────────────────────────────┤
│  [  input  ] [send○]        │  ← sticky bottom, bg #fff
└─────────────────────────────┘
```

**Breakpoint:**
- Default: mobile 100vw full width
- Tablet/desktop: max-width 400px, center layar, border-radius 32px, shadow pink subtle

---

## 5. Komponen UI

### 5.1 Header

```
┌────────────────────────────────────────┐  background: #ec4899
│  ╭──╮  Bella                    ● ─── │  height: 66px
│  │ B│  Asisten Beauty Kendari         │  padding: 14px 16px
│  ╰──╯                                  │
└────────────────────────────────────────┘
```

| Property | Value |
|---|---|
| Background | `#ec4899` |
| Height | `66px` |
| Padding | `14px 16px` |
| Avatar size | `38 × 38px`, `border-radius: 50%` |
| Avatar background | `#c4287a` |
| Avatar font | Plus Jakarta Sans, 15px, weight 700, warna #fff |
| Nama bot | Plus Jakarta Sans, 15px, weight 700, `#ffffff`, letter-spacing -0.2px |
| Subtitle | DM Sans, 11px, weight 400, `rgba(255,255,255,0.75)` |
| Dot online | 8px, `border-radius: 50%`, `#4ade80`, `border: 1.5px solid #fff` |

---

### 5.2 Area Chat

| Property | Value |
|---|---|
| Background | `#fff0f8` |
| Padding | `14px 12px` |
| Gap antar bubble | `10px` |
| Layout | `flex-direction: column` |

---

### 5.3 Bubble Chat

**Bubble AI (Bella) — kiri:**

```
[B]  ╭───────────────────────────╮
     │ Halo kak! Aku Bella,      │  bg: #fce7f3
     │ asisten Beauty Kendari.   │  border: 1px solid #f9a8d4
     │ Mau cek stok atau         │  border-radius: 4px 16px 16px 16px
     │ konsultasi skincare?      │  color: #4a0030
     ╰───────────────────────────╯  font: DM Sans 13.5px
     09.41
```

**Bubble User — kanan:**

```
     ╭──────────────────────╮
     │ cari ayumi lotion kak│  bg: #ffffff
     ╰──────────────────────╯  border: 0.5px solid #f0d9ea
                         09.43  border-radius: 16px 4px 16px 16px
                                color: #1f2937
```

| Property | Bubble AI | Bubble User |
|---|---|---|
| Background | `#fce7f3` | `#ffffff` |
| Border | `1px solid #f9a8d4` | `0.5px solid #f0d9ea` |
| Border-radius | `4px 16px 16px 16px` | `16px 4px 16px 16px` |
| Padding | `10px 13px` | `10px 13px` |
| Max-width | `82%` | `82%` |
| Font | DM Sans 13.5px/400 | DM Sans 13.5px/400 |
| Warna teks | `#4a0030` | `#1f2937` |
| Line-height | `1.55` | `1.55` |

**Typing indicator (saat Bella memproses):**
- 3 dot, masing-masing `7 × 7px`, `border-radius: 50%`, `background: #ec4899`
- Animasi: bounce bergantian, delay 0 / 0.2s / 0.4s, durasi 1.2s infinite
- Container: sama dengan bubble AI (`#fce7f3`, border pink)

---

### 5.4 Kartu Produk

```
╭──────────────────────────────────────╮  bg: #ffffff
│ Ayumi Sakura Lotion 200ml            │  border: 1px solid #f3e8f0
│ Rp 45.000                            │  border-radius: 14px
│ ─────────────────────────────────── │  padding: 13px
│ STOK PER OUTLET                      │  shadow: 0 1px 6px rgba(236,72,153,0.07)
│ ┌──────────────────┬──────────┐      │
│ │ Outlet           │ Stok     │      │  header tabel: bg #fff0f8, teks #c4287a
│ ├──────────────────┼──────────┤      │
│ │ Kendari Mall     │ 12 pcs   │      │
│ │ Wua-Wua          │ 5 pcs    │      │
│ │ Anduonohu        │ Habis    │      │  ← warna #ef4444, italic
│ └──────────────────┴──────────┘      │
│ Total stok: 17 pcs                   │  ← DM Sans 11px, #6b7280
│ ┌────────────────────────────────┐   │
│ │   WhatsApp  Pesan via WhatsApp │   │  ← bg #25d366
│ └────────────────────────────────┘   │
╰──────────────────────────────────────╯
```

| Elemen | Spesifikasi |
|---|---|
| Nama produk | Plus Jakarta Sans, 13px, weight 600, `#1f2937` |
| Harga | Plus Jakarta Sans, 15px, weight 700, `#ec4899`, letter-spacing -0.2px |
| Divider | `height: 0.5px`, `background: #f3e8f0` |
| Label "STOK PER OUTLET" | DM Sans, 11px, weight 500, `#a78baa`, uppercase, letter-spacing +0.5px |
| Header tabel | DM Sans, 11px, weight 600, `#c4287a`, bg `#fff0f8` |
| Row tabel | DM Sans, 12px, weight 400, `#374151`, border-top `0.5px solid #fce7f3` |
| Stok = 0 | Teks `#ef4444`, font-style italic, teks "Habis" |
| Total stok | DM Sans, 11px, `#6b7280`, margin-top 7px |

---

### 5.5 Tombol WhatsApp

| Property | Value |
|---|---|
| Background | `#25d366` |
| Hover | `#128c4e` |
| Border-radius | `10px` |
| Padding | `11px` |
| Width | `100%` (full width dalam kartu) |
| Font | Plus Jakarta Sans, 13px, weight 600 |
| Warna teks | `#ffffff` |
| Icon | Tabler `ti-brand-whatsapp`, 16px, kiri teks, gap 7px |
| Active | `transform: scale(0.98)`, 100ms |

---

### 5.6 Quick Reply Chips

```
[ 🔍 Cek stok produk ]   [ ✦ Konsultasi kulit ]
```

| Property | Value |
|---|---|
| Background | `#ffffff` |
| Border | `1.5px solid #ec4899` |
| Border-radius | `20px` (pill) |
| Padding | `7px 13px` |
| Font | Plus Jakarta Sans, 12px, weight 500 |
| Warna teks | `#ec4899` |
| Gap antar chip | `7px` |
| Active/tap | bg berubah ke `#fce7f3`, transition 150ms |
| Icon | Tabler outline, 13px, margin-right 4px |

Chips menghilang setelah user memilih satu opsi.

---

### 5.7 Input Bar

```
┌─────────────────────────────────────────────────┐  bg: #ffffff
│  ┌───────────────────────────────┐   ╭────╮    │  border-top: 0.5px solid #f3e8f0
│  │ Ketik pesan...                │   │  ↑ │    │  padding: 10px 12px
│  └───────────────────────────────┘   ╰────╯    │
└─────────────────────────────────────────────────┘
```

| Elemen | Spesifikasi |
|---|---|
| Input background | `#f9fafb` |
| Input border | `1.5px solid #e5e7eb` |
| Input border (focus) | `1.5px solid #ec4899` |
| Input border-radius | `22px` |
| Input padding | `9px 14px` |
| Input font | DM Sans, 13px, `#1f2937` |
| Placeholder | DM Sans, 13px, `#9ca3af` |
| Tombol kirim | Lingkaran `38 × 38px`, bg `#ec4899` |
| Tombol kirim (disabled) | opacity 40% |
| Icon kirim | Tabler `ti-arrow-up`, 17px, warna `#ffffff` |
| Gap input-tombol | `8px` |

---

### 5.8 Status & Feedback States

| State | Tampilan |
|---|---|
| Bella mengetik | Typing indicator 3 dot bouncing dalam bubble pink |
| API katalog error | Bubble AI: "Ups, ada gangguan nih kak... coba lagi atau langsung chat admin ya" + tombol WA |
| Produk tidak ditemukan | Bubble AI teks + saran ketik nama lebih spesifik |
| Stok semua outlet = 0 | Semua row tabel teks `#ef4444` italic "Habis" + bubble AI saran alternatif |

---

## 6. Animasi & Motion

**Prinsip:** Animasi untuk fungsi, bukan dekorasi. Semua menghormati `prefers-reduced-motion`.

| Elemen | Animasi | Durasi | Easing |
|---|---|---|---|
| Bubble baru muncul | Fade-in + slide up 6px | 200ms | ease-out |
| Kartu produk muncul | Fade-in + slide up 8px | 250ms | ease-out |
| Typing indicator | 3 dot bounce bergantian | 1.2s | infinite |
| Tombol WA klik | `scale(0.98)` | 100ms | linear |
| Quick reply klik | Background → `#fce7f3` | 150ms | ease |
| Header scroll shadow | `box-shadow` muncul | 200ms | ease |
| Input focus border | Border → `#ec4899` | 150ms | ease |

```css
@keyframes bounce {
  0%, 80%, 100% { transform: translateY(0); }
  40%           { transform: translateY(-5px); }
}

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

---

## 7. Ilustrasi & Ikon

- **Icon library:** Tabler Icons outline (`ti-*`) — sudah tersedia via CDN, tidak perlu install
- **Icon yang dipakai:**
  - `ti-search` — Cek stok (chip)
  - `ti-sparkles` — Konsultasi kulit (chip)
  - `ti-brand-whatsapp` — Tombol WhatsApp
  - `ti-arrow-up` — Tombol kirim
- **Avatar Bella:** Lingkaran `#c4287a`, inisial "B" Plus Jakarta Sans 15px/700 putih
- **Tidak ada:** Ilustrasi dekoratif, background pattern, gambar — chatbot harus ringan

---

## 8. Mobile UX Guidelines

- **Touch target minimum:** `44 × 44px` — semua tombol, chip, input
- **Safe area iPhone:** `padding-bottom: env(safe-area-inset-bottom)` pada input bar
- **Keyboard behavior:** Area chat scroll bebas, input bar `position: sticky` + `bottom: 0` tetap terlihat di atas keyboard virtual
- **Auto-scroll:** Setiap bubble baru muncul → scroll otomatis ke bawah (`scrollIntoView`)
- **Tap to focus:** Klik area input bar manapun → fokus ke text field

---

## 9. CSS Variables & Font Import

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=DM+Sans:wght@400;500&display=swap');

:root {
  /* Fonts */
  --font-display: 'Plus Jakarta Sans', sans-serif;
  --font-body:    'DM Sans', sans-serif;

  /* Brand colors */
  --color-primary:        #ec4899;
  --color-primary-dark:   #c4287a;
  --color-primary-light:  #fce7f3;
  --color-primary-xlight: #fff0f8;
  --color-primary-border: #f9a8d4;

  /* Bubble */
  --color-user-bubble:    #ffffff;
  --color-user-border:    #f0d9ea;

  /* WhatsApp */
  --color-wa-green:       #25d366;
  --color-wa-green-dark:  #128c4e;

  /* Text */
  --color-text-primary:   #1f2937;
  --color-text-on-bubble: #4a0030;
  --color-text-secondary: #6b7280;
  --color-text-muted:     #a78baa;
  --color-text-on-pink:   #c4287a;
  --color-text-on-primary:#ffffff;

  /* Utility */
  --color-border:         #f3e8f0;
  --color-background:     #ffffff;
  --color-surface:        #fff0f8;
  --color-stok-empty:     #ef4444;
  --color-online:         #4ade80;

  /* Border radius */
  --radius-bubble-ai:     4px 16px 16px 16px;
  --radius-bubble-user:   16px 4px 16px 16px;
  --radius-card:          14px;
  --radius-chip:          20px;
  --radius-btn:           10px;
  --radius-input:         22px;
  --radius-send:          50%;
  --radius-phone:         32px;
}
```

---

## 10. Checklist Sebelum Launch

- [ ] Font Plus Jakarta Sans & DM Sans load dari Google Fonts
- [ ] Fallback font system-ui berfungsi jika Google Fonts lambat
- [ ] Semua teks utama ≥ 12px, timestamp ≥ 10px
- [ ] Touch target ≥ 44×44px (tombol, chip, input)
- [ ] Contrast ratio teks vs background ≥ 4.5:1
- [ ] Input bar tidak tertutup keyboard virtual di iOS & Android
- [ ] Tombol WA mengarah ke nomor yang benar
- [ ] Stok = 0 tampil "Habis" merah italic
- [ ] Disclaimer "stok dapat berubah" muncul di bawah kartu
- [ ] Typing indicator muncul saat Bella memproses
- [ ] `prefers-reduced-motion` diimplementasikan
- [ ] Loading pertama < 2 detik di koneksi 4G Indonesia

---

*DESIGN.md ini adalah referensi visual aktif — diperbarui seiring iterasi UI.*