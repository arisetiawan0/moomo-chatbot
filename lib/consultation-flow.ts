import type {
  ConsultProfile,
  ConsultationType,
  MessageContent,
  QuickReplyOption,
} from "./types";
import {
  SKIN_TYPES,
  CONCERNS,
  SEVERITIES,
  CURRENT_PRODUCTS,
  AVOIDED_INGREDIENTS,
  BUDGETS,
  RECOMMENDATION_TYPES,
  FALLBACK_OUTLETS,
  labelFor,
  labelsFor,
} from "./consultation-types";

export type SkincareStepId =
  | "skin_type"
  | "skin_diagnostic"
  | "concerns"
  | "severity"
  | "current_products"
  | "avoid"
  | "budget"
  | "rec_type"
  | "outlet";

/** Urutan step utama (diagnostic adalah sub-step dari skin_type) */
const MAIN_STEP_ORDER: SkincareStepId[] = [
  "skin_type",
  "concerns",
  "severity",
  "current_products",
  "avoid",
  "budget",
  "rec_type",
  "outlet",
];

export const STEP_LABELS: Record<SkincareStepId, string> = {
  skin_type: "Jenis kulit",
  skin_diagnostic: "Jenis kulit",
  concerns: "Masalah kulit",
  severity: "Tingkat masalah",
  current_products: "Produk saat ini",
  avoid: "Bahan dihindari",
  budget: "Budget",
  rec_type: "Tipe rekomendasi",
  outlet: "Outlet",
};

export const TOTAL_STEPS = MAIN_STEP_ORDER.length;

function stepNumber(stepId: SkincareStepId): number {
  if (stepId === "skin_diagnostic") return 1;
  const idx = MAIN_STEP_ORDER.indexOf(stepId);
  return idx === -1 ? 1 : idx + 1;
}

function toOptions(
  prefix: string,
  items: ReadonlyArray<{ value: string; label: string }>
): QuickReplyOption[] {
  return items.map((o) => ({
    id: `${prefix}_${o.value}`,
    label: o.label,
    value: o.value,
  }));
}

const DIAGNOSTIC_OPTIONS: QuickReplyOption[] = [
  { id: "diag_oily", label: "Mengkilap semua", value: "berminyak" },
  { id: "diag_dry", label: "Ketarik/kering", value: "kering" },
  {
    id: "diag_combo",
    label: "T-zone berminyak tapi pipi normal/kering",
    value: "kombinasi",
  },
  { id: "diag_normal", label: "Biasa saja", value: "normal" },
  { id: "diag_sensitive", label: "Mudah merah/perih", value: "sensitif" },
];

interface StepDef {
  question: string;
  helper?: string;
  options: QuickReplyOption[];
  multiSelect?: boolean;
  maxSelect?: number;
}

function stepDef(
  stepId: SkincareStepId,
  outletOptions?: QuickReplyOption[]
): StepDef {
  switch (stepId) {
    case "skin_type":
      return {
        question: "Jenis kulit kakak apa?",
        helper: "Ini bantu Moomo pilih produk yang paling cocok 🎀",
        options: toOptions("skin", SKIN_TYPES),
      };
    case "skin_diagnostic":
      return {
        question:
          "Kalau setelah cuci muka 1–2 jam, wajah kakak biasanya terasa bagaimana?",
        helper: "Biar Moomo bisa tebak jenis kulit kakak 🔍",
        options: DIAGNOSTIC_OPTIONS,
      };
    case "concerns":
      return {
        question: "Masalah utama yang ingin dibantu?",
        helper: "Boleh pilih maksimal 2 ya kak 💕",
        options: toOptions("concern", CONCERNS),
        multiSelect: true,
        maxSelect: 2,
      };
    case "severity":
      return {
        question: "Seberapa berat masalahnya?",
        options: toOptions("sev", SEVERITIES),
      };
    case "current_products":
      return {
        question: "Produk yang sedang kakak pakai sekarang?",
        helper: "Boleh pilih lebih dari satu ya 🌸",
        options: toOptions("cur", CURRENT_PRODUCTS),
        multiSelect: true,
        maxSelect: CURRENT_PRODUCTS.length,
      };
    case "avoid":
      return {
        question: "Ada bahan yang biasanya tidak cocok/alergi?",
        options: toOptions("avoid", AVOIDED_INGREDIENTS),
      };
    case "budget":
      return {
        question: "Budget kakak berapa?",
        helper: "Biar Moomo rekomendasi yang sesuai kantong 😊",
        options: toOptions("budget", BUDGETS),
      };
    case "rec_type":
      return {
        question: "Kakak mau rekomendasi seperti apa?",
        options: toOptions("rec", RECOMMENDATION_TYPES),
      };
    case "outlet":
      return {
        question: "Kakak mau cek stok outlet mana?",
        options:
          outletOptions && outletOptions.length > 0
            ? outletOptions
            : toOptions("outlet", FALLBACK_OUTLETS),
      };
  }
}

/** Recap jawaban untuk ditampilkan di kartu pertanyaan */
function recapFor(profile: ConsultProfile): { question: string; answer: string }[] {
  const recap: { question: string; answer: string }[] = [];
  if (profile.skinType)
    recap.push({ question: "Jenis kulit", answer: labelFor(profile.skinType) });
  if (profile.concerns.length > 0)
    recap.push({ question: "Masalah", answer: labelsFor(profile.concerns) });
  if (profile.severity)
    recap.push({ question: "Tingkat", answer: labelFor(profile.severity) });
  if (profile.currentProducts.length > 0)
    recap.push({
      question: "Produk saat ini",
      answer: labelsFor(profile.currentProducts),
    });
  if (profile.avoidedIngredients.length > 0)
    recap.push({
      question: "Dihindari",
      answer: labelsFor(profile.avoidedIngredients),
    });
  if (profile.budget)
    recap.push({ question: "Budget", answer: labelFor(profile.budget) });
  if (profile.recommendationType)
    recap.push({
      question: "Rekomendasi",
      answer: labelFor(profile.recommendationType),
    });
  return recap;
}

export function buildStepContent(
  stepId: SkincareStepId,
  profile: ConsultProfile,
  outletOptions?: QuickReplyOption[]
): MessageContent {
  const def = stepDef(stepId, outletOptions);
  return {
    type: "consult_progress",
    stepId,
    step: stepNumber(stepId),
    total: TOTAL_STEPS,
    question: def.question,
    helper: def.helper,
    options: def.options,
    multiSelect: def.multiSelect,
    maxSelect: def.maxSelect,
    answers: recapFor(profile),
  };
}

export const CONSULT_GREETING =
  "Hai kak, aku bantu carikan produk yang paling cocok ya ✨\nKakak mau konsultasi untuk apa?";

export const CONSULT_TYPE_OPTIONS: QuickReplyOption[] = [
  { id: "ctype_skincare", label: "Skincare wajah", value: "skincare" },
  { id: "ctype_makeup", label: "Makeup", value: "makeup" },
  { id: "ctype_bodycare", label: "Body care", value: "bodycare" },
  { id: "ctype_haircare", label: "Hair care", value: "haircare" },
  { id: "ctype_budget", label: "Cari produk sesuai budget", value: "budget" },
  { id: "ctype_stock", label: "Tanya stok produk", value: "stock" },
];

export function buildConsultMenuContent(): MessageContent {
  return {
    type: "actions",
    intro: CONSULT_GREETING,
    options: CONSULT_TYPE_OPTIONS,
  };
}

/** Placeholder untuk tipe konsultasi yang belum didukung penuh */
export function placeholderTextFor(type: ConsultationType): string {
  switch (type) {
    case "makeup":
      return "Konsultasi makeup lengkap segera hadir kak 💄 Sementara ini, ketik nama produk atau brand makeup yang kakak cari (misal: “Implora lip cream”), nanti Moomo cek stok dan harganya ya!";
    case "bodycare":
      return "Konsultasi body care lengkap segera hadir kak 🧴 Sementara ini, ketik produk body care yang kakak cari (misal: “Ayumi lotion”), nanti Moomo bantu cek stoknya ya!";
    case "haircare":
      return "Konsultasi hair care lengkap segera hadir kak 💇‍♀️ Sementara ini, ketik produk hair care yang kakak cari, nanti Moomo bantu cek stok dan harganya ya!";
    case "budget":
      return "Boleh kak! Ketik jenis produk plus budget-nya ya, misal: “serum di bawah 50rb” atau “sunscreen 100 ribuan”. Nanti Moomo cariin yang paling pas 💰";
    case "stock":
      return "Sebutin nama produk atau brand yang mau dicek ya kak, misalnya:\n\n✨ Ayumi lotion\n✨ Implora\n✨ Wardah sunscreen\n\nKetik salah satu atau nama produk lain 😊";
    default:
      return "";
  }
}

export interface AnswerResult {
  profile: ConsultProfile;
  /** Step berikutnya, atau "done" kalau interview selesai */
  next: SkincareStepId | "done";
  /** Pesan bot tambahan sebelum pertanyaan berikutnya (mis. warning safe mode) */
  notices: string[];
}

export const SAFE_MODE_WARNING =
  "Untuk kondisi yang cukup parah, aku sarankan konsultasi dengan admin atau tenaga profesional dulu ya kak 🙏 Aku tetap bisa bantu rekomendasikan produk basic yang lebih aman seperti gentle cleanser, moisturizer, dan sunscreen.";

export function applyAnswer(
  profile: ConsultProfile,
  stepId: SkincareStepId,
  values: string[]
): AnswerResult {
  const next = (p: ConsultProfile, n: SkincareStepId | "done", notices: string[] = []) => ({
    profile: p,
    next: n,
    notices,
  });
  const v = values[0] ?? "";

  switch (stepId) {
    case "skin_type":
      if (v === "tidak_tahu") {
        return next(profile, "skin_diagnostic");
      }
      return next({ ...profile, skinType: v }, "concerns");
    case "skin_diagnostic":
      return next(
        { ...profile, skinType: v },
        "concerns",
        [`Oke, sepertinya jenis kulit kakak ${labelFor(v).toLowerCase()} ya ✨`]
      );
    case "concerns": {
      const concerns = values.includes("none")
        ? ["none"]
        : values.slice(0, 2);
      return next({ ...profile, concerns }, "severity");
    }
    case "severity": {
      const safeMode = v === "parah";
      return next(
        { ...profile, severity: v, safeMode },
        "current_products",
        safeMode ? [SAFE_MODE_WARNING] : []
      );
    }
    case "current_products": {
      const current = values.includes("none") ? ["none"] : values;
      return next({ ...profile, currentProducts: current }, "avoid");
    }
    case "avoid": {
      const avoided = v === "none" || v === "tidak_tahu" ? [] : [v];
      return next({ ...profile, avoidedIngredients: avoided }, "budget");
    }
    case "budget":
      return next({ ...profile, budget: v }, "rec_type");
    case "rec_type":
      return next({ ...profile, recommendationType: v }, "outlet");
    case "outlet":
      return next({ ...profile, selectedOutlet: v }, "done");
  }
}

/** ===== Free-text fallback: map ketikan user ke opsi terdekat ===== */

const FREE_TEXT_SYNONYMS: Partial<Record<SkincareStepId, Record<string, string>>> = {
  skin_type: {
    minyak: "berminyak",
    minyakan: "berminyak",
    oily: "berminyak",
    berminyak: "berminyak",
    kering: "kering",
    dry: "kering",
    kombinasi: "kombinasi",
    combo: "kombinasi",
    sensitif: "sensitif",
    sensitive: "sensitif",
    normal: "normal",
    biasa: "normal",
    bingung: "tidak_tahu",
    "tidak tahu": "tidak_tahu",
    "gak tau": "tidak_tahu",
    "ga tau": "tidak_tahu",
    "nggak tau": "tidak_tahu",
  },
  skin_diagnostic: {
    mengkilap: "berminyak",
    kilap: "berminyak",
    minyak: "berminyak",
    ketarik: "kering",
    kering: "kering",
    "t-zone": "kombinasi",
    tzone: "kombinasi",
    biasa: "normal",
    merah: "sensitif",
    perih: "sensitif",
  },
  concerns: {
    jerawat: "jerawat",
    jerawatan: "jerawat",
    acne: "jerawat",
    bekas: "bekas_jerawat",
    kusam: "kusam",
    komedo: "komedo",
    flek: "flek",
    noda: "flek",
    pori: "pori",
    kering: "kulit_kering",
    minyak: "minyak_berlebih",
    minyakan: "minyak_berlebih",
    bruntus: "bruntusan",
    bruntusan: "bruntusan",
  },
  severity: {
    ringan: "ringan",
    dikit: "ringan",
    sedang: "sedang",
    lumayan: "sedang",
    parah: "parah",
    banget: "parah",
  },
  avoid: {
    alkohol: "alkohol_fragrance",
    alcohol: "alkohol_fragrance",
    fragrance: "alkohol_fragrance",
    parfum: "alkohol_fragrance",
    niacinamide: "niacinamide",
    "vitamin c": "vitamin_c",
    "vit c": "vitamin_c",
    retinol: "retinol",
    aha: "aha_bha",
    bha: "aha_bha",
    "tidak ada": "none",
    gak: "none",
    ga: "none",
    nggak: "none",
  },
  budget: {
    murah: "lt50",
    "50": "lt50",
    "50rb": "lt50",
    "100": "50_100",
    "100rb": "50_100",
    "200": "100_200",
    "200rb": "100_200",
    bebas: "any",
    berapa: "any",
    "yang penting cocok": "any",
  },
};

export function mapFreeText(
  stepId: SkincareStepId,
  text: string,
  options: QuickReplyOption[]
): string[] | null {
  const normalized = text.toLowerCase().trim();
  if (!normalized) return null;

  // 1. Exact/substring match ke label atau value opsi
  for (const opt of options) {
    const label = opt.label.toLowerCase();
    if (
      normalized === label ||
      normalized === (opt.value ?? "").toLowerCase() ||
      (label.length >= 4 && normalized.includes(label))
    ) {
      return [opt.value ?? opt.label];
    }
  }

  // 2. Kamus sinonim per step (bisa kena lebih dari satu untuk multi-select)
  const dict = FREE_TEXT_SYNONYMS[stepId];
  if (dict) {
    const hits = new Set<string>();
    for (const [key, value] of Object.entries(dict)) {
      if (normalized.includes(key)) hits.add(value);
    }
    if (hits.size > 0) return Array.from(hits).slice(0, 2);
  }

  return null;
}

/** ===== Safety / disclaimer ===== */

const SAFETY_KEYWORDS = [
  "iritasi",
  "perih",
  "panas",
  "terbakar",
  "bengkak",
  "alergi parah",
  "hamil",
  "menyusui",
  "busui",
  "bumil",
  "dokter kulit",
  "obat dokter",
  "treatment dokter",
  "jerawat parah",
  "meradang",
  "bernanah",
];

export function detectSafetyConcern(text: string): boolean {
  const normalized = text.toLowerCase();
  return SAFETY_KEYWORDS.some((k) => normalized.includes(k));
}

export const SAFETY_DISCLAIMER =
  "Kalau ada iritasi, reaksi alergi, sedang hamil/menyusui, atau dalam perawatan dokter, sebaiknya konsultasi dulu ke admin atau tenaga profesional ya kak 🙏 Moomo hanya bisa bantu saranin produk basic yang gentle, bukan saran medis.";

/** ===== Summary ===== */

export function buildSummaryText(profile: ConsultProfile): string {
  const lines = [
    "Oke kak, aku rangkum dulu ya:",
    `- Jenis kulit: ${labelFor(profile.skinType)}`,
    `- Masalah utama: ${labelsFor(profile.concerns)}`,
    `- Tingkat masalah: ${labelFor(profile.severity)}`,
    `- Budget: ${labelFor(profile.budget)}`,
    `- Outlet: ${labelFor(profile.selectedOutlet)}`,
    `- Tipe rekomendasi: ${labelFor(profile.recommendationType)}`,
    "",
    "Aku carikan produk yang paling cocok dulu ya ✨",
  ];
  return lines.join("\n");
}

/** ===== Follow-up actions setelah rekomendasi ===== */

export const FOLLOW_UP_OPTIONS: QuickReplyOption[] = [
  { id: "act_cheaper", label: "Cari alternatif lebih murah" },
  { id: "act_more", label: "Tampilkan produk lain" },
  { id: "act_routine", label: "Buatkan urutan pemakaian" },
  { id: "act_admin", label: "Konsultasi dengan admin" },
  { id: "act_restart", label: "Ulangi konsultasi" },
];

export function buildFollowUpContent(): MessageContent {
  return {
    type: "actions",
    intro: "Mau lanjut gimana kak?",
    options: FOLLOW_UP_OPTIONS,
  };
}
