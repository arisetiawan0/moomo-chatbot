"use client";

import { IconSearch, IconSparkles } from "@tabler/icons-react";
import type { QuickReplyOption } from "@/lib/types";
import styles from "./QuickReplies.module.css";

interface Props {
  options: QuickReplyOption[];
  onSelect: (option: QuickReplyOption) => void;
}

function ChipIcon({ name }: { name?: QuickReplyOption["icon"] }) {
  if (name === "search") return <IconSearch size={13} stroke={2} />;
  if (name === "sparkles") return <IconSparkles size={13} stroke={2} />;
  return null;
}

export function QuickReplies({ options, onSelect }: Props) {
  return (
    <div className={styles.wrapper} role="group" aria-label="Pilihan cepat">
      {options.map((opt) => (
        <button
          key={opt.id}
          className={styles.chip}
          onClick={() => onSelect(opt)}
          type="button"
        >
          <ChipIcon name={opt.icon} />
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}