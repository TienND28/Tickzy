import React, { useEffect, useRef, useState } from "react";

interface Message {
  id: number;
  sender: "user" | "admin";
  text: string;
  time: string;
}

const ContactAdmin: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, sender: "admin", text: "Xin chào! Tôi có thể giúp gì cho bạn?", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const pushMessage = (msg: Message) => setMessages(prev => [...prev, msg]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    pushMessage({ id: Date.now(), sender: "user", text, time: now });
    setInput("");
    
    setTimeout(() => {
      pushMessage({
        id: Date.now() + 1,
        sender: "admin",
        text: "Cảm ơn, chúng tôi sẽ trả lời sớm!",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      });
    }, 900);
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.avatar}>A</div>
          <div style={styles.title}>
            <div style={styles.name}>Admin Support</div>
            <div style={styles.status}>Online</div>
          </div>
        </div>
        <div style={styles.actions}>
          <button title="Search" style={styles.iconBtn}>🔍</button>
          <button title="More" style={styles.iconBtn}>⋯</button>
        </div>
      </div>

      <div style={styles.messages} role="log" aria-live="polite">
        {messages.map(msg => (
          <div key={msg.id} style={{
            ...styles.msgRow,
            ...(msg.sender === "user" ? styles.outgoing : styles.incoming)
          }}>
            {msg.sender === "admin" && <div style={styles.msgAvatar}>A</div>}
            <div style={{
              ...styles.bubble,
              ...(msg.sender === "user" ? styles.userBubble : styles.adminBubble)
            }}>
              <div style={styles.text}>{msg.text}</div>
              <div style={{
                ...styles.time,
                ...(msg.sender === "user" ? styles.userTime : {})
              }}>{msg.time}</div>
            </div>
            {msg.sender === "user" && <div style={styles.spacer} />}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div style={styles.inputArea}>
        <button style={{ ...styles.iconBtn, marginLeft: '8px' }}>😊</button>
        <textarea
          style={styles.textarea}
          placeholder="Nhập tin nhắn... (Shift+Enter xuống dòng, Enter gửi)"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
        />
        <button style={styles.sendBtn} onClick={handleSend}>Gửi</button>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    width: '100%',
    maxWidth: '100%',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    borderRadius: '0',
    boxShadow: 'none',
    overflow: 'hidden',
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial',
    background: '#fff',
  },
  header: {
    height: '80px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '15px 20px',
    borderBottom: '1px solid #eee',
    background: 'linear-gradient(90deg,#ffffff,#f8fbff)',
    position: 'relative',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
  },
  avatar: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    background: '#1976d2',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 600,
    fontSize: '20px',
  },
  title: {},
  name: {
    fontWeight: 600,
    fontSize: '18px',
  },
  status: {
    fontSize: '14px',
    color: '#4caf50',
  },
  actions: {
    position: 'absolute',
    right: '20px',
    display: 'flex',
    gap: '8px',
  },
  iconBtn: {
    border: 'none',
    background: 'transparent',
    fontSize: '20px',
    cursor: 'pointer',
    padding: '8px',
    color: '#555',
  },
  messages: {
    flex: 1,
    padding: '20px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    background: 'linear-gradient(180deg,#f5f7fb,#ffffff)',
  },
  msgRow: {
    display: 'flex',
    alignItems: 'flex-end',
  },
  incoming: {
    justifyContent: 'flex-start',
  },
  outgoing: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '65%',
    padding: '14px 16px',
    borderRadius: '18px',
    position: 'relative',
    boxShadow: '0 1px 0 rgba(0,0,0,0.06)',
    fontSize: '15px',
  },
  adminBubble: {
    background: '#fff',
    border: '1px solid #e6eef8',
    color: '#111',
    borderTopLeftRadius: '4px',
  },
  userBubble: {
    background: 'linear-gradient(180deg,#0078ff,#0066df)',
    color: '#fff',
    borderTopRightRadius: '4px',
  },
  text: {
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
  },
  time: {
    fontSize: '12px',
    color: 'rgba(0,0,0,0.45)',
    marginTop: '8px',
    textAlign: 'right',
  },
  userTime: {
    color: 'rgba(255,255,255,0.85)',
  },
  msgAvatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: '#1976d2',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 600,
    marginRight: '8px',
  },
  spacer: {},
  inputArea: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px',
    borderTop: '1px solid #eee',
    background: '#fff',
  },
  textarea: {
    flex: 1,
    resize: 'none',
    padding: '10px 12px',
    borderRadius: '18px',
    border: '1px solid #e6eef8',
    minHeight: '38px',
    maxHeight: '120px',
    overflow: 'auto',
    fontSize: '14px',
    outline: 'none',
    fontFamily: 'inherit',
  },
  sendBtn: {
    background: '#0078ff',
    color: '#fff',
    border: 'none',
    padding: '8px 14px',
    borderRadius: '16px',
    cursor: 'pointer',
    fontWeight: 600,
  },
};

export default ContactAdmin;