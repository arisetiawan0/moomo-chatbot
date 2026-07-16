"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import type {
  Message,
  MessageContent,
  QuickReplyOption,
  MessageRole,
  ConsultProfile,
  ProductListItem,
  ConsultationType,
} from "@/lib/types";
import { messages as staticMessages } from "@/lib/messages";
import { emptyProfile, labelFor } from "@/lib/consultation-types";
import {
  buildStepContent,
  buildConsultMenuContent,
  buildFollowUpContent,
  applyAnswer,
  mapFreeText,
  placeholderTextFor,
  buildSummaryText,
  detectSafetyConcern,
  SAFETY_DISCLAIMER,
  type SkincareStepId,
} from "@/lib/consultation-flow";
import { tagProduct } from "@/lib/product-tags";
import { ChatArea } from "./ChatArea";
import { InputBar } from "./InputBar";
import { QuickReplies } from "./QuickReplies";
import {
  deriveSessionTitle,
  emptyConsult,
  type ChatSession,
  type ConsultState,
  type LastRecommendation,
  type LastProductDetail,
} from "./useChatSessions";

const INITIAL_QUICK_REPLIES: QuickReplyOption[] = [
  { id: "stock", label: "Cek stok produk", icon: "search" },
  { id: "consult", label: "Konsultasi skincare", icon: "sparkles" },
];

const PRODUCT_DETAIL_ACTIONS: QuickReplyOption[] = [
  { id: "pd_stock", label: "Lihat stok per outlet" },
  { id: "pd_usage", label: "Cara pakai" },
  { id: "pd_skin", label: "Cocok untuk kulit apa?" },
  { id: "pd_alternatives", label: "Cari alternatif serupa" },
  { id: "pd_admin", label: "Konsultasi dengan admin" },
];

const MAIN_STEP_LABELS = [
  "Jenis kulit",
  "Masalah kulit",
  "Tingkat masalah",
  "Produk saat ini",
  "Bahan dihindari",
  "Budget",
  "Tipe rekomendasi",
  "Outlet",
];

let msgCounter = 0;
function nextId(): string {
  msgCounter += 1;
  return `m-${Date.now()}-${msgCounter}`;
}

function buildMessage(role: MessageRole, content: MessageContent): Message {
  return { id: nextId(), role, content, timestamp: Date.now() };
}

function isRenderableProductItem(item?: ProductListItem): item is ProductListItem {
  return Boolean(item?.product?.barcode && item.product.nama);
}

interface ChatScreenProps {
  session: ChatSession;
  onUpdate: (updates: Partial<Omit<ChatSession, "id" | "createdAt">>) => void;
}

export function ChatScreen({ session, onUpdate }: ChatScreenProps) {
  const [messages, setMessages] = useState<Message[]>(session.messages);
  const [quickReplies, setQuickReplies] = useState<QuickReplyOption[]>(
    INITIAL_QUICK_REPLIES
  );
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const typingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [consult, setConsult] = useState<ConsultState>(session.consult);
  const [outletOptions, setOutletOptions] = useState<QuickReplyOption[] | null>(
    null
  );
  const skipFirstUpdateRef = useRef(true);

  // Keep a live ref of consult so async flows read the latest profile.
  const consultRef = useRef(consult);
  useEffect(() => {
    consultRef.current = consult;
  }, [consult]);

  // Sync internal state when session prop changes (e.g. after localStorage hydration).
  const prevSessionIdRef = useRef(session.id);
  useEffect(() => {
    if (prevSessionIdRef.current !== session.id) {
      prevSessionIdRef.current = session.id;
      setMessages(session.messages);
      setConsult(session.consult);
      skipFirstUpdateRef.current = true;
      setQuickReplies(session.messages.length > 0 ? [] : INITIAL_QUICK_REPLIES);
    }
  }, [session.id, session.messages, session.consult]);

  // Persist changes back to the active session.
  useEffect(() => {
    if (skipFirstUpdateRef.current) {
      skipFirstUpdateRef.current = false;
      return;
    }
    onUpdate({
      messages,
      consult,
      title: deriveSessionTitle(messages),
    });
  }, [messages, consult, onUpdate]);

  const showWelcome = messages.length === 0 && !consult.active;

  const appendAi = useCallback((content: MessageContent) => {
    setMessages((prev) => [...prev, buildMessage("ai", content)]);
  }, []);

  const appendUser = useCallback((text: string) => {
    setMessages((prev) => [
      ...prev,
      buildMessage("user", { type: "text", text }),
    ]);
  }, []);

  /** Progressively reveal text with a typing animation. */
  const typeText = useCallback((fullText: string): Promise<void> => {
    return new Promise((resolve) => {
      const CHARS_PER_TICK = 3;
      const TICK_MS = 20;
      let idx = 0;
      setStreamingText("");
      if (typingRef.current) clearInterval(typingRef.current);
      typingRef.current = setInterval(() => {
        idx += CHARS_PER_TICK;
        if (idx >= fullText.length) {
          setStreamingText(fullText);
          if (typingRef.current) clearInterval(typingRef.current);
          typingRef.current = null;
          resolve();
        } else {
          setStreamingText(fullText.slice(0, idx));
        }
      }, TICK_MS);
    });
  }, []);

  // Prefetch outlet options once, used for the last interview step.
  const fetchOutlets = useCallback(async () => {
    if (outletOptions !== null) return;
    try {
      const res = await fetch("/api/outlets");
      const json: { ok?: boolean; outlets?: string[] } = await res.json();
      const names = Array.isArray(json.outlets) ? json.outlets : [];
      if (names.length > 0) {
        setOutletOptions([
          { id: "outlet_all", label: "Semua outlet", value: "all" },
          ...names.map((n) => ({
            id: `outlet_${n}`,
            label: n,
            value: n,
          })),
        ]);
      } else {
        setOutletOptions([]);
      }
    } catch {
      setOutletOptions([]);
    }
  }, [outletOptions]);

  /** Call recommendation API and render results + follow-up actions. */
  const runRecommendation = useCallback(
    async (
      profile: ConsultProfile,
      mode: "initial" | "cheaper" | "more",
      opts: { excludeBarcodes?: string[]; cheaperThan?: number }
    ) => {
      setIsLoading(true);
      setQuickReplies([]);
      try {
        const res = await fetch("/api/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile, mode, ...opts }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: {
          ok?: boolean;
          reply?: MessageContent;
          meta?: { barcodes: string[]; minPrice: number };
        } = await res.json();
        const reply = json.reply;
        if (!reply) throw new Error("Empty reply");

        if (
          reply.type === "product_list" &&
          Array.isArray(reply.products) &&
          reply.products.some(isRenderableProductItem)
        ) {
          const safeReply = {
            ...reply,
            products: reply.products.filter(isRenderableProductItem),
          };
          if (reply.intro) {
            await typeText(reply.intro);
            setStreamingText("");
          }
          appendAi(safeReply);
          const shownBarcodes = [
            ...(opts.excludeBarcodes ?? []),
            ...(json.meta?.barcodes ?? []),
          ];
          const lastRec: LastRecommendation = {
            barcodes: json.meta?.barcodes ?? [],
            shownBarcodes: Array.from(new Set(shownBarcodes)),
            minPrice: json.meta?.minPrice ?? 0,
            products: safeReply.products,
          };
          setConsult((prev) => ({ ...prev, lastRec }));
          appendAi(buildFollowUpContent());
        } else if (reply.type === "product_detail") {
          appendAi(reply);
          const lastProductDetail: LastProductDetail = {
            item: reply.item,
            usageText: reply.usageText,
            skinText: reply.skinText,
            stockText: reply.stockText,
            similarProducts: reply.similarProducts,
            adminUrl: reply.adminUrl,
          };
          setConsult((prev) => ({ ...prev, lastProductDetail }));
        } else if (reply.type === "text") {
          await typeText(reply.text);
          setStreamingText("");
          appendAi(reply);
          appendAi(buildFollowUpContent());
        } else {
          appendAi(reply);
        }
      } catch (err) {
        console.error("[chat] recommend error", err);
        appendAi({ type: "text", text: staticMessages.apiError });
      } finally {
        setIsLoading(false);
      }
    },
    [appendAi, typeText]
  );

  /** Shared transition: apply an answer and move to next step or finish. */
  const advanceConsult = useCallback(
    (values: string[], stepId: SkincareStepId) => {
      const current = consultRef.current;
      const { profile, next, notices } = applyAnswer(
        current.profile,
        stepId,
        values
      );
      notices.forEach((n) => appendAi({ type: "text", text: n }));

      if (next === "done") {
        setConsult((prev) => ({
          active: false,
          stepId: null,
          profile,
          lastRec: prev.lastRec,
        }));
        appendAi({ type: "text", text: buildSummaryText(profile) });
        void runRecommendation(profile, "initial", {});
      } else {
        setConsult((prev) => ({ ...prev, active: true, stepId: next, profile }));
        appendAi(
          buildStepContent(next, profile, outletOptions ?? undefined)
        );
      }
    },
    [appendAi, runRecommendation, outletOptions]
  );

  /** Chip / multi-select answer from the ConsultProgress card. */
  const handleConsultAnswer = useCallback(
    (values: string[], labels: string[], stepId: string) => {
      if (values.length === 0) return;
      appendUser(labels.join(", "));
      advanceConsult(values, stepId as SkincareStepId);
    },
    [appendUser, advanceConsult]
  );

  const startSkincare = useCallback(() => {
    const profile: ConsultProfile = {
      ...emptyProfile(),
      consultationType: "skincare",
    };
    setConsult({ active: true, stepId: "skin_type", profile });
    appendAi(buildStepContent("skin_type", profile));
    void fetchOutlets();
  }, [appendAi, fetchOutlets]);

  const buildAdminWaUrl = useCallback((profile: ConsultProfile): string => {
    const number = process.env.NEXT_PUBLIC_WA_NUMBER || "";
    if (!number) return "";
    const message = [
      "Halo admin Beauty Kendari, saya baru konsultasi dengan Moomo AI 💕",
      "",
      `Jenis kulit: ${labelFor(profile.skinType)}`,
      `Masalah: ${profile.concerns.map(labelFor).join(", ") || "-"}`,
      `Tingkat: ${labelFor(profile.severity)}`,
      `Budget: ${labelFor(profile.budget)}`,
      "",
      "Boleh dibantu rekomendasi lanjutannya kak?",
    ].join("\n");
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }, []);

  /** Build a simple AM/PM routine from the last recommended products. */
  const buildRoutineText = useCallback(
    (products: ProductListItem[]): string => {
      const byCat: Record<string, string> = {};
      for (const item of products) {
        const cat = tagProduct(item.product).category;
        if (!byCat[cat]) byCat[cat] = item.product.nama;
      }
      const cleanser = byCat.cleanser ?? "Facial wash yang lembut";
      const moisturizer = byCat.moisturizer ?? "Moisturizer";
      const sunscreen = byCat.sunscreen ?? "Sunscreen SPF 30+";
      const treatment = byCat.serum ?? byCat.toner ?? null;

      const morning = [
        `1. ${cleanser}`,
        `2. ${moisturizer}`,
        `3. ${sunscreen}`,
      ];
      const night = [
        `1. ${cleanser}`,
        treatment ? `2. ${treatment}` : null,
        `${treatment ? 3 : 2}. ${moisturizer}`,
      ].filter(Boolean);

      return [
        "Ini urutan pemakaian yang Moomo saranin ya kak ✨",
        "",
        "☀️ Pagi:",
        ...morning,
        "",
        "🌙 Malam:",
        ...night,
        "",
        "Mulai pelan-pelan ya kak, kalau ada produk baru pakai 2-3x seminggu dulu 💕",
      ].join("\n");
    },
    []
  );

  /** Handle clicks on `actions` messages (consult-type menu + follow-ups). */
  const handleAction = useCallback(
    (option: QuickReplyOption) => {
      const id = option.id;

      // Consultation type menu
      if (id.startsWith("ctype_")) {
        appendUser(option.label);
        const type = (option.value ?? "") as ConsultationType;
        if (type === "skincare") {
          startSkincare();
        } else {
          appendAi({ type: "text", text: placeholderTextFor(type) });
        }
        return;
      }

      // Follow-up actions
      const current = consultRef.current;
      const profile = current.profile;
      const lastRec = current.lastRec;
      const lastProductDetail = current.lastProductDetail;

      if (id.startsWith("pd_")) {
        appendUser(option.label);
        if (!lastProductDetail) {
          appendAi({
            type: "text",
            text: "Detail produknya belum ada nih kak. Coba ketik nama produknya lagi ya.",
          });
          return;
        }

        if (id === "pd_stock") {
          appendAi({ type: "text", text: lastProductDetail.stockText });
          appendAi({
            type: "actions",
            intro: "Mau cek detail lain?",
            options: PRODUCT_DETAIL_ACTIONS,
          });
        } else if (id === "pd_usage") {
          appendAi({ type: "text", text: lastProductDetail.usageText });
          appendAi({
            type: "actions",
            intro: "Mau cek detail lain?",
            options: PRODUCT_DETAIL_ACTIONS,
          });
        } else if (id === "pd_skin") {
          appendAi({ type: "text", text: lastProductDetail.skinText });
          appendAi({
            type: "actions",
            intro: "Mau cek detail lain?",
            options: PRODUCT_DETAIL_ACTIONS,
          });
        } else if (id === "pd_alternatives") {
          const alternatives = lastProductDetail.similarProducts;
          if (alternatives.length === 0) {
            appendAi({
              type: "text",
              text: "Belum ada alternatif serupa yang cocok di katalog nih kak.",
            });
          } else {
            appendAi({
              type: "product_list",
              intro: "Ini alternatif serupa yang bisa kakak pertimbangkan ✨",
              products: alternatives,
            });
          }
          appendAi({
            type: "actions",
            intro: "Mau cek detail lain?",
            options: PRODUCT_DETAIL_ACTIONS,
          });
        } else if (id === "pd_admin") {
          if (lastProductDetail.adminUrl) {
            window.open(lastProductDetail.adminUrl, "_blank", "noopener,noreferrer");
            appendAi({
              type: "text",
              text: "Sudah Moomo siapkan chat ke admin untuk produk ini ya kak 💌",
            });
          } else {
            appendAi({
              type: "text",
              text: "Nomor WhatsApp admin belum dikonfigurasi",
            });
          }
          appendAi({
            type: "actions",
            intro: "Mau cek detail lain?",
            options: PRODUCT_DETAIL_ACTIONS,
          });
        }
        return;
      }

      if (id === "act_cheaper") {
        appendUser(option.label);
        void runRecommendation(profile, "cheaper", {
          excludeBarcodes: lastRec?.shownBarcodes ?? lastRec?.barcodes ?? [],
          cheaperThan: lastRec?.minPrice || undefined,
        });
      } else if (id === "act_more") {
        appendUser(option.label);
        void runRecommendation(profile, "more", {
          excludeBarcodes: lastRec?.shownBarcodes ?? lastRec?.barcodes ?? [],
        });
      } else if (id === "act_routine") {
        appendUser(option.label);
        const products = lastRec?.products ?? [];
        if (products.length === 0) {
          appendAi({
            type: "text",
            text: "Belum ada produk untuk dibuatkan urutannya nih kak 😅 Coba mulai konsultasi dulu ya.",
          });
        } else {
          appendAi({ type: "text", text: buildRoutineText(products) });
          appendAi(buildFollowUpContent());
        }
      } else if (id === "act_admin") {
        appendUser(option.label);
        const url = buildAdminWaUrl(profile);
        if (url) {
          window.open(url, "_blank", "noopener,noreferrer");
          appendAi({
            type: "text",
            text: "Sudah Moomo siapkan chat ke admin lengkap dengan hasil konsultasinya ya kak 💌 Cek WhatsApp kakak!",
          });
        } else {
          appendAi({
            type: "text",
            text: "Nomor admin belum dikonfigurasi nih kak 🙏 Coba hubungi Beauty Kendari langsung ya.",
          });
        }
        appendAi(buildFollowUpContent());
      } else if (id === "act_restart") {
        appendUser(option.label);
        setConsult(emptyConsult());
        appendAi(buildConsultMenuContent());
      }
    },
    [
      appendUser,
      appendAi,
      startSkincare,
      runRecommendation,
      buildRoutineText,
      buildAdminWaUrl,
    ]
  );

  /** Free-text: server chat, or map onto the active interview step. */
  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const current = consultRef.current;

      // Active interview → try to map free text to the current step.
      if (current.active && current.stepId) {
        appendUser(trimmed);
        setInput("");
        if (detectSafetyConcern(trimmed)) {
          appendAi({ type: "text", text: SAFETY_DISCLAIMER });
        }
        const stepId = current.stepId as SkincareStepId;
        const stepContent = buildStepContent(
          stepId,
          current.profile,
          outletOptions ?? undefined
        );
        const options =
          stepContent.type === "consult_progress" ? stepContent.options : [];
        const mapped = mapFreeText(stepId, trimmed, options);
        if (!mapped) {
          appendAi({
            type: "text",
            text: "Hmm, Moomo belum nangkep jawabannya nih kak 😅 Boleh pilih dari opsi di atas atau ketik ulang lebih spesifik ya?",
          });
          return;
        }
        const labels = mapped.map(labelFor);
        setMessages((prev) => [
          ...prev,
          buildMessage("ai", {
            type: "text",
            text: `Oke, Moomo catat: ${labels.join(", ")} 📝`,
          }),
        ]);
        advanceConsult(mapped, stepId);
        return;
      }

      // Normal server chat
      const history = [
        ...messages
          .filter((m) => m.content.type === "text")
          .map((m) => ({
            role: m.role,
            text: (m.content as Extract<MessageContent, { type: "text" }>).text,
          })),
        { role: "user" as const, text: trimmed },
      ];

      appendUser(trimmed);
      setInput("");
      setIsLoading(true);
      setQuickReplies([]);
      setConsult((prev) => ({ ...prev, lastProductDetail: undefined }));

      if (detectSafetyConcern(trimmed)) {
        appendAi({ type: "text", text: SAFETY_DISCLAIMER });
      }

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: { ok?: boolean; reply?: MessageContent } = await res.json();
        if (!json.reply) throw new Error("Empty reply");
        const reply = json.reply;

        if (
          reply.type === "product_list" &&
          Array.isArray(reply.products) &&
          reply.products.some(isRenderableProductItem)
        ) {
          const safeReply = {
            ...reply,
            products: reply.products.filter(isRenderableProductItem),
          };
          if (reply.intro) {
            await typeText(reply.intro);
            setStreamingText("");
          }
          appendAi(safeReply);
        } else if (
          reply.type === "product_detail" &&
          isRenderableProductItem(reply.item)
        ) {
          appendAi(reply);
          const lastProductDetail: LastProductDetail = {
            item: reply.item,
            usageText: reply.usageText,
            skinText: reply.skinText,
            stockText: reply.stockText,
            similarProducts: reply.similarProducts,
            adminUrl: reply.adminUrl,
          };
          setConsult((prev) => ({ ...prev, lastProductDetail }));
        } else if (reply.type === "text") {
          await typeText(reply.text);
          setStreamingText("");
          appendAi(reply);
        } else if (reply.type === "product_list" || reply.type === "product_detail") {
          appendAi({
            type: "text",
            text: "Aku belum menemukan produk yang cukup cocok di katalog, kak. Bisa cek lagi nama/brand-nya atau minta bantuan admin Beauty Kendari.",
          });
        } else {
          appendAi(reply);
        }
      } catch (err) {
        console.error("[chat] send error", err);
        appendAi({ type: "text", text: staticMessages.apiError });
      } finally {
        setIsLoading(false);
      }
    },
    [
      isLoading,
      messages,
      outletOptions,
      appendUser,
      appendAi,
      advanceConsult,
      typeText,
    ]
  );

  const handleQuickReply = useCallback(
    (option: QuickReplyOption) => {
      if (option.id === "stock") {
        setQuickReplies([]);
        setMessages((prev) => [
          ...prev,
          buildMessage("user", { type: "text", text: option.label }),
          buildMessage("ai", {
            type: "text",
            text: staticMessages.introSearch(option.label),
          }),
          buildMessage("ai", {
            type: "text",
            text: "Sebutin nama produk atau brand yang mau dicari ya, misalnya:\n\n✨ Ayumi lotion\n✨ Implora\n✨ Wardah sunscreen\n\nKetik salah satu atau nama produk lain 😊",
          }),
        ]);
      } else if (option.id === "consult") {
        setQuickReplies([]);
        appendUser(option.label);
        appendAi(buildConsultMenuContent());
        void fetchOutlets();
      } else {
        void sendMessage(option.label);
      }
    },
    [appendUser, appendAi, fetchOutlets, sendMessage]
  );

  const lastMessageId = useMemo(
    () => (messages.length > 0 ? messages[messages.length - 1].id : null),
    [messages]
  );

  return (
    <>
      <ChatArea
        messages={messages}
        isLoading={isLoading}
        streamingText={streamingText}
        showWelcome={showWelcome}
        lastMessageId={lastMessageId}
        onConsultAnswer={handleConsultAnswer}
        onAction={handleAction}
        consultStepLabels={MAIN_STEP_LABELS}
      />
      {quickReplies.length > 0 && showWelcome && (
        <QuickReplies options={quickReplies} onSelect={handleQuickReply} />
      )}
      <InputBar
        value={input}
        onChange={setInput}
        onSend={() => sendMessage(input)}
        disabled={isLoading}
      />
    </>
  );
}
