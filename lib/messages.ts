export const messages = {
  greeting:
    "Halo kak! Aku Moomo, asisten Beauty Kendari 💄 Mau cek stok produk, tanya harga, atau butuh rekomendasi skincare yang cocok? Yuk, aku bantu! ✨",

  productNotFound:
    "Hmm, aku nggak nemu produk itu nih kak 🤔 Coba ketik nama brand-nya atau nama produk yang lebih lengkap ya, biar aku bisa bantu cariin!",

  apiError:
    "Ups, ada gangguan nih kak 🙏 Coba lagi beberapa saat, atau langsung chat admin via WhatsApp ya.",

  fallback:
    "Aku belum nangkep maksudnya nih kak 😅 Bisa tolong ketik ulang? Atau pilih salah satu opsi di atas ya!",

  stockAllEmpty:
    "Sayang sekali kak, stok produk ini sedang kosong di semua outlet 😔 Mau aku carikan produk serupa yang masih tersedia?",

  introSearch: (keyword: string) =>
    `🔍 Hasil pencarian untuk "${keyword}" nih kak:`,

  multipleResults:
    "Aku nemu beberapa produk yang mirip kak. Ini yang paling relevan ya:",

  consultIntro:
    "Oke kak, aku bantu konsultasi skincare ya! 💕 Aku perlu tau beberapa hal dulu biar rekomendasinya pas:",

  consultEmpty:
    "Belum ada rekomendasi yang pas nih kak 🤔 Coba ubah budget atau pilihan ingredients yang dihindari ya!",

  consultReset: "Oke kak, konsultasi di-reset ya 🌸 Mau mulai ulang dari awal?",
} as const;