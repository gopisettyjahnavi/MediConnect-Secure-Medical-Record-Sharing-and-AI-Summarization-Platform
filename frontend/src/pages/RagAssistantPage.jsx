import React, { useState } from 'react';
import { Bot, RefreshCw, Send, Sparkles } from 'lucide-react';
import Layout from '../components/Layout';
import { api } from '../api/client';

const STARTER_PROMPTS = [
  'Were any of my lab values abnormal or flagged?',
  'What medications am I currently prescribed?',
  'What follow-up actions did my doctors recommend?',
];

export default function RagAssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I am your MediConnect AI assistant powered by LangChain + FAISS RAG. Ask anything about your uploaded lab reports, prescriptions, or clinical summaries.',
      sources: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const sendQuestion = async (text) => {
    const q = (text || input).trim();
    if (!q || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);
    try {
      const resp = await api.queryRag(q);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: resp.answer,
          sources: resp.sources || [],
          provider: resp.provider,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error: ${err.message}`, sources: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReindex = async () => {
    setReindexing(true);
    setStatusMsg('');
    try {
      const res = await api.reindexRag();
      setStatusMsg(
        `Re-indexed ${res.indexed_records} record(s) using ${res.vector_backend}.`
      );
    } catch (err) {
      setStatusMsg(`Re-index failed: ${err.message}`);
    } finally {
      setReindexing(false);
    }
  };

  return (
    <Layout
      title="AI RAG Assistant"
      subtitle="Semantic Q&A across your medical records using LangChain + FAISS"
      actions={
        <button
          className="btn btn-secondary btn-sm"
          onClick={handleReindex}
          disabled={reindexing}
        >
          <RefreshCw size={14} /> {reindexing ? 'Re-indexing…' : 'Rebuild FAISS Index'}
        </button>
      }
    >
      {statusMsg && <div className="alert alert-success mb-4">{statusMsg}</div>}

      <div className="card chat-box">
        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-msg ${msg.role}`}>
              <div className="flex items-center gap-2 mb-1 text-xs" style={{ opacity: 0.8 }}>
                {msg.role === 'assistant' ? (
                  <>
                    <Bot size={13} /> MediConnect RAG{' '}
                    {msg.provider ? `(${msg.provider})` : ''}
                  </>
                ) : (
                  'You'
                )}
              </div>
              <div>{msg.text}</div>
              {msg.sources?.length > 0 && (
                <div className="mt-3 flex-col gap-2">
                  <div className="text-xs font-semibold" style={{ color: 'var(--primary-hover)' }}>
                    Sources cited:
                  </div>
                  {msg.sources.map((s, i) => (
                    <div
                      key={i}
                      style={{
                        background: '#fff',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: '8px 10px',
                        fontSize: '0.78rem',
                      }}
                    >
                      <div className="font-semibold">{s.title}</div>
                      <div className="text-muted mt-1">{s.snippet}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="chat-msg assistant flex items-center gap-2">
              <span className="spinner spinner-dark" /> Searching FAISS index &amp; generating answer…
            </div>
          )}
        </div>

        <div
          className="flex gap-2 wrap"
          style={{
            padding: '10px 18px',
            borderTop: '1px solid var(--border)',
            background: 'var(--surface-subtle)',
          }}
        >
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.76rem' }}
              onClick={() => sendQuestion(p)}
            >
              <Sparkles size={12} color="#0d9488" /> {p}
            </button>
          ))}
        </div>

        <form
          className="chat-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
        >
          <input
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your labs, prescriptions, or doctor advice…"
          />
          <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
            <Send size={16} /> Send
          </button>
        </form>
      </div>
    </Layout>
  );
}
