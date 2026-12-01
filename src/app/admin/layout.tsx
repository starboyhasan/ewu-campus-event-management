import { PanelShell } from "@/components/panel-shell";
import { requireRole } from "@/lib/auth";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireRole("Admin");
  return (
    <PanelShell role="Admin" user={user}>
      {children}
    </PanelShell>
  );
}
