import type { Metadata } from "next";
import { QueryLabPage } from "@/components/query-lab-page";

export const metadata: Metadata = { title: "SQL Query Lab" };

export default function OrganizerQueriesPage() {
  return <QueryLabPage role="Organizer" />;
}
