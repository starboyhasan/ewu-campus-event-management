import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { CategoriesClient } from "./client";

export const metadata: Metadata = { title: "Event categories" };

export default async function CategoriesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("event_categories").select("category_id, category_name, events(count)").order("category_name");
  const rows = (data ?? []).map((c) => ({ category_id: c.category_id, category_name: c.category_name, event_count: c.events?.[0]?.count ?? 0 }));
  return (
    <>
      <PageHeader eyebrow="Manage" title="Event categories" description="Categories group events (Seminar, Workshop, Competition…). A category in use cannot be deleted." />
      <CategoriesClient rows={rows} />
    </>
  );
}
