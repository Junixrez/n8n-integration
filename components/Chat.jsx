/**
 * Chat component for RAG queries
 * Sends queries to /api/query and displays responses with sources
 */
import { useState, useRef, useEffect } from 'react';

export default function Chat({ documents }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: input,
          chatHistory: messages,
        }),
      });

      if (!res.ok) throw new Error('Query failed');

      const { answer, sources } = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: answer,
          sources,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Error: ' + err.message },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-messages">
        {messages.length === 0 && (
          <p style={{ color: '#666', textAlign: 'center', marginTop: '2rem' }}>
            {documents.length > 0
              ? 'Ask a question about your uploaded documents!'
              : 'Upload a document to start chatting.'}
          </p>
        )}
        
        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.role}`}>
            <div>{msg.content}</div>
            {msg.sources && msg.sources.length > 0 && (
              <div className="sources">
                <strong>Sources:</strong>{' '}
                {msg.sources.map((s) => s.filename).filter((v, i, a) => a.indexOf(v) === i).join(', ')}
              </div>
            )}
          </div>
        ))}
        
        {loading && (
          <div className="message assistant">
            <em>Thinking...</em>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question..."
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
