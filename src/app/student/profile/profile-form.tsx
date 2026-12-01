"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { profileSchema } from "@/lib/validation";
import { updateProfile } from "../actions";

type In = z.input<typeof profileSchema>;
type Out = z.output<typeof profileSchema>;

export function ProfileForm({
  departments,
  defaults,
}: {
  departments: { dept_id: number; dept_code: string; dept_name: string }[];
  defaults: { full_name: string; phone: string; dept_id: number | ""; student_id: string };
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(profileSchema), defaultValues: defaults as In });
  const { errors, isDirty } = form.formState;

  const submit = form.handleSubmit((v) =>
    startTransition(async () => {
      const res = await updateProfile(v);
      if (res.ok) {
        toast.success(res.message);
        form.reset(form.getValues());
        router.refresh();
      } else toast.error(res.error);
    }),
  );

  return (
    <form onSubmit={submit} noValidate className="grid max-w-2xl gap-4 rounded-2xl border bg-card p-5 shadow-xs sm:grid-cols-2" data-testid="profile-form">
      <FormField id="full_name" label="Full name" required error={errors.full_name?.message} className="sm:col-span-2">
        <Input id="full_name" aria-invalid={!!errors.full_name} {...form.register("full_name")} />
      </FormField>
      <FormField id="student_id" label="Student ID" error={errors.student_id?.message} hint="Format 2023-1-60-045">
        <Input id="student_id" aria-invalid={!!errors.student_id} {...form.register("student_id")} />
      </FormField>
      <FormField id="phone" label="Phone" error={errors.phone?.message}>
        <Input id="phone" type="tel" aria-invalid={!!errors.phone} {...form.register("phone")} />
      </FormField>
      <FormField id="dept_id" label="Department" error={errors.dept_id?.message} className="sm:col-span-2">
        <NativeSelect id="dept_id" {...form.register("dept_id")}>
          <option value="">Select…</option>
          {departments.map((d) => <option key={d.dept_id} value={d.dept_id}>{d.dept_code} — {d.dept_name}</option>)}
        </NativeSelect>
      </FormField>
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" disabled={pending || !isDirty} data-testid="save-profile">
          {pending && <Loader2 className="animate-spin" />} Save profile
        </Button>
      </div>
    </form>
  );
}
