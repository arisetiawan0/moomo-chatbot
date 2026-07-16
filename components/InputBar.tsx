"use client";

import { useRef } from "react";
import { IconArrowUp } from "@tabler/icons-react";
import styles from "./InputBar.module.css";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
}

export function InputBar({ value, onChange, onSend, disabled }: Props) {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && value.trim()) onSend();
    }
  };

  return (
    <div className={styles.bar}>
      <div className={styles.inputWrap}>
        <textarea
          ref={inputRef}
          className={styles.input}
          placeholder="Ketik pesan untuk Moomo..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={disabled}
          aria-label="Tulis pesan"
        />
      </div>
      <button
        className={styles.send}
        onClick={onSend}
        disabled={disabled || !value.trim()}
        aria-label="Kirim pesan"
        type="button"
      >
        <IconArrowUp size={18} stroke={2.5} />
      </button>
    </div>
  );
}