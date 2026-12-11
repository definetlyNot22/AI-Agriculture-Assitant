import { useState } from 'react';
import { MessageSquareText, Send, BookOpen } from 'lucide-react';
import { chatApi, extractApiError } from '../services/api';
import AlertBanner from '../components/AlertBanner';

const SAMPLE_QUESTIONS = [
  'How do I prevent early blight on tomato leaves?',
  'When should I apply Nitrogen fertilizer to wheat?',
  'How can I raise acidic soil pH safely?',
  'What is the best irrigation method to reduce fungal disease?',
];

export default function ChatbotPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;
    setError('');
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setSending(true);

    try {
      const res = await chatApi.ask(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.bot_response,
          llmConfigured: res.llm_configured,
          provider: res.llm_provider,
          note: res.configuration_note,
          sources: res.sources || [],
        },
      ]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to get a response from the farming assistant.'));
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Farming Chatbot (RAG)</h1>
        <p className="text-sm text-slate-600 mt-1">
          Ask simple questions about crop cultivation, soil pH/NPK, plant diseases, irrigation, fertilizers, and seasonal practices.
        </p>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {SAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendQuestion(q)}
            className="text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-emerald-200 text-agri-800 hover:bg-agri-50 transition"
          >
            {q}
          </button>
        ))}
      </div>

      {error && <AlertBanner type="error">{error}</AlertBanner>}

      {/* Chat Transcript */}
      <div className="card p-4 sm:p-6 min-h-[380px] max-h-[540px] overflow-y-auto space-y-4">
        {messages.length === 0 && (
          <div className="py-12 text-center text-slate-500">
            <MessageSquareText className="h-10 w-10 text-agri-600 mx-auto mb-2" />
            <p className="font-semibold text-slate-800">Start a Farming Conversation</p>
            <p className="text-sm mt-1">
              Answers are grounded in curated agricultural extension documents with source citations.
            </p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-2xl rounded-2xl p-4 text-sm ${
                msg.role === 'user'
                  ? 'bg-agri-700 text-white'
                  : 'bg-agri-50/70 border border-emerald-100 text-slate-800'
              }`}
            >
              {msg.note && (
                <div className="mb-3 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                  {msg.note}
                </div>
              )}
              <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

              {msg.sources?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-emerald-200/70">
                  <p className="text-[11px] font-bold uppercase text-agri-800 flex items-center gap-1 mb-1.5">
                    <BookOpen className="h-3.5 w-3.5" /> Retrieved Reference Sources
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.sources.map((src, sIdx) => (
                      <span
                        key={sIdx}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-slate-700"
                      >
                        {src.document} — {src.section}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-600">
              Searching agricultural knowledge base...
            </div>
          </div>
        )}
      </div>

      {/* Input Box */}
      <form onSubmit={handleSubmit} className="card p-3 flex gap-2">
        <input
          type="text"
          className="input-field flex-1"
          placeholder="Ask about crop diseases, fertilizers, soil pH, or irrigation..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" disabled={sending || !input.trim()} className="btn-primary px-5">
          <Send className="h-4 w-4" />
          Send
        </button>
      </form>
    </div>
  );
}
