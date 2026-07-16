"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Message, ConsultProfile, ProductListItem } from "@/lib/types";
import { emptyProfile } from "@/lib/consultation-types";

export interface LastRecommendation {
  barcodes: string[];
  shownBarcodes?: string[];
  minPrice: number;
  products: ProductListItem[];
}

export interface LastProductDetail {
  item: ProductListItem;
  usageText: string;
  skinText: string;
  stockText: string;
  similarProducts: ProductListItem[];
  adminUrl?: string;
}

export interface ConsultState {
  active: boolean;
  /** Current skincare interview step id, or null when not interviewing */
  stepId: string | null;
  profile: ConsultProfile;
  lastRec?: LastRecommendation;
  lastProductDetail?: LastProductDetail;
}

export function emptyConsult(): ConsultState {
  return { active: false, stepId: null, profile: emptyProfile() };
}

/** Guard against stale v1 consult state persisted in localStorage. */
function normalizeConsult(raw: unknown): ConsultState {
  if (
    raw &&
    typeof raw === "object" &&
    "profile" in raw &&
    (raw as { profile?: unknown }).profile &&
    typeof (raw as { profile: unknown }).profile === "object"
  ) {
    const c = raw as ConsultState;
      return {
        active: Boolean(c.active),
        stepId: c.stepId ?? null,
        profile: { ...emptyProfile(), ...c.profile },
        lastRec: c.lastRec,
        lastProductDetail: c.lastProductDetail,
      };
  }
  return emptyConsult();
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
  consult: ConsultState;
}

const STORAGE_KEY = "moomo_sessions";
const ACTIVE_KEY = "moomo_active_session_id";

function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptySession(id?: string): ChatSession {
  return {
    id: id || generateId(),
    title: "Chat baru",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
    consult: emptyConsult(),
  };
}

export function deriveSessionTitle(messages: Message[]): string {
  const firstUser = messages.find(
    (m) => m.role === "user" && m.content.type === "text"
  );
  if (firstUser && firstUser.content.type === "text") {
    const text = firstUser.content.text.trim();
    return text.length > 40 ? `${text.slice(0, 40)}…` : text || "Chat baru";
  }

  const firstText = messages.find((m) => m.content.type === "text");
  if (firstText && firstText.content.type === "text") {
    const text = firstText.content.text.trim();
    return text.length > 40 ? `${text.slice(0, 40)}…` : text || "Chat baru";
  }

  return "Chat baru";
}

interface State {
  sessions: ChatSession[];
  activeId: string | null;
}

function getInitialState(): State {
  const initial = createEmptySession();
  return { sessions: [initial], activeId: initial.id };
}

function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: ChatSession[] = raw ? JSON.parse(raw) : [];
    const saved: ChatSession[] = parsed.map((s) => ({
      ...s,
      consult: normalizeConsult(s.consult),
    }));
    const savedActive = localStorage.getItem(ACTIVE_KEY);
    const active =
      savedActive && saved.find((s) => s.id === savedActive)
        ? savedActive
        : null;

    if (saved.length === 0) {
      return getInitialState();
    }

    return { sessions: saved, activeId: active || saved[0].id };
  } catch (e) {
    console.error("[useChatSessions] load error", e);
    return getInitialState();
  }
}

export function useChatSessions() {
  const [state, setState] = useState<State>(getInitialState);
  const loadedRef = useRef(false);

  // Hydrate from localStorage after first mount to avoid SSR mismatch.
  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      setState(loadState());
    }
  }, []);

  const activeSession = useMemo(
    () =>
      state.sessions.find((s) => s.id === state.activeId) ||
      state.sessions[0] ||
      createEmptySession(),
    [state]
  );

  const saveSessions = useCallback((nextSessions: ChatSession[]) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSessions));
    } catch (e) {
      console.error("[useChatSessions] save sessions error", e);
    }
  }, []);

  const saveActiveId = useCallback((id: string | null) => {
    if (typeof window === "undefined") return;
    try {
      if (id) localStorage.setItem(ACTIVE_KEY, id);
      else localStorage.removeItem(ACTIVE_KEY);
    } catch (e) {
      console.error("[useChatSessions] save active error", e);
    }
  }, []);

  const updateActiveSession = useCallback(
    (updates: Partial<Omit<ChatSession, "id" | "createdAt">>) => {
      setState((prev) => {
        const active = prev.sessions.find((s) => s.id === prev.activeId);
        if (!active) return prev;
        const nextSessions = prev.sessions.map((s) =>
          s.id === prev.activeId
            ? { ...s, ...updates, updatedAt: Date.now() }
            : s
        );
        saveSessions(nextSessions);
        saveActiveId(prev.activeId);
        return { ...prev, sessions: nextSessions };
      });
    },
    [saveSessions, saveActiveId]
  );

  const createSession = useCallback(() => {
    const newSession = createEmptySession();
    setState((prev) => {
      const nextSessions = [newSession, ...prev.sessions];
      saveSessions(nextSessions);
      return { ...prev, sessions: nextSessions, activeId: newSession.id };
    });
    saveActiveId(newSession.id);
    return newSession.id;
  }, [saveSessions, saveActiveId]);

  const switchSession = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, activeId: id }));
      saveActiveId(id);
    },
    [saveActiveId]
  );

  const deleteSession = useCallback(
    (id: string) => {
      setState((prev) => {
        let nextSessions = prev.sessions.filter((s) => s.id !== id);
        if (nextSessions.length === 0) {
          const fallback = createEmptySession();
          nextSessions = [fallback];
        }
        const nextActiveId =
          prev.activeId === id ? nextSessions[0].id : prev.activeId;
        saveSessions(nextSessions);
        saveActiveId(nextActiveId);
        return { ...prev, sessions: nextSessions, activeId: nextActiveId };
      });
    },
    [saveSessions, saveActiveId]
  );

  return {
    sessions: state.sessions,
    activeSession,
    activeId: state.activeId,
    updateActiveSession,
    createSession,
    switchSession,
    deleteSession,
  };
}
