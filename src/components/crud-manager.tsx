"use client";

import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, type Column, type Filter } from "@/components/data-table";
import { EntityFormDialog } from "@/components/entity-form-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteEntity, saveEntity } from "@/app/admin/entity-actions";
import { ENTITY_SCHEMAS, type EntityKey, type FieldConfig } from "@/lib/entities";

type Key = Record<string, number>;

/** Full Create / Read / Update / Delete UI for one admin-managed table. */
export function CrudManager<T extends Record<string, unknown>>({
  entity,
  label,
  rows,
  columns,
  fields,
  getKey,
  toDefaults,
  emptyDefaults,
  describe,
  searchText,
  filters,
}: {
  entity: EntityKey;
  label: string;
  rows: T[];
  columns: Column<T>[];
  fields: FieldConfig[];
  getKey: (row: T) => Key;
  toDefaults: (row: T) => Record<string, unknown>;
  emptyDefaults: Record<string, unknown>;
  describe: (row: T) => string;
  searchText: (row: T) => string;
  filters?: Filter<T>[];
}) {
  const [editing, setEditing] = React.useState<T | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<T | null>(null);

  const actionCol: Column<T> = {
    key: "_actions",
    header: "Actions",
    headerClassName: "text-right",
    className: "text-right whitespace-nowrap",
    cell: (row) => (
      <div className="inline-flex gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Edit ${describe(row)}`}
          onClick={() => {
            setEditing(row);
            setFormOpen(true);
          }}
        >
          <Pencil />
        </Button>
        <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" aria-label={`Delete ${describe(row)}`} onClick={() => setDeleting(row)}>
          <Trash2 />
        </Button>
      </div>
    ),
  };

  return (
    <>
      <DataTable
        rows={rows}
        columns={[...columns, actionCol]}
        rowKey={(r) => Object.values(getKey(r)).join("-")}
        searchText={searchText}
        searchPlaceholder={`Search ${label.toLowerCase()}s…`}
        filters={filters}
        caption={`${label} list`}
        emptyTitle={`No ${label.toLowerCase()}s yet`}
        emptyDescription={`Create the first ${label.toLowerCase()} to get started.`}
        toolbar={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            data-testid="add-button"
          >
            <Plus /> Add {label.toLowerCase()}
          </Button>
        }
      />
      <EntityFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `Edit ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
        schema={ENTITY_SCHEMAS[entity]}
        fields={fields}
        isEdit={!!editing}
        defaults={editing ? toDefaults(editing) : emptyDefaults}
        onSubmit={(values) => saveEntity(entity, editing ? getKey(editing) : null, values)}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${label.toLowerCase()}?`}
        description={
          <>
            <b>{deleting ? describe(deleting) : ""}</b> will be permanently removed. This cannot be undone.
          </>
        }
        action={() => deleteEntity(entity, getKey(deleting!))}
      />
    </>
  );
}
