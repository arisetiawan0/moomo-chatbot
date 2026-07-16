export interface Product {
  barcode: string;
  nama: string;
  harga: string;
  brand: string;
  total_stok: number;
  description?: string;
  benefits?: string | string[];
  usage?: string;
  ingredients?: string | string[];
  skin_type?: string | string[];
  concern_tags?: string | string[];
  category?: string;
}

export interface ProductDetail extends Product {
  outlets: Record<string, number>;
}

export type MessageRole = "user" | "ai";

export type QuickReplyOption = {
  id: string;
  label: string;
  icon?: "search" | "sparkles";
  value?: string;
};

export type ProductListItem = {
  product: ProductDetail;
  reason: string;
  wa_url?: string;
  /** Kalau pesan WA dinonaktifkan, alasan singkat untuk user */
  wa_disabled_reason?: string;
  usage_note?: string;
};

export type MessageContent =
  | { type: "text"; text: string }
  | {
      type: "product";
      product: ProductDetail;
      intro?: string;
      wa_url?: string;
    }
  | {
      type: "product_list";
      products: ProductListItem[];
      intro: string;
    }
  | {
      type: "product_detail";
      intro: string;
      item: ProductListItem;
      detailText: string;
      usageText: string;
      skinText: string;
      stockText: string;
      similarProducts: ProductListItem[];
      adminUrl?: string;
      actions: QuickReplyOption[];
    }
  | {
      type: "consult_progress";
      stepId: string;
      step: number;
      total: number;
      question: string;
      helper?: string;
      options: QuickReplyOption[];
      multiSelect?: boolean;
      maxSelect?: number;
      answers: { question: string; answer: string }[];
    }
  | {
      type: "actions";
      intro?: string;
      options: QuickReplyOption[];
    };

export interface Message {
  id: string;
  role: MessageRole;
  content: MessageContent;
  timestamp: number;
}

export type ConsultationType =
  | "skincare"
  | "makeup"
  | "bodycare"
  | "haircare"
  | "budget"
  | "stock";

export interface ConsultProfile {
  consultationType: ConsultationType | "";
  skinType: string;
  concerns: string[];
  severity: string;
  currentProducts: string[];
  avoidedIngredients: string[];
  budget: string;
  recommendationType: string;
  selectedOutlet: string;
  safeMode: boolean;
}

export interface ChatRequestBody {
  messages: { role: MessageRole; text: string }[];
}

export interface ChatResponse {
  reply: MessageContent;
}

export interface RecommendRequestBody {
  profile: ConsultProfile;
  mode?: "initial" | "cheaper" | "more";
  excludeBarcodes?: string[];
  /** Untuk mode "cheaper": hanya produk di bawah harga ini */
  cheaperThan?: number;
}

export interface RecommendResponse {
  ok: boolean;
  reply: MessageContent;
  meta?: {
    barcodes: string[];
    minPrice: number;
  };
}
