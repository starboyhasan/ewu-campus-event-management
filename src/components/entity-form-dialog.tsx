"use client";

import * as React from "react";
import { useForm, type FieldValues, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";
import type { FieldConfig } from "@/lib/entities";
import type { ActionResult } from "@/lib/errors";
import { cn } from "@/lib/utils";

/** Generic add/edit dialog driven by a zod schema and a list of field configs. */
export function EntityFormDialog({
  open,
  onOpenChange,
  title,
  description,
  schema,
  fields,
  defaults,
  isEdit,
  onSubmit,
  submitLabel,
  wide,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  schema: z.ZodType;
  fields: FieldConfig[];
  defaults: Record<string, unknown>;
  isEdit: boolean;
  onSubmit: (values: Record<string, unknown>) => Promise<ActionResult<unknown>>;
  submitLabel?: string;
  wide?: boolean;
}) {
  const [pending, startTransition] = React.useTransition();
  const form = useForm<FieldValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<FieldValues>,
    defaultValues: defaults,
  });

  React.useEffect(() => {
    if (open) form.reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      const res = await onSubmit(values);
      if (res.ok) {
        toast.success(res.message ?? "Saved");
        onOpenChange(false);
      } else {
        toast.error(res.error);
      }
    }),
  );

  const errors = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-h-[90dvh] overflow-y-auto", wide ? "sm:max-w-2xl" : "sm:max-w-lg")}>
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate data-testid="entity-form">
          {fields.map((f) => {
            const err = errors[f.name]?.message as string | undefined;
            const disabled = isEdit && f.lockOnEdit;
            const common = {
              id: f.name,
              "aria-invalid": !!err,
              "aria-describedby": err ? `${f.name}-error` : undefined,
              disabled,
              placeholder: f.placeholder,
              ...form.register(f.name),
            };
            return (
              <FormField
                key={f.name}
                id={f.name}
                label={f.label}
                required={f.required}
                error={err}
                hint={disabled ? "Part of the record key — delete and re-add to change." : f.hint}
                className={cn((f.full || f.type === "textarea") && "sm:col-span-2")}
              >
                {f.type === "textarea" ? (
                  <Textarea rows={3} {...common} />
                ) : f.type === "select" ? (
                  <NativeSelect {...common}>
                    <option value="">Select…</option>
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </NativeSelect>
                ) : (
                  <Input type={f.type} {...common} />
                )}
              </FormField>
            );
          })}
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending} data-testid="entity-submit">
              {pending && <Loader2 className="animate-spin" />}
              {submitLabel ?? (isEdit ? "Save changes" : "Create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
