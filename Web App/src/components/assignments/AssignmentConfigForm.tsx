"use client";

import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import {
  datesAreInvalid,
  extraFieldsForProduct,
  parseDateInput,
  toDateInput,
} from "@/lib/assignments";
import { PRODUCT_FIELD_DEFINITIONS } from "@/lib/productFields";
import type { AssignmentDraft, ProductOptionalField } from "@/types";

type AssignmentConfigFormProps = {
  draft: AssignmentDraft;
  onChange: (draft: AssignmentDraft) => void;
};

export function AssignmentConfigForm({ draft, onChange }: AssignmentConfigFormProps) {
  const extraFields = extraFieldsForProduct(draft.productSnapshot);
  const dateError = datesAreInvalid(draft.startDate, draft.endDate)
    ? "The end date cannot be before the start date."
    : undefined;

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
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Dosage"
          name={`${draft.productId}-dosage`}
          value={draft.dosage}
          placeholder="e.g. 2"
          onChange={(event) => update("dosage", event.target.value)}
        />
        <Input
          label="Dosage unit"
          name={`${draft.productId}-dosageUnit`}
          value={draft.dosageUnit}
          placeholder="e.g. capsules"
          onChange={(event) => update("dosageUnit", event.target.value)}
        />
        <Input
          label="Frequency"
          name={`${draft.productId}-frequency`}
          value={draft.frequency}
          placeholder="e.g. twice daily"
          onChange={(event) => update("frequency", event.target.value)}
        />
        <Input
          label="Recommended time"
          name={`${draft.productId}-recommendedTime`}
          value={draft.recommendedTime}
          placeholder="e.g. morning"
          onChange={(event) => update("recommendedTime", event.target.value)}
        />
        <Input
          label="Duration"
          name={`${draft.productId}-duration`}
          value={draft.duration}
          placeholder="e.g. 30 days"
          onChange={(event) => update("duration", event.target.value)}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Start date"
          name={`${draft.productId}-startDate`}
          type="date"
          value={toDateInput(draft.startDate)}
          onChange={(event) => update("startDate", parseDateInput(event.target.value))}
        />
        <Input
          label="End date"
          name={`${draft.productId}-endDate`}
          type="date"
          value={toDateInput(draft.endDate)}
          error={dateError}
          onChange={(event) => update("endDate", parseDateInput(event.target.value))}
        />
      </div>
      <Textarea
        label="Instructions for use"
        name={`${draft.productId}-instructions`}
        value={draft.instructions}
        onChange={(event) => update("instructions", event.target.value)}
      />
      <Textarea
        label="Additional instructions"
        name={`${draft.productId}-additionalInstructions`}
        value={draft.additionalInstructions}
        onChange={(event) => update("additionalInstructions", event.target.value)}
      />
      <Textarea
        label="Notes"
        name={`${draft.productId}-notes`}
        value={draft.notes}
        onChange={(event) => update("notes", event.target.value)}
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
