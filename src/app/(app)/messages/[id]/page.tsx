import { ChatPanel } from "@/components/messages/chat-panel";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChatPanel key={id} conversationId={id} />;
}
