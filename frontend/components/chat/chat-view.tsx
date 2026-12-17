'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Bug, CloudSun, FlaskConical, Leaf, RotateCcw, Sprout, User } from 'lucide-react'
import type { ChatMessage } from '@/lib/types'
import { sendChatMessage } from '@/lib/api/services'
import { cn } from '@/lib/utils'

const suggestions = [
  { icon: Bug, text: 'How do I control aphids on my mustard crop?' },
  { icon: FlaskConical, text: 'When should I apply urea to wheat?' },
  { icon: CloudSun, text: 'Is it safe to spray pesticide before rain?' },
  { icon: Sprout, text: 'Which crop is best after harvesting rice?' },
]

function newMessage(role: ChatMessage['role'], content: string): ChatMessage {
  return { id: crypto.randomUUID(), role, content, createdAt: new Date().toISOString() }
}

export function ChatView() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, pending])

  async function send(text: string) {
    const content = text.trim()
    if (!content || pending) return
    const history = [...messages, newMessage('user', content)]
    setMessages(history)
    setInput('')
    setPending(true)
    setError(null)
    try {
      const reply = await sendChatMessage(history)
      setMessages((m) => [...m, reply])
    } catch {
      setError('The assistant could not respond. Please try again.')
    } finally {
      setPending(false)
      textareaRef.current?.focus()
    }
  }

  return (
    <section className="flex h-[calc(100dvh-9rem)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="relative flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Leaf className="size-5" aria-hidden="true" />
            <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-card bg-chart-2" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <h2 className="font-semibold">Krishi Mitra</h2>
            <p className="text-xs text-muted-foreground">AI agronomist · Online</p>
          </div>
        </div>
        {messages.length > 0 ? (
          <button
            type="button"
            onClick={() => setMessages([])}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            New chat
          </button>
        ) : null}
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto bg-background/60 px-4 py-6 md:px-8" aria-live="polite">
        {messages.length === 0 ? (
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 py-6 text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
              <Sprout className="size-8" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-2">
              <h3 className="text-2xl font-bold tracking-tight text-balance">How can I help your farm today?</h3>
              <p className="leading-relaxed text-muted-foreground text-pretty">
                Ask about pests, diseases, fertilizers, irrigation, weather or government schemes.
              </p>
            </div>
            <ul className="grid w-full gap-3 sm:grid-cols-2">
              {suggestions.map((s) => (
                <li key={s.text}>
                  <button
                    type="button"
                    onClick={() => send(s.text)}
                    className="flex h-full w-full items-start gap-3 rounded-xl border border-border bg-card p-4 text-left text-sm transition-all hover:border-primary/40 hover:shadow-sm"
                  >
                    <s.icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    {s.text}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol className="mx-auto flex max-w-3xl flex-col gap-5">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {pending ? (
              <li className="flex gap-3">
                <Avatar role="assistant" />
                <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-card px-4 py-3 shadow-sm ring-1 ring-border">
                  <span className="sr-only">Assistant is typing</span>
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="size-2 animate-bounce rounded-full bg-primary/60" style={{ animationDelay: `${d}ms` }} aria-hidden="true" />
                  ))}
                </div>
              </li>
            ) : null}
          </ol>
        )}
        {error ? <p role="alert" className="mx-auto mt-4 max-w-3xl text-sm text-destructive">{error}</p> : null}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
        className="border-t border-border p-3 md:p-4"
      >
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-input bg-card p-2 focus-within:ring-2 focus-within:ring-ring/50">
          <label htmlFor="chat-input" className="sr-only">Message</label>
          <textarea
            ref={textareaRef}
            id="chat-input"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send(input)
              }
            }}
            placeholder="Ask anything about your crops…"
            className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            disabled={!input.trim() || pending}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
            aria-label="Send message"
          >
            <ArrowUp className="size-5" />
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          AI advice is guidance only. Consult your local Krishi Vigyan Kendra for critical decisions.
        </p>
      </form>
    </section>
  )
}

function Avatar({ role }: { role: ChatMessage['role'] }) {
  return (
    <span
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-lg',
        role === 'assistant' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
      )}
      aria-hidden="true"
    >
      {role === 'assistant' ? <Leaf className="size-4" /> : <User className="size-4" />}
    </span>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'
  const time = new Date(message.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  return (
    <li className={cn('flex gap-3', isUser && 'flex-row-reverse')}>
      <Avatar role={message.role} />
      <div className={cn('flex max-w-[85%] flex-col gap-1', isUser && 'items-end')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line',
            isUser ? 'rounded-tr-sm bg-primary text-primary-foreground' : 'rounded-tl-sm bg-card shadow-sm ring-1 ring-border',
          )}
        >
          <span className="sr-only">{isUser ? 'You said: ' : 'Assistant said: '}</span>
          {message.content}
        </div>
        <time dateTime={message.createdAt} className="text-[11px] text-muted-foreground">{time}</time>
      </div>
    </li>
  )
}
