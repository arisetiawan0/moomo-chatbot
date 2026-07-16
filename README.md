# Moomo — Beauty Kendari Chatbot

Standalone web app chatbot "Moomo" — asisten kecantikan AI 24/7 untuk Beauty Kendari.

Lihat [`prd.md`](./prd.md) dan [`design.md`](./design.md) untuk spesifikasi lengkap.

## Stack

- **Next.js 16** (App Router) + React 19 + TypeScript
- **CSS Modules** + CSS Variables (vanilla, no Tailwind)
- **next/font/google** — Plus Jakarta Sans + DM Sans
- **Tabler Icons** (`@tabler/icons-react`)
- Backend: Next.js API Routes (serverless) → proxy ke `sheets-api.arimohino.workers.dev`
- AI: abstraction layer (`lib/ai-provider.ts`) — Xiaomi MiMo via env, atau fallback template

## Status

**Fase 1 (UI + integrasi API katalog)** — selesai  
**Fase 2 (konsultasi Q1-Q4 + rekomendasi)** — selesai

- [x] Setup Next.js 16 project
- [x] Design tokens & globals (CSS Variables sesuai DESIGN.md)
- [x] Header, ChatArea, MessageBubble, TypingIndicator
- [x] ProductCard + StockTable
- [x] QuickReplies chips
- [x] InputBar dengan safe-area iOS
- [x] API routes: `/api/search`, `/api/stock`, `/api/chat`
- [x] Mock AI (rule-based) di `lib/chat-engine.ts`
- [x] GreetingCard welcome hero
- [x] Konsultasi kecantikan Q1–Q4 (sequential state machine)
- [x] ProductList (multiple products dalam 1 bubble)
- [x] Recommender filter katalog by answers
- [x] AI provider abstraction (MiMo ready via env)
- [ ] Xiaomi MiMo API live (Fase 2.5 — env vars siap)
- [ ] Tombol WA aktif (nomor admin TBD)

## Setup

### 1. Install dependencies

```bash
pnpm install
# atau npm install
```

### 2. Configure environment

Copy `.env.local.example` ke `.env.local`:

```bash
cp .env.local.example .env.local
```

Opsional:
- `NEXT_PUBLIC_WA_NUMBER` — nomor WhatsApp admin (format: `62XXXXXXXXXX`)
- `MIIMO_API_KEY` + `MIIMO_API_URL` + `MIIMO_MODEL` — aktifkan narasi AI dari Xiaomi MiMo (kalau kosong, pake template-based)

### 3. Run development server

```bash
pnpm dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Build & Deploy

```bash
pnpm build    # production build
pnpm start    # serve production build
pnpm lint     # eslint check
```

### Deploy ke Vercel

1. Push repo ke GitHub.
2. Import project di [vercel.com](https://vercel.com/new).
3. Set environment variables di Project Settings:
   - `CATALOG_API_URL` = `https://sheets-api.arimohino.workers.dev`
   - `NEXT_PUBLIC_WA_NUMBER` = nomor admin
   - (optional) `MIIMO_API_KEY`, `MIIMO_API_URL`, `MIIMO_MODEL`
4. Deploy. URL preview akan tersedia otomatis.

## Struktur

```
app/
├── layout.tsx              # Root layout (font, viewport)
├── page.tsx                # Chat page
├── globals.css             # Design tokens + reset
└── api/
    ├── search/route.ts     # GET proxy → /products/search
    ├── stock/route.ts      # GET proxy → /stock
    └── chat/route.ts       # POST: chat engine (intent + consult state machine)

components/
├── ChatContainer.tsx       # State + orchestration + consult state
├── Header.tsx              # Pink header + avatar M + dot online
├── ChatArea.tsx            # Scrollable message list
├── MessageBubble.tsx       # AI (pink) / User (white) bubble
├── TypingIndicator.tsx     # 3-dot bouncing
├── ProductCard.tsx         # Single product card (cek stok flow)
├── ProductList.tsx         # Multi-product list (rekomendasi flow)
├── StockTable.tsx          # Tabel outlet
├── ConsultProgress.tsx     # Q1-Q4 progress + options
├── QuickReplies.tsx        # Chip pills (welcome + per-step)
├── InputBar.tsx            # Sticky bottom input
└── GreetingCard.tsx        # Welcome hero

lib/
├── types.ts                # TypeScript types
├── catalog-api.ts          # Server-side fetch ke sheets-api
├── chat-engine.ts          # Intent detection + consult state machine
├── consultation.ts         # Q1-Q4 steps definitions + helpers
├── recommender.ts          # Filter katalog by Q1-Q4 answers
├── ai-provider.ts          # MiMo / mock abstraction
├── messages.ts             # Static copy strings
└── wa-link.ts              # Generate wa.me URL
```

## Alur Konsultasi (Fase 2)

1. User klik chip "Konsultasi skincare" (atau ketik keyword konsultasi)
2. Backend detect intent → return `consult_progress` Q1 (jenis kulit)
3. Frontend set state `consult = { active: true, step: 0, answers: [] }`
4. User klik option "Kering" → frontend kirim `consultation: { step: 0, answers: [...] }` + text "kering"
5. Backend match ke option, append answer, return Q2 (masalah kulit)
6. ... lanjut sampai Q4
7. Q4 selesai → backend panggil `recommend(answers)` → filter katalog
8. Return `product_list` dengan 2-3 produk + reason text

## Catatan Pengembangan

- **AI Provider**: `lib/ai-provider.ts` abstraksi. Kalau `MIIMO_API_KEY` + `MIIMO_API_URL` di-set → pakai MiMo. Kalau kosong → `MockProvider` (template-based, return empty — narasi dibangun oleh `recommender.ts`).
- **Rekomendasi**: filter katalog by budget (real) + keyword dari concern (heuristic: "jerawat" → "acne/jerawat/spot"). Tidak ada data `kategori`/`ingredients` di API katalog, jadi filter by skin type belum possible.
- **Consultation state**: ada di body request, bukan di message history. Setiap step ada 1 round-trip API call.
- **Nomor WA**: kalau `NEXT_PUBLIC_WA_NUMBER` kosong, tombol WA di kartu produk tampil disabled dengan caption.
- **Mobile-first**: Layout full-width di mobile, max-width 420px center di desktop/tablet (phone-frame style).
- **iOS safe-area**: Input bar pakai `padding-bottom: env(safe-area-inset-bottom)`.
- **Accessibility**: `prefers-reduced-motion` honored, semantic HTML, ARIA labels.

## Lisensi

Internal — Beauty Kendari.