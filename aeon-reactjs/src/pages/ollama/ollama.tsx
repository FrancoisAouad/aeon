import React, { useState, useRef, useEffect } from 'react';
import { Send, Cpu, Loader2, Sparkles } from 'lucide-react';
import './ollama.css';

interface Message {
    id: number;
    content: string;
    role: 'user' | 'assistant' | 'error';
}

export const OllamaPage: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const ACTUAL_API_ENDPOINT = 'http://localhost:8080/api/ollama/chat';

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
        }
    }, [input]);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage = input.trim();
        const newMessage: Message = { id: Date.now(), content: userMessage, role: 'user' };

        setMessages(prev => [...prev, newMessage]);
        setInput('');
        setIsLoading(true);

        if (textareaRef.current) textareaRef.current.style.height = 'auto';

        try {
            const response = await fetch(ACTUAL_API_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: userMessage, sessionId: 1 }),
            });

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const data = await response.json();
            const aiContent = data.response || "No response received.";

            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                content: aiContent,
                role: 'assistant'
            }]);

        } catch (error) {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                content: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
                role: 'error'
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="app-wrapper">
            <div className="chat-card">
                <div className="chat-header">
                    <div className="header-title">
                        <Sparkles size={24} className="header-icon" />
                        <span>Astora</span>
                    </div>
                    <div className="header-status">
                        <span className="status-dot" /> Online
                    </div>
                </div>

                <div className="chat-messages-area">
                    {messages.length === 0 && (
                        <div className="empty-state" style={{ margin: 'auto', textAlign: 'center', color: '#9ca3af' }}>
                            <Cpu size={64} className="empty-icon" style={{ marginBottom: '20px', color: '#e5e7eb' }} />
                            <h2 style={{ color: '#374151', marginBottom: '10px' }}>How can I help you?</h2>
                            <p>Ask about code, Jenkins, or general questions.</p>
                        </div>
                    )}

                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`message-row ${msg.role === 'user' ? 'row-user' : 'row-assistant'}`}
                        >
                            <div className={`message-bubble ${msg.role}`}>
                                {msg.content}
                            </div>
                        </div>
                    ))}

                    {isLoading && (
                        <div className="message-row row-assistant">
                            <div className="loading-bubble">
                                <Loader2 size={18} className="spin" />
                                <span>Thinking...</span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className="chat-input-area">
                    <textarea
                        ref={textareaRef}
                        className="chat-input"
                        placeholder="Type a message..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={isLoading}
                        rows={1}
                    />
                    <button
                        className="send-button"
                        onClick={handleSend}
                        disabled={!input.trim() || isLoading}
                    >
                        <Send size={22} />
                    </button>
                </div>
            </div>
        </div>
    );
};