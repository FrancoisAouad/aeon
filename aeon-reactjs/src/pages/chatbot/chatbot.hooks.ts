import { useState, useCallback, useRef } from 'react';

export interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant' | 'error' | 'sleeping';
  timestamp: Date;
}

const API_ENDPOINT = 'http://localhost:8000/api/v1/rag/ask';

const generateId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const SLEEPING_MESSAGES = [
  'Astora is recharging her circuits... Try again in a moment.',
  'Even AI needs beauty sleep. Astora will be back shortly.',
  'Astora dozed off for a second. Give her a nudge and try again.',
  'The stars are resting. Astora will shine again soon.',
  'Astora is taking a quick power nap. Back in a flash.',
];

const getRandomSleeping = () => SLEEPING_MESSAGES[Math.floor(Math.random() * SLEEPING_MESSAGES.length)];

export const useChatbot = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isLoading) return;

      abortRef.current?.abort();
      abortRef.current = new AbortController();

      const userMessage: Message = {
        id: generateId(),
        content: content.trim(),
        role: 'user',
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      try {
        const response = await fetch(API_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: content.trim(), limit: 10 }),
          signal: abortRef.current.signal,
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        const answer = data.answer?.trim();

        if (!answer || answer === 'No response received.') {
          setMessages((prev) => [
            ...prev,
            {
              id: generateId(),
              content: getRandomSleeping(),
              role: 'sleeping',
              timestamp: new Date(),
            },
          ]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: generateId(),
              content: answer,
              role: 'assistant',
              timestamp: new Date(),
            },
          ]);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;

        const isNetworkError = err instanceof TypeError || (err instanceof Error && err.message.includes('fetch'));

        setMessages((prev) => [
          ...prev,
          {
            id: generateId(),
            content: isNetworkError ? getRandomSleeping() : `Error: ${err instanceof Error ? err.message : 'Unknown error'}`,
            role: isNetworkError ? 'sleeping' : 'error',
            timestamp: new Date(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading],
  );

  const clearMessages = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setIsLoading(false);
  }, []);

  return { messages, isLoading, sendMessage, clearMessages };
};
