import { MAX_CHAT_MESSAGES } from '@sada/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ar } from '../../copy/ar';
import { useRepositories } from '../../db/RepositoriesProvider';
import { buildContext } from '../../domain/coachContext';
import { CoachError } from '../../providers/coach';
import { useCoach } from '../../providers/CoachProvider';
import { loadSnapshot } from '../../services/notebook';
import { aiMessage } from './aiMessage';

export interface Bubble {
  role: 'user' | 'assistant';
  content: string;
  pending?: boolean;
}

interface ChatValue {
  messages: Bubble[];
  draft: string;
  setDraft(v: string): void;
  share: boolean;
  setShare(v: boolean): void;
  busy: boolean;
  msg: string | null;
  send(text: string): Promise<void>;
  reset(): void;
}

const Ctx = createContext<ChatValue | null>(null);

export function useChat(): ChatValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useChat outside ChatProvider');
  return v;
}

/**
 * F-16 chat state, kept while you switch tabs but never saved (as in the
 * prototype). The notebook context goes only when `share` is on.
 */
export function ChatProvider({ children }: { children: ReactNode }) {
  const repos = useRepositories();
  const { client } = useCoach();
  const [messages, setMessages] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState('');
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const busyRef = useRef(false);
  const messagesRef = useRef<Bubble[]>([]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setMsg(null);
      setDraft('');
      const before = messagesRef.current.filter((m) => !m.pending);
      setMessages([...before, { role: 'user', content: text }, { role: 'assistant', content: '', pending: true }]);
      let hist = [...before, { role: 'user' as const, content: text }].map(({ role, content }) => ({ role, content }));
      // PROTOTYPE: keep the conversation short (the last 11 when over 12).
      if (hist.length > MAX_CHAT_MESSAGES) hist = hist.slice(hist.length - (MAX_CHAT_MESSAGES - 1));
      const setLive = (content: string, pending: boolean) =>
        setMessages((ms) => [...ms.slice(0, -1), { role: 'assistant', content, pending }]);
      try {
        if (!client) throw new CoachError('not_set_up');
        const context = share ? buildContext(await loadSnapshot(repos), 3) || undefined : undefined;
        const out = await client.chat({ messages: hist, context }, (soFar) => setLive(soFar, true));
        setLive(out || ar.coach.noReply, false);
      } catch (e) {
        setMessages(before);
        setDraft(text);
        setMsg(aiMessage(e));
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [client, repos, share],
  );

  const reset = useCallback(() => {
    if (busyRef.current) return;
    setMessages([]);
    setMsg(null);
  }, []);

  const value = useMemo(
    () => ({ messages, draft, setDraft, share, setShare, busy, msg, send, reset }),
    [messages, draft, share, busy, msg, send, reset],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
