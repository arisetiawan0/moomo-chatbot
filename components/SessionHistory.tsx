"use client";

import { useEffect } from "react";
import { IconPlus, IconX, IconTrash } from "@tabler/icons-react";
import type { ChatSession } from "./useChatSessions";
import styles from "./SessionHistory.module.css";

function formatTime(ts: number): string {
  const date = new Date(ts);
  const now = new Date();

  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) {
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (isYesterday) return "Kemarin";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

interface SessionHistoryProps {
  sessions: ChatSession[];
  activeId: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
}

export function SessionHistory({
  sessions,
  activeId,
  onClose,
  onSelect,
  onNewChat,
  onDelete,
}: SessionHistoryProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div
      className={styles.overlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Riwayat chat"
    >
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Riwayat Chat</h2>
          <button
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Tutup riwayat"
            type="button"
          >
            <IconX size={20} stroke={2.2} />
          </button>
        </div>

        <button
          className={styles.newChatButton}
          onClick={onNewChat}
          type="button"
        >
          <IconPlus size={18} stroke={2.2} />
          Chat baru
        </button>

        <div className={styles.list}>
          {sorted.length === 0 ? (
            <div className={styles.empty}>Belum ada riwayat chat.</div>
          ) : (
            sorted.map((s) => (
              <div
                key={s.id}
                className={`${styles.item} ${
                  s.id === activeId ? styles.itemActive : ""
                }`}
                onClick={() => onSelect(s.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(s.id);
                  }
                }}
              >
                <div className={styles.itemMain}>
                  <div className={styles.itemTitle}>{s.title}</div>
                  <div className={styles.itemMeta}>
                    {formatTime(s.updatedAt)} · {s.messages.length} pesan
                  </div>
                </div>
                <button
                  className={styles.deleteButton}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(s.id);
                  }}
                  aria-label={`Hapus ${s.title}`}
                  type="button"
                >
                  <IconTrash size={16} stroke={2} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
