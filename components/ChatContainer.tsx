"use client";

import { useCallback, useState } from "react";
import { Header } from "./Header";
import { ChatScreen } from "./ChatScreen";
import { SessionHistory } from "./SessionHistory";
import { useChatSessions } from "./useChatSessions";
import styles from "./ChatContainer.module.css";

interface ChatContainerProps {
  embedded?: boolean;
}

export function ChatContainer({ embedded = false }: ChatContainerProps) {
  const {
    sessions,
    activeSession,
    activeId,
    updateActiveSession,
    createSession,
    switchSession,
    deleteSession,
  } = useChatSessions();

  const [historyOpen, setHistoryOpen] = useState(false);

  const handleClose = useCallback(() => {
    if (window.parent === window || !document.referrer) return;

    window.parent.postMessage(
      { type: "moomo:close" },
      new URL(document.referrer).origin
    );
  }, []);

  const handleNewChat = useCallback(() => {
    setHistoryOpen(false);
    if (activeSession.messages.length === 0) {
      // Already on an empty session; no-op.
      return;
    }
    createSession();
  }, [activeSession.messages.length, createSession]);

  const handleSelectSession = useCallback(
    (id: string) => {
      switchSession(id);
      setHistoryOpen(false);
    },
    [switchSession]
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      deleteSession(id);
    },
    [deleteSession]
  );

  return (
    <div className={styles.desktop}>
      <div className={styles.frameOuter}>
        <div className={styles.frame}>
          <Header
            onNewChat={handleNewChat}
            onToggleHistory={() => setHistoryOpen(true)}
            onClose={embedded ? handleClose : undefined}
          />
          <ChatScreen
            key={activeId}
            session={activeSession}
            onUpdate={updateActiveSession}
          />
          {historyOpen && (
            <SessionHistory
              sessions={sessions}
              activeId={activeId}
              onClose={() => setHistoryOpen(false)}
              onSelect={handleSelectSession}
              onNewChat={handleNewChat}
              onDelete={handleDeleteSession}
            />
          )}
        </div>
      </div>
    </div>
  );
}
