import React, { useState } from 'react';
import api from '../../services/api';

const actions = [
  { id: 'summarize', label: 'Summarize' },
  { id: 'grammar', label: 'Fix grammar' },
  { id: 'rewrite', label: 'Rewrite' },
  { id: 'generate', label: 'Generate' },
];

export default function AIAssistant({ documentId, getDocumentText }) {
  const [open, setOpen] = useState(true);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(action = 'question', requestText = question) {
    const text = requestText.trim();
    if (!text || busy) return;
    setMessages(current => [...current, { role: 'user', text }]);
    setQuestion('');
    setBusy(true);
    try {
      const response = await api.post('/ai/chat', {
        action,
        message: text,
        documentId,
        documentText: getDocumentText(),
      });
      setMessages(current => [...current, { role: 'assistant', text: response.data.reply || 'No response returned.' }]);
    } catch (error) {
      setMessages(current => [...current, {
        role: 'assistant',
        text: error.response?.data?.message || 'AI request failed.',
      }]);
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    ask('question');
  }

  function runAction(action) {
    const requests = {
      summarize: 'Summarize this document.',
      grammar: 'Correct the grammar and spelling in this document.',
      rewrite: 'Rewrite this document clearly and professionally.',
      generate: 'Generate useful content to add to this document.',
    };
    ask(action, requests[action]);
  }

  if (!open) {
    return <button type="button" className="syncdoc-ai-open" onClick={() => setOpen(true)}>AI Assistant</button>;
  }

  return (
    <aside className="syncdoc-ai-panel">
      <div className="syncdoc-ai-header">
        <div><strong>AI Assistant</strong><small>NVIDIA</small></div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close AI Assistant">×</button>
      </div>
      <div className="syncdoc-ai-actions">
        {actions.map(action => (
          <button type="button" key={action.id} onClick={() => runAction(action.id)} disabled={busy}>{action.label}</button>
        ))}
      </div>
      <div className="syncdoc-ai-messages" aria-live="polite">
        {!messages.length && <p className="syncdoc-ai-empty">Ask a question about the document or choose a writing action.</p>}
        {messages.map((message, index) => (
          <div className={`syncdoc-ai-message ${message.role}`} key={`${message.role}-${index}`}>{message.text}</div>
        ))}
        {busy && <div className="syncdoc-ai-message assistant">Thinking...</div>}
      </div>
      <form className="syncdoc-ai-form" onSubmit={submit}>
        <textarea value={question} onChange={event => setQuestion(event.target.value)} placeholder="Ask about this document..." />
        <button type="submit" disabled={busy || !question.trim()}>Send</button>
      </form>
    </aside>
  );
}
