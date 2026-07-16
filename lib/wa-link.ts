export function buildWhatsAppLink(
  product: { nama: string; harga: string },
  outlet?: string
): string {
  // Client-safe: baca dari public env atau fallback kosong
  const number =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_WA_NUMBER || ""
      : "";

  if (!number) return "";

  const message = [
    "Halo kak Beauty Kendari! 👋",
    "",
    "Saya mau tanya/pesan produk ini:",
    "",
    `📦 Nama: ${product.nama}`,
    `💰 Harga: Rp ${product.harga}`,
    outlet ? `🏪 Outlet: ${outlet}` : null,
    "",
    "Terima kasih!",
  ]
    .filter(Boolean)
    .join("\n");

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
