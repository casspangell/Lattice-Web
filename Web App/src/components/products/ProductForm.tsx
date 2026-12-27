"use client";

import { FormEvent, useMemo, useState } from "react";
import { X } from "lucide-react";
import { ProductCategorySelect } from "@/components/products/ProductCategorySelect";
import { ProductFieldSelector } from "@/components/products/ProductFieldSelector";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import {
  EMPTY_PRODUCT_VALUES,
  PRODUCT_FIELD_DEFINITIONS,
  PRODUCT_FIELD_GROUPS,
  fieldHasValue,
  isValidHttpUrl,
} from "@/lib/productFields";
import type { Product, ProductInput, ProductOptionalField } from "@/types";

type ProductFormProps = {
  initialProduct?: Product;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (input: ProductInput) => Promise<void>;
  onCancel: () => void;
};

function getInitialValues(product?: Product): ProductInput {
  return {
    name: product?.name ?? "",
    description: product?.description ?? "",
    category: product?.category ?? "",
    status: product?.status === "inactive" ? "inactive" : "active",
    selectedFields: product?.selectedFields ?? [],
    ...EMPTY_PRODUCT_VALUES,
    ...(product
      ? {
          brand: product.brand,
          ingredients: product.ingredients,
          imageUrl: product.imageUrl,
          sku: product.sku,
          instructions: product.instructions,
          defaultDosage: product.defaultDosage,
          dosageUnit: product.dosageUnit,
          frequency: product.frequency,
          recommendedTime: product.recommendedTime,
          duration: product.duration,
          additionalInstructions: product.additionalInstructions,
          storageInstructions: product.storageInstructions,
          warnings: product.warnings,
          notes: product.notes,
          websiteUrl: product.websiteUrl,
        }
      : {}),
  };
}

export function ProductForm({
  initialProduct,
  submitLabel,
  busy = false,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const [values, setValues] = useState<ProductInput>(() => getInitialValues(initialProduct));
  const [error, setError] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<ProductOptionalField | null>(null);

  const visibleGroups = useMemo(
    () =>
      PRODUCT_FIELD_GROUPS.map((group) => ({
        ...group,
        fields: group.fields.filter((field) => values.selectedFields.includes(field.key)),
      })).filter((group) => group.fields.length > 0),
    [values.selectedFields],
  );

  function updateValue<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function hideField(field: ProductOptionalField, clearValue: boolean) {
    setValues((current) => ({
      ...current,
      selectedFields: current.selectedFields.filter((selected) => selected !== field),
      ...(clearValue ? { [field]: "" } : {}),
    }));
  }

  function handleToggleField(field: ProductOptionalField) {
    if (values.selectedFields.includes(field)) {
      if (fieldHasValue(values[field])) {
        setPendingRemoval(field);
        return;
      }

      hideField(field, false);
      return;
    }

    setValues((current) => ({
      ...current,
      selectedFields: [...current.selectedFields, field],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!values.name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (values.selectedFields.includes("imageUrl") && values.imageUrl.trim() && !isValidHttpUrl(values.imageUrl)) {
      setError("Enter a valid product image URL.");
      return;
    }

    if (
      values.selectedFields.includes("websiteUrl") &&
      values.websiteUrl.trim() &&
      !isValidHttpUrl(values.websiteUrl)
    ) {
      setError("Enter a valid website URL.");
      return;
    }

    await onSubmit(values);
  }

  const pendingLabel = pendingRemoval ? PRODUCT_FIELD_DEFINITIONS[pendingRemoval].label : "";

  return (
    <>
      <form className="space-y-5" onSubmit={handleSubmit}>
        {error ? <p className="text-sm text-[#e8a0b0]">{error}</p> : null}

        <Input
          label="Product Name"
          name="name"
          value={values.name}
          onChange={(event) => updateValue("name", event.target.value)}
          required
        />
        <Textarea
          label="Description"
          name="description"
          value={values.description}
          onChange={(event) => updateValue("description", event.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <ProductCategorySelect
            value={values.category}
            onChange={(category) => updateValue("category", category)}
          />
          <Select
            label="Status"
            name="status"
            value={values.status}
            onChange={(event) => updateValue("status", event.target.value as ProductInput["status"])}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>

        <div className="relative z-[70] flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-foreground">Optional fields</p>
            <p className="mt-1 text-xs text-muted">Choose only the details this product needs.</p>
          </div>
          <ProductFieldSelector selectedFields={values.selectedFields} onToggle={handleToggleField} />
        </div>

        {visibleGroups.map((group) => (
          <section key={group.id} className="space-y-3 rounded-2xl border border-border bg-background/40 p-4">
            <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{group.label}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {group.fields.map((field) => {
                const wide = field.kind === "textarea" || field.kind === "url";

                return (
                  <div key={field.key} className={wide ? "sm:col-span-2" : undefined}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-foreground">{field.label}</span>
                      <button
                        type="button"
                        className="rounded-lg p-1 text-muted transition-colors hover:bg-card hover:text-foreground"
                        aria-label={`Remove ${field.label}`}
                        onClick={() => handleToggleField(field.key)}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {field.kind === "textarea" ? (
                      <Textarea
                        label={field.label}
                        name={field.key}
                        hideLabel
                        value={values[field.key]}
                        onChange={(event) => updateValue(field.key, event.target.value)}
                      />
                    ) : (
                      <Input
                        label={field.label}
                        name={field.key}
                        hideLabel
                        type={field.kind === "url" ? "url" : "text"}
                        placeholder={field.placeholder}
                        value={values[field.key]}
                        onChange={(event) => updateValue(field.key, event.target.value)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        {values.imageUrl && values.selectedFields.includes("imageUrl") && isValidHttpUrl(values.imageUrl) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={values.imageUrl}
            alt="Product preview"
            className="h-32 w-32 rounded-2xl border border-border object-cover"
          />
        ) : null}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving..." : submitLabel}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(pendingRemoval)}
        title="Remove field"
        description={
          pendingRemoval
            ? `${pendingLabel} has a saved value. Remove this field and its saved value?`
            : ""
        }
        confirmLabel="Remove field and value"
        onConfirm={() => {
          if (pendingRemoval) {
            hideField(pendingRemoval, true);
          }
          setPendingRemoval(null);
        }}
        onClose={() => setPendingRemoval(null)}
      />
    </>
  );
}
