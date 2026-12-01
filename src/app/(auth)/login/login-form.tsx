"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ShieldCheck, UserCog, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form-field";
import { loginSchema } from "@/lib/validation";
import { signIn } from "../actions";

type Values = z.infer<typeof loginSchema>;

const DEMOS = [
  { email: "admin@ewu.demo", label: "Admin", icon: ShieldCheck },
  { email: "organizer@ewu.demo", label: "Organizer", icon: UserCog },
  { email: "student@ewu.demo", label: "Student", icon: GraduationCap },
];

export function LoginForm({ next }: { next?: string }) {
  const [pending, startTransition] = React.useTransition();
  const form = useForm<Values>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors } = form.formState;

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      const res = await signIn(values, next);
      if (res && !res.ok) toast.error(res.error);
    }),
  );

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField id="email" label="Email" error={errors.email?.message} required>
          <Input id="email" type="email" autoComplete="email" placeholder="you@ewubd.edu" aria-invalid={!!errors.email} {...form.register("email")} />
        </FormField>
        <FormField id="password" label="Password" error={errors.password?.message} required>
          <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register("password")} />
        </FormField>
        <Button type="submit" size="lg" className="h-10 w-full" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Sign in
        </Button>
      </form>

      <div className="rounded-xl border bg-muted/40 p-4">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Demo accounts · password Demo@12345</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DEMOS.map((d) => (
            <Button
              key={d.email}
              type="button"
              variant="outline"
              className="h-auto flex-col gap-1 py-2.5"
              onClick={() => {
                form.setValue("email", d.email);
                form.setValue("password", "Demo@12345");
              }}
            >
              <d.icon className="size-4" />
              <span className="text-xs">{d.label}</span>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
