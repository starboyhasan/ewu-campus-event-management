"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type FieldValues, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { adminEventSchema, EVENT_STATUSES, eventSchema } from "@/lib/validation";
import { findFreeVenues, saveEvent } from "@/lib/event-actions";
import { cn } from "@/lib/utils";

type Option = { value: number; label: string };
type Venue = { venue_id: number; venue_name: string; building: string; room_no: string; capacity: number };

export type EventFormValues = {
  title: string;
  description: string;
  category_id: number | "";
  club_id: number | "";
  venue_id: number | "";
  start_time: string;
  end_time: string;
  registration_deadline: string;
  max_participants: number | "";
  organizer_id?: number | "";
  status?: string;
  rejection_reason?: string;
};

export function EventForm({
  mode,
  eventId,
  defaults,
  categories,
  clubs,
  venues,
  organizers,
  backHref,
}: {
  mode: "admin" | "organizer";
  eventId: number | null;
  defaults: EventFormValues;
  categories: Option[];
  clubs: Option[];
  venues: Venue[];
  organizers?: Option[];
  backHref: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [checking, startCheck] = React.useTransition();
  const [free, setFree] = React.useState<Venue[] | null>(null);
  const schema = mode === "admin" ? adminEventSchema : eventSchema;
  const form = useForm<FieldValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<FieldValues>,
    defaultValues: defaults,
  });
  const errors = form.formState.errors;
  const err = (k: string) => errors[k]?.message as string | undefined;

  const [start, end, venueId, maxP, status] = useWatch({
    control: form.control,
    name: ["start_time", "end_time", "venue_id", "max_participants", "status"],
  });
  const selectedVenue = venues.find((v) => v.venue_id === Number(venueId));

  const checkVenues = () =>
    startCheck(async () => {
      const res = await findFreeVenues({ start, end, minCapacity: Number(maxP) || 1, excludeEventId: eventId });
      if (res.ok) {
        setFree(res.data ?? []);
        if (!res.data?.length) toast.warning("No venue is free for that slot and size.");
      } else {
        setFree(null);
        toast.error(res.error);
      }
    });

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      const res = await saveEvent(eventId, values);
      if (res.ok) {
        toast.success(res.message ?? "Saved");
        router.push(backHref);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    }),
  );

  const freeIds = new Set(free?.map((v) => v.venue_id));

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_340px]" data-testid="event-form">
      <div className="space-y-5 rounded-2xl border bg-card p-5 shadow-xs">
        <FormField id="title" label="Title" required error={err("title")}>
          <Input id="title" aria-invalid={!!err("title")} {...form.register("title")} />
        </FormField>
        <FormField id="description" label="Description" error={err("description")}>
          <Textarea id="description" rows={4} {...form.register("description")} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="category_id" label="Category" required error={err("category_id")}>
            <NativeSelect id="category_id" aria-invalid={!!err("category_id")} {...form.register("category_id")}>
              <option value="">Select…</option>
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </NativeSelect>
          </FormField>
          <FormField id="club_id" label="Club" error={err("club_id")} hint="Leave empty for a university / department event">
            <NativeSelect id="club_id" {...form.register("club_id")}>
              <option value="">— None (university event) —</option>
              {clubs.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </NativeSelect>
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="start_time" label="Starts" required error={err("start_time")}>
            <Input id="start_time" type="datetime-local" aria-invalid={!!err("start_time")} {...form.register("start_time")} />
          </FormField>
          <FormField id="end_time" label="Ends" required error={err("end_time")}>
            <Input id="end_time" type="datetime-local" aria-invalid={!!err("end_time")} {...form.register("end_time")} />
          </FormField>
          <FormField id="registration_deadline" label="Registration deadline" required error={err("registration_deadline")}>
            <Input id="registration_deadline" type="datetime-local" aria-invalid={!!err("registration_deadline")} {...form.register("registration_deadline")} />
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="venue_id" label="Venue" required error={err("venue_id")} hint={selectedVenue ? `Capacity ${selectedVenue.capacity}` : undefined}>
            <NativeSelect id="venue_id" aria-invalid={!!err("venue_id")} {...form.register("venue_id")}>
              <option value="">Select…</option>
              {venues.map((v) => (
                <option key={v.venue_id} value={v.venue_id}>
                  {v.venue_name} ({v.capacity}){free ? (freeIds.has(v.venue_id) ? " ✓ free" : " — busy/too small") : ""}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="max_participants" label="Max participants" required error={err("max_participants")}>
            <Input id="max_participants" type="number" min={1} aria-invalid={!!err("max_participants")} {...form.register("max_participants")} />
          </FormField>
        </div>
        {mode === "admin" && (
          <div className="grid gap-4 border-t pt-5 sm:grid-cols-2">
            <FormField id="organizer_id" label="Organizer" required error={err("organizer_id")}>
              <NativeSelect id="organizer_id" {...form.register("organizer_id")}>
                <option value="">Select…</option>
                {organizers?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </NativeSelect>
            </FormField>
            <FormField id="status" label="Status" required error={err("status")}>
              <NativeSelect id="status" {...form.register("status")}>
                {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </NativeSelect>
            </FormField>
            {status === "Rejected" && (
              <FormField id="rejection_reason" label="Rejection reason" className="sm:col-span-2" error={err("rejection_reason")}>
                <Textarea id="rejection_reason" rows={2} {...form.register("rejection_reason")} />
              </FormField>
            )}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t pt-5">
          <Button type="button" variant="outline" onClick={() => router.push(backHref)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending} data-testid="event-submit">
            {pending && <Loader2 className="animate-spin" />}
            {eventId ? "Save changes" : mode === "organizer" ? "Submit for approval" : "Create event"}
          </Button>
        </div>
      </div>

      <aside className="h-fit space-y-3 rounded-2xl border bg-card p-5 shadow-xs lg:sticky lg:top-20">
        <div>
          <p className="font-heading text-lg font-semibold">Venue availability</p>
          <p className="text-xs text-muted-foreground">
            Runs <code className="rounded bg-muted px-1">get_free_venues()</code> — a <b>NOT EXISTS</b> subquery that excludes venues with an
            overlapping approved event.
          </p>
        </div>
        <Button type="button" variant="secondary" className="w-full" onClick={checkVenues} disabled={checking || !start || !end} data-testid="check-venues">
          {checking ? <Loader2 className="animate-spin" /> : <Search />} Check free venues
        </Button>
        {free && (
          <ul className="max-h-80 space-y-1.5 overflow-y-auto" data-testid="free-venues">
            {free.length === 0 && <li className="text-sm text-muted-foreground">No venue is free for that slot.</li>}
            {free.map((v) => (
              <li key={v.venue_id}>
                <button
                  type="button"
                  onClick={() => form.setValue("venue_id", String(v.venue_id), { shouldValidate: true })}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    Number(venueId) === v.venue_id && "border-primary bg-primary/5",
                  )}
                >
                  {Number(venueId) === v.venue_id ? <CheckCircle2 className="size-4 text-primary" /> : <MapPin className="size-4 text-muted-foreground" />}
                  <span className="flex-1">
                    <span className="block font-medium">{v.venue_name}</span>
                    <span className="text-xs text-muted-foreground">{v.building} · {v.room_no}</span>
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">{v.capacity}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </form>
  );
}
