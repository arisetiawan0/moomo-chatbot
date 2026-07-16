import type { MessageRole } from "@/lib/types";
import styles from "./MessageBubble.module.css";

interface Props {
  role: MessageRole;
  children: React.ReactNode;
  timestamp?: number;
}

function formatTime(ts?: number): string {
  if (!ts) return "";
  const d = new Date(ts);
  return d
    .toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(".", ":");
}

export function MessageBubble({ role, children, timestamp }: Props) {
  const isUser = role === "user";

  return (
    <>
      <div
        className={`${styles.row} ${isUser ? styles.rowUser : styles.rowAi}`}
      >
        {!isUser && (
          <div className={styles.avatar} aria-hidden="true">
            M
          </div>
        )}
        <div className={`${styles.bubble} ${isUser ? styles.user : styles.ai}`}>
          {children}
        </div>
      </div>
      <div
        className={`${styles.meta} ${
          isUser ? styles.metaUser : styles.metaAi
        }`}
      >
        <span className={styles.timestamp}>{formatTime(timestamp)}</span>
      </div>
    </>
  );
}