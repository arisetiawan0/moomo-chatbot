import { IconHistory, IconPlus, IconX } from "@tabler/icons-react";
import styles from "./Header.module.css";

interface HeaderProps {
  onNewChat: () => void;
  onToggleHistory: () => void;
  onClose?: () => void;
}

export function Header({ onNewChat, onToggleHistory, onClose }: HeaderProps) {
  return (
    <header className={styles.header}>
      <button
        className={styles.iconButton}
        onClick={onToggleHistory}
        aria-label="Buka riwayat chat"
        type="button"
      >
        <IconHistory size={22} stroke={2} />
      </button>

      <div className={styles.avatar} aria-hidden="true">
        M
        <span className={styles.avatarRing} />
        <span className={styles.onlineDot} aria-hidden="true" />
      </div>

      <div className={styles.info}>
        <div className={styles.nameRow}>
          <span className={styles.name}>Moomo</span>
          <span className={styles.badge}>AI</span>
        </div>
        <div className={styles.subtitle}>
          <span>Asisten Beauty Kendari</span>
        </div>
      </div>

      <button
        className={styles.iconButton}
        onClick={onClose || onNewChat}
        aria-label={onClose ? "Tutup chat" : "Chat baru"}
        type="button"
      >
        {onClose ? (
          <IconX size={22} stroke={2} />
        ) : (
          <IconPlus size={22} stroke={2} />
        )}
      </button>
    </header>
  );
}
