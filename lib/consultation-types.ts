import type { ConsultProfile } from "./types";

export const SKIN_TYPES = [
  { value: "normal", label: "Normal" },
  { value: "berminyak", label: "Berminyak" },
  { value: "kering", label: "Kering" },
  { value: "kombinasi", label: "Kombinasi" },
  { value: "sensitif", label: "Sensitif" },
  { value: "tidak_tahu", label: "Tidak tahu" },
] as const;

export const CONCERNS = [
  { value: "jerawat", label: "Jerawat" },
  { value: "bekas_jerawat", label: "Bekas jerawat" },
  { value: "kusam", label: "Kusam" },
  { value: "komedo", label: "Komedo" },
  { value: "flek", label: "Flek/noda hitam" },
  { value: "pori", label: "Pori-pori" },
  { value: "kulit_kering", label: "Kulit kering" },
  { value: "minyak_berlebih", label: "Minyak berlebih" },
  { value: "bruntusan", label: "Bruntusan" },
  { value: "none", label: "Tidak ada masalah khusus" },
] as const;

export const SEVERITIES = [
  { value: "ringan", label: "Ringan" },
  { value: "sedang", label: "Sedang" },
  { value: "parah", label: "Cukup parah" },
] as const;

export const CURRENT_PRODUCTS = [
  { value: "none", label: "Belum pakai skincare" },
  { value: "facial_wash", label: "Facial wash" },
  { value: "toner", label: "Toner" },
  { value: "serum", label: "Serum" },
  { value: "moisturizer", label: "Moisturizer" },
  { value: "sunscreen", label: "Sunscreen" },
  { value: "paket", label: "Paket skincare tertentu" },
] as const;

export const AVOIDED_INGREDIENTS = [
  { value: "none", label: "Tidak ada" },
  { value: "alkohol_fragrance", label: "Alkohol/fragrance" },
  { value: "niacinamide", label: "Niacinamide" },
  { value: "vitamin_c", label: "Vitamin C" },
  { value: "retinol", label: "Retinol" },
  { value: "aha_bha", label: "AHA/BHA" },
  { value: "tidak_tahu", label: "Tidak tahu" },
] as const;

export const BUDGETS = [
  { value: "lt50", label: "Di bawah Rp50.000" },
  { value: "50_100", label: "Rp50.000 – Rp100.000" },
  { value: "100_200", label: "Rp100.000 – Rp200.000" },
  { value: "any", label: "Bebas, yang penting cocok" },
] as const;

export const RECOMMENDATION_TYPES = [
  { value: "single", label: "1 produk utama" },
  { value: "basic_routine", label: "Basic skincare routine" },
  { value: "full_package", label: "Paket lengkap" },
] as const;

export const FALLBACK_OUTLETS = [
  { value: "all", label: "Semua outlet" },
  { value: "nearest", label: "Outlet terdekat" },
  { value: "Beauty Kendari pusat", label: "Beauty Kendari pusat" },
] as const;

const ALL_LABELS: Record<string, string> = Object.fromEntries(
  [
    ...SKIN_TYPES,
    ...CONCERNS,
    ...SEVERITIES,
    ...CURRENT_PRODUCTS,
    ...AVOIDED_INGREDIENTS,
    ...BUDGETS,
    ...RECOMMENDATION_TYPES,
    ...FALLBACK_OUTLETS,
  ].map((o) => [o.value, o.label])
);

export function labelFor(value: string): string {
  return ALL_LABELS[value] ?? value;
}

export function labelsFor(values: string[]): string {
  return values.length > 0 ? values.map(labelFor).join(", ") : "-";
}

export function budgetRange(
  budget: string
): { min: number; max: number } | null {
  switch (budget) {
    case "lt50":
      return { min: 0, max: 50000 };
    case "50_100":
      return { min: 50000, max: 100000 };
    case "100_200":
      return { min: 100000, max: 200000 };
    default:
      return null;
  }
}

export function emptyProfile(): ConsultProfile {
  return {
    consultationType: "",
    skinType: "",
    concerns: [],
    severity: "",
    currentProducts: [],
    avoidedIngredients: [],
    budget: "",
    recommendationType: "",
    selectedOutlet: "",
    safeMode: false,
  };
}
