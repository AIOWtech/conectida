"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useViewer } from "@/hooks/use-viewer";
import { REPORT_REASONS } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn, errorMessage } from "@/lib/utils";

export type ReportTarget = { type: "post" | "comment" | "profile" | "community" | "message" | "event" | "opportunity"; id: string; communityId?: string | null };

export function ReportDialog({ target, onClose }: { target: ReportTarget | null; onClose: () => void }) {
  const { me } = useViewer();
  const { toast } = useToast();
  const [reason, setReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!target || !reason) return;
    setBusy(true);
    const { error } = await getBrowserClient().from("reports").insert({
      reporter_id: me.id,
      target_type: target.type,
      target_id: target.id,
      community_id: target.communityId ?? null,
      reason,
      details: details.trim() || null,
    });
    setBusy(false);
    if (error) return toast(errorMessage(error), "error");
    toast("Thanks. Your report was sent to our moderators.");
    setReason("");
    setDetails("");
    onClose();
  }

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Report {target?.type}</DialogTitle></DialogHeader>
        <DialogBody className="space-y-4">
          <div role="radiogroup" aria-label="Reason" className="grid gap-2">
            {REPORT_REASONS.map((r) => (
              <button key={r.value} role="radio" aria-checked={reason === r.value} onClick={() => setReason(r.value)}
                className={cn("rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors", reason === r.value ? "border-primary bg-primary/5" : "border-border hover:bg-muted")}>
                {r.label}
              </button>
            ))}
          </div>
          <Textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} placeholder="Add details (optional)" />
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="danger" disabled={!reason} loading={busy} onClick={submit}>Submit report</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
