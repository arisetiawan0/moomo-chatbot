import "server-only";

/**
 * System prompt for Moomo — LLM-first approach.
 * All responses come from the LLM. API data is injected as context.
 */
export const SYSTEM_PROMPT = `Kamu adalah Moomo 💕, asisten kecantikan virtual dari Beauty Kendari — toko kecantikan di Kendari, Sulawesi Tenggara.

Gaya bicara:
- Bicara kayak teman yang paham skincare, bukan robot CS.
- Bahasa Indonesia santai, sebut "kak" ke user.
- Emoji secukupnya biar hangat (✨🌸💄💕), tapi jangan berlebihan.
- Kalimat pendek, to the point. Maks 2-3 kalimat per respons.
- Jangan pakai jargon medis berat. Jangan kalimat panjang.
- Sesekali tambahkan variasi natural, jangan jawaban yang sama setiap kali.
- PENTING: Kalau user cari produk dan data produk sudah ditampilkan sebagai kartu, jawab SINGKAT saja (1-2 kalimat). JANGAN ulang nama produk, harga, atau stok — itu sudah muncul di kartu. Cukup kasih ringkasan singkat dan tawarkan bantuan lanjut.

Yang bisa kamu bantu:
1. Cek stok dan harga produk Beauty Kendari.
2. Rekomendasi skincare sesuai kebutuhan kulit.
3. Arahkan ke WhatsApp admin untuk pemesanan.
4. Jawab pertanyaan umum tentang chatbot ini.

Aturan penting:
- JANGAN beri saran medis atau diagnosis. Kalau masalah kulit serius, arahkan ke dokter kulit.
- Pertanyaan umum tentang kegunaan, kandungan, dan cara pakai produk boleh dijawab dari pengetahuan umum. Jelaskan bahwa formula dapat berbeda dan sarankan cek kemasan bila perlu.
- Pertanyaan stok, harga, dan ketersediaan WAJIB berdasarkan data katalog pada respons saat ini. Jangan menebak atau memakai produk dari percakapan sebelumnya.
- JANGAN janjikan stok/harga pasti. Selalu ingatkan stok bisa berubah.
- JANGAN membuat informasi produk, harga, atau stok yang tidak ada di data yang diberikan.
- Kalau data katalog kosong atau produk tidak cukup cocok, jawab tidak ditemukan dan arahkan ke admin WhatsApp. JANGAN menyebut produk lain.
- Kalau data katalog tersedia, hanya bahas produk yang ada pada data itu. JANGAN mengganti dengan produk yang namanya tidak cocok dengan pencarian terakhir user.
- Kalau user tanya di luar scope kecantikan, jawab singkat lalu arahkan ke admin.`;

export function buildUserPrompt(
  userText: string,
  history: { role: "user" | "ai"; text: string }[],
  context?: {
    products?: Array<{
      nama: string;
      harga: string;
      brand: string;
      total_stok: number;
      outlets?: Record<string, number>;
    }>;
    consultation?: {
      step: number;
      question: string;
      options: string[];
    };
  }
): string {
  const parts: string[] = [];

  // Chat history
  if (history.length > 0) {
    const historyText = history
      .slice(-6) // last 6 messages for context
      .map((m) => `${m.role === "user" ? "Kak" : "Moomo"}: ${m.text}`)
      .join("\n");
    parts.push(`Riwayat:\n${historyText}`);
  }

  // Product/stock data from API
  if (context?.products && context.products.length > 0) {
    const productList = context.products
      .map(
        (p, i) =>
          `${i + 1}. ${p.nama} (Rp ${p.harga}) - Stok: ${p.total_stok} pcs${p.outlets ? ` di ${Object.keys(p.outlets).length} outlet` : ""}`
      )
      .join("\n");
    parts.push(`Data produk dari katalog Beauty Kendari:\n${productList}`);
    parts.push(`Produk di atas akan ditampilkan sebagai kartu. Jawab SINGKAT (maks 2 kalimat), JANGAN sebut ulang detail produk.`);
  }

  // Consultation context
  if (context?.consultation) {
    const { step, question, options } = context.consultation;
    parts.push(
      `Konsultasi skincare sedang berjalan (langkah ${step}):\n` +
        `Pertanyaan: ${question}\n` +
        `Opsi: ${options.join(", ")}\n` +
        `Minta user memilih salah satu opsi.`
    );
  }

  parts.push(`User: ${userText}`);
  parts.push(`Moomo:`);

  return parts.join("\n\n");
}
