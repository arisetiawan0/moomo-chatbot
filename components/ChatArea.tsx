"use client";

import { useEffect, useRef } from "react";
import type { Message, QuickReplyOption } from "@/lib/types";
import { MessageBubble } from "./MessageBubble";
import { TypingIndicator } from "./TypingIndicator";
import { ProductCard } from "./ProductCard";
import { ProductList } from "./ProductList";
import { ConsultProgress } from "./ConsultProgress";
import { ActionButtons } from "./ActionButtons";
import { GreetingCard } from "./GreetingCard";
import styles from "./ChatArea.module.css";

interface Props {
  messages: Message[];
  isLoading: boolean;
  streamingText?: string;
  showWelcome?: boolean;
  lastMessageId?: string | null;
  onConsultAnswer?: (
    values: string[],
    labels: string[],
    stepId: string
  ) => void;
  onAction?: (option: QuickReplyOption) => void;
  consultStepLabels?: string[];
}

function renderContent(
  message: Message,
  interactive: boolean,
  onConsultAnswer?: Props["onConsultAnswer"],
  onAction?: Props["onAction"],
  consultStepLabels?: string[]
) {
  const c = message.content;
  if (c.type === "text") {
    return (
      <MessageBubble role={message.role} timestamp={message.timestamp}>
        {c.text}
      </MessageBubble>
    );
  }
  if (c.type === "product") {
    return (
      <MessageBubble role={message.role} timestamp={message.timestamp}>
        {c.intro && <div>{c.intro}</div>}
        <ProductCard product={c.product} wa_url={c.wa_url} />
      </MessageBubble>
    );
  }
  if (c.type === "product_list") {
    return (
      <MessageBubble role={message.role} timestamp={message.timestamp}>
        {c.intro}
        <ProductList items={c.products} />
      </MessageBubble>
    );
  }
  if (c.type === "product_detail") {
    return (
      <MessageBubble role={message.role} timestamp={message.timestamp}>
        {c.intro}
        <ProductList items={[c.item]} />
        <div>{c.detailText}</div>
        <ActionButtons
          options={c.actions}
          interactive={interactive}
          timestamp={message.timestamp}
          onSelect={(opt) => onAction?.(opt)}
        />
      </MessageBubble>
    );
  }
  if (c.type === "consult_progress") {
    return (
      <ConsultProgress
        stepId={c.stepId}
        step={c.step}
        total={c.total}
        question={c.question}
        helper={c.helper}
        options={c.options}
        multiSelect={c.multiSelect}
        maxSelect={c.maxSelect}
        answers={c.answers}
        stepLabels={consultStepLabels ?? []}
        interactive={interactive}
        onAnswer={(values, labels) =>
          onConsultAnswer?.(values, labels, c.stepId)
        }
      />
    );
  }
  if (c.type === "actions") {
    return (
      <ActionButtons
        intro={c.intro}
        options={c.options}
        interactive={interactive}
        timestamp={message.timestamp}
        onSelect={(opt) => onAction?.(opt)}
      />
    );
  }
  return null;
}

export function ChatArea({
  messages,
  isLoading,
  streamingText,
  showWelcome,
  lastMessageId,
  onConsultAnswer,
  onAction,
  consultStepLabels,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }, [messages.length, isLoading, showWelcome, streamingText]);

  const isStreaming = !!streamingText;

  return (
    <div className={styles.area} ref={ref}>
      {showWelcome && <GreetingCard />}
      {messages.map((m) => (
        <div key={m.id} className={styles.messageGroup}>
          {renderContent(
            m,
            m.id === lastMessageId && !isLoading && !isStreaming,
            onConsultAnswer,
            onAction,
            consultStepLabels
          )}
        </div>
      ))}
      {isStreaming && (
        <div className={styles.messageGroup}>
          <MessageBubble role="ai">
            {streamingText}
            <span className={styles.cursor}>▍</span>
          </MessageBubble>
        </div>
      )}
      {isLoading && !isStreaming && <TypingIndicator />}
    </div>
  );
}
