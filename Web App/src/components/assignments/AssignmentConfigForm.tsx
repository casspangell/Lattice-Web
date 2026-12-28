"use client";

import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { extraFieldsForProduct } from "@/lib/assignments";
import { PRODUCT_FIELD_DEFINITIONS } from "@/lib/productFields";
import type { AssignmentDraft, ProductOptionalField } from "@/types";

type AssignmentConfigFormProps = {
  draft: AssignmentDraft;
  onChange: (draft: AssignmentDraft) => void;
};

export function AssignmentConfigForm({ draft, onChange }: AssignmentConfigFormProps) {
  const extraFields = extraFieldsForProduct(draft.productSnapshot);

  function update<K extends keyof AssignmentDraft>(key: K, value: AssignmentDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  function updateField(field: ProductOptionalField, value: string) {
    onChange({
      ...draft,
      fieldValues: { ...draft.fieldValues, [field]: value },
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-foreground">{draft.productSnapshot.name}</p>
        <p className="mt-1 text-xs text-muted">
          Saved catalog details are copied here. Changes stay on this assignment.
        </p>
      </div>
      <Textarea
        label="Instructions for use"
        name={`${draft.productId}-instructions`}
        value={draft.instructions}
        onChange={(event) => update("instructions", event.target.value)}
      />
      {extraFields.map((field) => {
        const definition = PRODUCT_FIELD_DEFINITIONS[field];
        const value = draft.fieldValues[field] ?? "";

        return definition.kind === "textarea" ? (
          <Textarea
            key={field}
            label={definition.label}
            name={`${draft.productId}-${field}`}
            value={value}
            onChange={(event) => updateField(field, event.target.value)}
          />
        ) : (
          <Input
            key={field}
            label={definition.label}
            name={`${draft.productId}-${field}`}
            type={definition.kind === "url" ? "url" : "text"}
            value={value}
            onChange={(event) => updateField(field, event.target.value)}
          />
        );
      })}
    </div>
  );
}
