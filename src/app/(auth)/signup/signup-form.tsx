"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import { signupSchema } from "@/lib/validation";
import { signUp } from "../actions";

type In = z.input<typeof signupSchema>;
type Out = z.output<typeof signupSchema>;

export function SignupForm({ departments }: { departments: { dept_id: number; dept_code: string; dept_name: string }[] }) {
  const [pending, startTransition] = React.useTransition();
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(signupSchema),
    defaultValues: { full_name: "", email: "", student_id: "", dept_id: "", password: "", confirm: "" },
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      const res = await signUp(values);
      if (res && !res.ok) toast.error(res.error);
      else if (res?.ok) toast.success(res.message ?? "Account created");
    }),
  );

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <FormField id="full_name" label="Full name" error={errors.full_name?.message} required className="sm:col-span-2">
        <Input id="full_name" autoComplete="name" aria-invalid={!!errors.full_name} {...form.register("full_name")} />
      </FormField>
      <FormField id="email" label="Email" error={errors.email?.message} required className="sm:col-span-2">
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
      </FormField>
      <FormField id="student_id" label="Student ID" error={errors.student_id?.message} hint="e.g. 2023-1-60-045">
        <Input id="student_id" placeholder="2023-1-60-045" aria-invalid={!!errors.student_id} {...form.register("student_id")} />
      </FormField>
      <FormField id="dept_id" label="Department" error={errors.dept_id?.message}>
        <NativeSelect id="dept_id" {...form.register("dept_id")}>
          <option value="">Select…</option>
          {departments.map((d) => (
            <option key={d.dept_id} value={d.dept_id}>
              {d.dept_code} — {d.dept_name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id="password" label="Password" error={errors.password?.message} required>
        <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
      </FormField>
      <FormField id="confirm" label="Confirm password" error={errors.confirm?.message} required>
        <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
      </FormField>
      <Button type="submit" size="lg" className="h-10 sm:col-span-2" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Create account
      </Button>
    </form>
  );
}
