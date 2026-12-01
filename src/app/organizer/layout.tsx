import { PanelShell } from "@/components/panel-shell";
import { requireRole } from "@/lib/auth";

export default async function OrganizerLayout({ children }: LayoutProps<"/organizer">) {
  const user = await requireRole("Organizer");
  return (
    <PanelShell role="Organizer" user={user}>
      {children}
    </PanelShell>
  );
}
