import { MessageCircle } from "lucide-react";

export default function MessagesIndex() {
  return (
    <div className="hidden h-full flex-col items-center justify-center gap-2 p-8 text-center lg:flex">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><MessageCircle className="size-7" /></div>
      <h2 className="text-lg font-bold">Your messages</h2>
      <p className="max-w-xs text-sm text-muted-foreground">Choose a conversation, or start a new one with the compose button.</p>
    </div>
  );
}
