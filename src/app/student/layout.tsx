import { PanelShell } from "@/components/panel-shell";
import { requireRole } from "@/lib/auth";

export default async function StudentLayout({ children }: LayoutProps<"/student">) {
  const user = await requireRole("Student");
  return (
    <PanelShell role="Student" user={user}>
      {children}
    </PanelShell>
  );
}
