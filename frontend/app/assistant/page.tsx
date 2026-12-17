import type { Metadata } from 'next'
import { ChatView } from '@/components/chat/chat-view'

export const metadata: Metadata = { title: 'AI Assistant' }

export default function AssistantPage() {
  return <ChatView />
}
