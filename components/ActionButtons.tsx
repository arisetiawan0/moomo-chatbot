"use client";

import { useState } from "react";
import type { QuickReplyOption } from "@/lib/types";
import { MessageBubble } from "./MessageBubble";
import styles from "./ActionButtons.module.css";

interface Props {
  intro?: string;
  options: QuickReplyOption[];
  interactive?: boolean;
  timestamp: number;
  onSelect: (option: QuickReplyOption) => void;
}

export function ActionButtons({
  intro,
  options,
  interactive = true,
  timestamp,
  onSelect,
}: Props) {
  const [done, setDone] = useState(false);
  const disabled = !interactive || done;

  const handle = (opt: QuickReplyOption) => {
    if (disabled) return;
    setDone(true);
    onSelect(opt);
  };

  return (
    <MessageBubble role="ai" timestamp={timestamp}>
      {intro && <div className={styles.intro}>{intro}</div>}
      <div className={styles.options} role="group">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className={styles.option}
            disabled={disabled}
            onClick={() => handle(opt)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </MessageBubble>
  );
}
