"use client";

import { useState } from "react";
import type { QuickReplyOption } from "@/lib/types";
import styles from "./ConsultProgress.module.css";

interface Props {
  stepId: string;
  step: number;
  total: number;
  question: string;
  helper?: string;
  options: QuickReplyOption[];
  multiSelect?: boolean;
  maxSelect?: number;
  answers: { question: string; answer: string }[];
  onAnswer: (values: string[], labels: string[]) => void;
  stepLabels: string[];
  interactive?: boolean;
}

function formatTime(): string {
  return new Date()
    .toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(".", ":");
}

export function ConsultProgress({
  step,
  total,
  question,
  helper,
  options,
  multiSelect,
  maxSelect,
  answers,
  onAnswer,
  stepLabels,
  interactive = true,
}: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const valueOf = (opt: QuickReplyOption) => opt.value ?? opt.label;

  const handleSingle = (opt: QuickReplyOption) => {
    if (!interactive || done) return;
    setDone(true);
    onAnswer([valueOf(opt)], [opt.label]);
  };

  const toggleMulti = (opt: QuickReplyOption) => {
    if (!interactive || done) return;
    const value = valueOf(opt);
    setSelected((prev) => {
      if (prev.includes(value)) return prev.filter((v) => v !== value);
      const cap = maxSelect ?? options.length;
      if (prev.length >= cap) return prev; // enforce max
      return [...prev, value];
    });
  };

  const submitMulti = () => {
    if (!interactive || done || selected.length === 0) return;
    setDone(true);
    const labels = selected.map(
      (v) => options.find((o) => valueOf(o) === v)?.label ?? v
    );
    onAnswer(selected, labels);
  };

  const disabled = !interactive || done;

  return (
    <>
      <div className={styles.wrap}>
        <div className={styles.avatar} aria-hidden="true">
          M
        </div>

        <div
          className={styles.steps}
          aria-label={`Pertanyaan ${step} dari ${total}`}
        >
          {Array.from({ length: total }).map((_, i) => {
            const isDone = i + 1 < step;
            const isActive = i + 1 === step;
            const cls = `${styles.stepDot} ${
              isActive
                ? styles.stepDotActive
                : isDone
                ? styles.stepDotDone
                : ""
            }`;
            return <span key={i} className={cls} aria-hidden="true" />;
          })}
        </div>

        <div className={styles.stepLabel}>
          <span className={styles.stepLabelDot} aria-hidden="true" />
          Pertanyaan {step} / {total} · {stepLabels[step - 1] ?? ""}
        </div>

        <div className={styles.question}>{question}</div>
        {helper && <div className={styles.helper}>{helper}</div>}

        <div className={styles.options} role="group">
          {options.map((opt) => {
            const value = valueOf(opt);
            const isSelected = multiSelect && selected.includes(value);
            const cls = `${styles.option} ${
              isSelected ? styles.optionSelected : ""
            }`;
            return (
              <button
                key={opt.id}
                type="button"
                className={cls}
                disabled={disabled}
                aria-pressed={multiSelect ? isSelected : undefined}
                onClick={() =>
                  multiSelect ? toggleMulti(opt) : handleSingle(opt)
                }
              >
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {multiSelect && (
          <button
            type="button"
            className={styles.continueButton}
            disabled={disabled || selected.length === 0}
            onClick={submitMulti}
          >
            Lanjut{selected.length > 0 ? ` (${selected.length})` : ""}
          </button>
        )}

        {answers.length > 0 && (
          <div className={styles.recap}>
            <span className={styles.recapTitle}>Profil kamu</span>
            {answers.map((a, i) => (
              <div key={i} className={styles.recapItem}>
                <span className={styles.recapQ}>{a.question}:</span>{" "}
                <span className={styles.recapA}>{a.answer}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className={styles.meta}>{formatTime()}</div>
    </>
  );
}
