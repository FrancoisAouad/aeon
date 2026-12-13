import React, { useState, useRef, useEffect, useCallback, memo } from 'react';
import { Send, Loader2, Trash2, Moon, History, X } from 'lucide-react';
import { useChatbot, Message } from './chatbot.hooks';
import './chatbot.scss';

//TODO: Remove scrolling from the chatbot page and update the chat prompt
// ─── Sparkle Icon (light variant for gradient backgrounds) ────────────────────
const SparkleIcon = memo<{ size?: number; className?: string; light?: boolean }>(
    ({ size = 18, className = '', light = false }) => (
        <svg
            className={`sparkle-icon ${className}`}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path
                className="sparkle-icon__main"
                d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z"
                fill={light ? '#ffffff' : 'currentColor'}
            />
            <path
                className="sparkle-icon__small-1"
                d="M19 15L19.75 17.25L22 18L19.75 18.75L19 21L18.25 18.75L16 18L18.25 17.25L19 15Z"
                fill={light ? 'rgba(255,255,255,0.7)' : 'currentColor'}
            />
            <path
                className="sparkle-icon__small-2"
                d="M5 2L5.5 3.5L7 4L5.5 4.5L5 6L4.5 4.5L3 4L4.5 3.5L5 2Z"
                fill={light ? 'rgba(255,255,255,0.5)' : 'currentColor'}
            />
        </svg>
    ),
);
SparkleIcon.displayName = 'SparkleIcon';

// ─── Sleeping Bubble ──────────────────────────────────────────────────────────
const SleepingBubble = memo<{ message: Message; index: number }>(({ message, index }) => (
    <div className="chat-msg chat-msg--sleeping" style={{ animationDelay: `${index * 30}ms` }}>
        <div className="chat-msg__avatar chat-msg__avatar--sleeping">
            <Moon size={13} />
        </div>
        <div className="chat-msg__bubble chat-msg__bubble--sleeping">
            <div className="sleeping-zzz">
                <span>z</span><span>z</span><span>z</span>
            </div>
            <p className="chat-msg__text">{message.content}</p>
            <span className="chat-msg__time">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
        </div>
    </div>
));
SleepingBubble.displayName = 'SleepingBubble';

// ─── Message Bubble ───────────────────────────────────────────────────────────
const MessageBubble = memo<{ message: Message; index: number }>(({ message, index }) => {
    if (message.role === 'sleeping') return <SleepingBubble message={message} index={index} />;

    const isUser = message.role === 'user';
    const isError = message.role === 'error';

    return (
        <div className={`chat-msg chat-msg--${message.role}`} style={{ animationDelay: `${index * 30}ms` }}>
            {!isUser && (
                <div className={`chat-msg__avatar ${isError ? 'chat-msg__avatar--error' : ''}`}>
                    {isError ? <Moon size={13} /> : <SparkleIcon size={13} light />}
                </div>
            )}
            <div className={`chat-msg__bubble chat-msg__bubble--${message.role}`}>
                <p className="chat-msg__text">{message.content}</p>
                <span className="chat-msg__time">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
            </div>
        </div>
    );
});
MessageBubble.displayName = 'MessageBubble';

// ─── Typing Indicator ─────────────────────────────────────────────────────────
const TypingIndicator = memo(() => (
    <div className="chat-msg chat-msg--assistant chat-typing">
        <div className="chat-msg__avatar">
            <SparkleIcon size={13} light className="sparkle-icon--thinking" />
        </div>
        <div className="chat-typing__bubble">
            <div className="chat-typing__dots">
                <span /><span /><span />
            </div>
        </div>
    </div>
));
TypingIndicator.displayName = 'TypingIndicator';

// ─── Empty State ──────────────────────────────────────────────────────────────
const SUGGESTIONS = [
    'Show me recent critical alarms',
    'What is the uptime for Production?',
    "Summarize today's incidents",
];

const EmptyState = memo<{ onSuggestion: (text: string) => void }>(({ onSuggestion }) => (
    <div className="chat-empty">
        <div className="chat-empty__glow" />
        <div className="chat-empty__orb" />
        <div className="chat-empty__icon">
            <SparkleIcon size={30} light className="sparkle-icon--hero" />
        </div>
        <h2 className="chat-empty__title">How can I help you?</h2>
        <p className="chat-empty__sub">
            Ask about your infrastructure, alarms, deployments, or anything else.
        </p>
        <div className="chat-empty__suggestions">
            {SUGGESTIONS.map((s) => (
                <button key={s} className="chat-empty__chip" onClick={() => onSuggestion(s)} type="button">
                    {s}
                </button>
            ))}
        </div>
    </div>
));
EmptyState.displayName = 'EmptyState';


// ─── Chat History Drawer  ───────────────────────
// This renders as a slide-over drawer on top of the chat, not a sidebar.

interface ChatSession {
    id: string;
    title: string;
    date: string;
    preview: string;
}

const ChatHistoryDrawer = memo<{
    sessions: ChatSession[];
    activeId: string | null;
    onSelect: (id: string) => void;
    onNewChat: () => void;
    isOpen: boolean;
    onClose: () => void;
}>(({ sessions, activeId, onSelect, onNewChat, isOpen, onClose }) => {
    if (!isOpen) return null;

    return (
        <div className="chat-history-overlay">
            <div className="chat-history-overlay__backdrop" onClick={onClose} role="presentation" />
            <aside className="chat-history-drawer" role="dialog" aria-label="Chat history">
                <div className="chat-history-drawer__header">
                    <h3 className="chat-history-drawer__title">Chat History</h3>
                    <button className="chat-history-drawer__close" onClick={onClose} type="button" aria-label="Close">
                        <X size={16} />
                    </button>
                </div>

                <button className="chat-history-drawer__new" onClick={() => { onNewChat(); onClose(); }} type="button">
                    + New Chat
                </button>

                <div className="chat-history-drawer__list">
                    {sessions.length === 0 ? (
                        <p className="chat-history-drawer__empty">No previous conversations</p>
                    ) : (
                        sessions.map((session) => (
                            <button
                                key={session.id}
                                className={`chat-history-drawer__item ${activeId === session.id ? 'chat-history-drawer__item--active' : ''}`}
                                onClick={() => { onSelect(session.id); onClose(); }}
                                type="button"
                            >
                                <span className="chat-history-drawer__item-title">{session.title}</span>
                                <span className="chat-history-drawer__item-meta">
                                    <span>{session.date}</span>
                                    <span>·</span>
                                    <span>{session.preview}</span>
                                </span>
                            </button>
                        ))
                    )}
                </div>
            </aside>
        </div>
    );
});
ChatHistoryDrawer.displayName = 'ChatHistoryDrawer';


// ─── Chatbot Page ─────────────────────────────────────────────────────────────
export const ChatbotPage: React.FC = () => {
    const { messages, isLoading, sendMessage, clearMessages } = useChatbot();
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [historyOpen, setHistoryOpen] = useState(false);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    useEffect(() => {
        const el = textareaRef.current;
        if (el) {
            el.style.height = 'auto';
            el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
        }
    }, [input]);

    const handleSend = useCallback(() => {
        if (!input.trim() || isLoading) return;
        sendMessage(input);
        setInput('');
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
    }, [input, isLoading, sendMessage]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
            }
        },
        [handleSend],
    );

    const handleSuggestion = useCallback(
        (text: string) => sendMessage(text),
        [sendMessage],
    );

    return (
        <div className="chatbot-page">
            <div className="chatbot">
                <div className="chatbot__accent-bar" />

                <header className="chatbot__header">
                    <div className="chatbot__header-left">
                        {
                            <button
                                className="chatbot__history-toggle"
                                onClick={() => setHistoryOpen((p) => !p)}
                                type="button"
                                aria-label="Toggle chat history"
                            >
                                <History size={18} />
                            </button>
                        }
                        <div className="chatbot__brand">
                            <div className="chatbot__brand-icon">
                                <SparkleIcon size={18} light className="sparkle-icon--brand" />
                            </div>
                            <div>
                                <span className="chatbot__brand-name">Astora</span>
                                <span className="chatbot__brand-sub">AI Assistant</span>
                            </div>
                        </div>
                    </div>
                    <div className="chatbot__header-right">
                        <div className="chatbot__status">
                            <span className="chatbot__status-dot" />
                            Online
                        </div>
                        {messages.length > 0 && (
                            <button className="chatbot__clear" onClick={clearMessages} type="button" aria-label="Clear chat">
                                <Trash2 size={15} />
                            </button>
                        )}
                    </div>
                </header>

                <div className="chatbot__messages" role="log" aria-label="Chat messages">
                    {messages.length === 0 && !isLoading ? (
                        <EmptyState onSuggestion={handleSuggestion} />
                    ) : (
                        <>
                            {messages.map((msg, i) => (
                                <MessageBubble key={msg.id} message={msg} index={i} />
                            ))}
                            {isLoading && <TypingIndicator />}
                        </>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className="chatbot__input-area">
                    <div className="chatbot__input-wrap">
                        <textarea
                            ref={textareaRef}
                            className="chatbot__input"
                            placeholder="Ask Astora anything..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            disabled={isLoading}
                            rows={1}
                            aria-label="Message input"
                        />
                        <button
                            className="chatbot__send"
                            onClick={handleSend}
                            disabled={!input.trim() || isLoading}
                            type="button"
                            aria-label="Send message"
                        >
                            {isLoading ? <Loader2 size={18} className="chatbot__send-spin" /> : <Send size={18} />}
                        </button>
                    </div>
                    <p className="chatbot__disclaimer">
                        Astora may produce inaccurate information. Verify critical details independently.
                    </p>
                </div>
            </div>

            {
                <ChatHistoryDrawer
                    sessions={[]}
                    activeId={null}
                    onSelect={(id) => console.log('Load chat:', id)}
                    onNewChat={clearMessages}
                    isOpen={historyOpen}
                    onClose={() => setHistoryOpen(false)}
                />
            }
        </div>
    );
};