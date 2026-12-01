import { EventDetail } from "@/components/event-detail";

export default async function AdminEventPage({ params }: PageProps<"/admin/events/[id]">) {
  const { id } = await params;
  return <EventDetail eventId={Number(id)} base="/admin/events" />;
}
