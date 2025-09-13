import { useMemo, useRef, useState } from "react";
import styles from "./chatwidget.module.css";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "es", label: "Español" },
];

const initialBotGreeting = {
  en: "Hi! How can I help you today?",
  hi: "नमस्ते! मैं आज आपकी कैसे मदद कर सकता हूँ?",
  es: "¡Hola! ¿Cómo puedo ayudarte hoy?",
};

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState("en");
  const [messages, setMessages] = useState([
    { id: 1, role: "bot", text: initialBotGreeting["en"], lang: "en" },
  ]);
  const [input, setInput] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const nextId = useRef(2);

  const greeting = useMemo(() => initialBotGreeting[language], [language]);

  const toggleOpen = () => setIsOpen((v) => !v);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    const userMsg = {
      id: nextId.current++,
      role: "user",
      text: trimmed,
      lang: language,
    };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);
    try {
      // Placeholder: echo-style bot with language-aware greeting; replace with API later
      const botText = `${greeting}\n\nYou said: ${trimmed}`;
      const botMsg = {
        id: nextId.current++,
        role: "bot",
        text: botText,
        lang: language,
        rating: null, // 'up' | 'down'
      };
      setMessages((m) => [...m, botMsg]);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (id) => setEditingId(id);
  const saveEdit = (id, newText) => {
    setMessages((m) => m.map((msg) => (msg.id === id ? { ...msg, text: newText } : msg)));
    setEditingId(null);
  };
  const cancelEdit = () => setEditingId(null);

  const rateBot = (id, rating) => {
    setMessages((m) => m.map((msg) => (msg.id === id ? { ...msg, rating } : msg)));
    // Placeholder: send feedback to backend later
  };

  return (
    <>
      <div className={styles.fab} onClick={toggleOpen} aria-label="Open chat" role="button" tabIndex={0}>
        💬
      </div>
      {isOpen && (
        <div className={styles.panel}>
          <div className={styles.header}>
            <div>Assistant</div>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className={styles.langSelect}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
            <button className={styles.closeBtn} onClick={toggleOpen}>×</button>
          </div>
          <div className={styles.body}>
            {messages.map((msg) => (
              <div key={msg.id} className={msg.role === "user" ? styles.msgUser : styles.msgBot}>
                {editingId === msg.id ? (
                  <EditRow
                    initial={msg.text}
                    onSave={(t) => saveEdit(msg.id, t)}
                    onCancel={cancelEdit}
                  />
                ) : (
                  <>
                    <div className={styles.msgText}>{msg.text}</div>
                    {msg.role === "user" ? (
                      <div className={styles.msgActions}>
                        <button onClick={() => startEdit(msg.id)} className={styles.linkBtn}>Edit</button>
                      </div>
                    ) : (
                      <div className={styles.msgActions}>
                        <button
                          className={`${styles.linkBtn} ${msg.rating === 'up' ? styles.active : ''}`}
                          onClick={() => rateBot(msg.id, 'up')}
                        >👍</button>
                        <button
                          className={`${styles.linkBtn} ${msg.rating === 'down' ? styles.active : ''}`}
                          onClick={() => rateBot(msg.id, 'down')}
                        >👎</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
            {loading && <div className={styles.loading}>Thinking…</div>}
          </div>
          <div className={styles.inputRow}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message"
              onKeyDown={(e)=> { if (e.key === 'Enter') sendMessage(); }}
            />
            <button onClick={sendMessage}>Send</button>
          </div>
        </div>
      )}
    </>
  );
}

function EditRow({ initial, onSave, onCancel }) {
  const [val, setVal] = useState(initial);
  return (
    <div className={"editRow"}>
      <textarea value={val} onChange={(e)=> setVal(e.target.value)} rows={3} style={{ width: '100%' }} />
      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
        <button onClick={()=> onSave(val)}>Save</button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
