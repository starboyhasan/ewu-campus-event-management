import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { VenueFinder } from "./venue-finder";

export const metadata: Metadata = { title: "Venue finder" };

export default function VenueFinderPage() {
  return (
    <>
      <PageHeader
        eyebrow="Plan"
        title="Venue finder"
        description="Pick a time slot and the size you need. get_free_venues() uses NOT EXISTS to drop every venue with an overlapping approved event."
      />
      <VenueFinder />
    </>
  );
}
