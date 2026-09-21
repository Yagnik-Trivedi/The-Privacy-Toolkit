// src/components/ChatWidget.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import './ChatWidget.css';

const GREETING = {
  role: 'bot',
  response: {
    title: 'Privacy Guide',
    what: "Hi! Ask me how to use any of the tools here, or what a term like metadata or steganography actually means — I'll explain it and take you to the right page.",
    why: null,
    how: null,
    safety: null,
    cta_label: null,
    cta_path: null,
  },
};

const SUGGESTIONS = [
  'What is metadata?',
  'What is steganography?',
  'Does my photo reveal my location?',
  'Send a note that deletes itself',
];

const ChatWidget = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (e, presetText) => {
    e?.preventDefault();
    const text = (presetText ?? input).trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/assistant', { message: text });
      setMessages((prev) => [...prev, { role: 'bot', response: data.response }]);
    } catch (err) {
      setMessages((prev) => [...prev, {
        role: 'bot',
        response: {
          title: 'Hmm',
          what: "Sorry, I couldn't reach the guide right now. Try again in a moment.",
          why: null, how: null, safety: null, cta_label: null, cta_path: null,
        },
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleCta = (path) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <div className="chat-widget-root">
      <AnimatePresence>
        {open && (
          <motion.div
            className="chat-widget-panel"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2 }}
          >
            <div className="chat-widget-header">
              <span><ShieldCheck size={16} strokeWidth={2.2} /> Privacy Guide</span>
              <button onClick={() => setOpen(false)} aria-label="Close guide" className="chat-widget-close">
                <X size={16} />
              </button>
            </div>

            <div className="chat-widget-messages" ref={scrollRef}>
              {messages.map((m, i) => (
                <div key={i} className={`chat-bubble chat-bubble-${m.role}`}>
                  {m.role === 'user' ? (
                    <p>{m.text}</p>
                  ) : (
                    <div className="chat-bot-content">
                      <strong>{m.response.title}</strong>
                      {m.response.what && <p>{m.response.what}</p>}
                      {m.response.why && <p><em>Why it matters:</em> {m.response.why}</p>}
                      {m.response.how && <p><em>How it works:</em> {m.response.how}</p>}
                      {m.response.safety && <p><em>Safety:</em> {m.response.safety}</p>}
                      {m.response.cta_path && (
                        <button className="chat-cta-btn" onClick={() => handleCta(m.response.cta_path)}>
                          {m.response.cta_label}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="chat-bubble chat-bubble-bot">
                  <div className="chat-typing"><span /><span /><span /></div>
                </div>
              )}

              {messages.length === 1 && !loading && (
                <div className="chat-suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" onClick={(e) => handleSend(e, s)}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form className="chat-widget-input-row" onSubmit={handleSend}>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about a tool…"
                aria-label="Ask the privacy guide"
              />
              <button type="submit" aria-label="Send" disabled={loading || !input.trim()}>
                <Send size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        className="chat-widget-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close privacy guide' : 'Open privacy guide'}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </div>
  );
};

export default ChatWidget;
