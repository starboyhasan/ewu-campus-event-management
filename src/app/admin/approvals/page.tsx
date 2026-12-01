import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { ApprovalsClient } from "./client";

export const metadata: Metadata = { title: "Approval queue" };

export default async function ApprovalsPage() {
  const supabase = await createClient();
  // Q15: pending events + EXISTS subquery flagging venue clashes with approved bookings
  const { data, error } = await supabase.rpc("get_pending_events_with_conflicts");
  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Event approval queue"
        description="Approve or reject pending events. Events that clash with an approved booking at the same venue are flagged — the database refuses to approve them."
      />
      {error ? <p className="text-destructive">Could not load the queue.</p> : <ApprovalsClient rows={data ?? []} />}
    </>
  );
}
