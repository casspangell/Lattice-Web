import {
  PRODUCT_OPTIONAL_FIELDS,
  type Product,
  type ProductInput,
  type ProductOptionalField,
} from "@/types";

export type ProductFieldKind = "text" | "textarea" | "url";

export type ProductFieldDefinition = {
  key: ProductOptionalField;
  label: string;
  kind: ProductFieldKind;
  placeholder?: string;
};

export type ProductFieldGroup = {
  id: string;
  label: string;
  fields: ProductFieldDefinition[];
};

export const PRODUCT_FIELD_GROUPS: ProductFieldGroup[] = [
  {
    id: "product-information",
    label: "Product Information",
    fields: [
      { key: "brand", label: "Brand / Manufacturer", kind: "text" },
      { key: "ingredients", label: "Ingredients", kind: "textarea" },
      { key: "imageUrl", label: "Product Image", kind: "url", placeholder: "https://" },
      { key: "sku", label: "SKU / Product Code", kind: "text" },
    ],
  },
  {
    id: "usage-information",
    label: "Usage Information",
    fields: [
      { key: "instructions", label: "Instructions for Use", kind: "textarea" },
      { key: "defaultDosage", label: "Default Dosage", kind: "text", placeholder: "e.g. 2" },
      { key: "dosageUnit", label: "Dosage Unit", kind: "text", placeholder: "e.g. capsules" },
      { key: "frequency", label: "Frequency", kind: "text", placeholder: "e.g. twice daily" },
      { key: "recommendedTime", label: "Recommended Time", kind: "text", placeholder: "e.g. morning" },
      { key: "duration", label: "Duration", kind: "text", placeholder: "e.g. 30 days" },
      { key: "additionalInstructions", label: "Additional Instructions", kind: "textarea" },
    ],
  },
  {
    id: "additional-information",
    label: "Additional Information",
    fields: [
      { key: "storageInstructions", label: "Storage Instructions", kind: "textarea" },
      { key: "warnings", label: "Warnings / Precautions", kind: "textarea" },
      { key: "notes", label: "Notes", kind: "textarea" },
      { key: "websiteUrl", label: "Website URL", kind: "url", placeholder: "https://" },
    ],
  },
];

export const PRODUCT_FIELD_DEFINITIONS: Record<ProductOptionalField, ProductFieldDefinition> =
  Object.fromEntries(
    PRODUCT_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => [field.key, field])),
  ) as Record<ProductOptionalField, ProductFieldDefinition>;

export const EMPTY_PRODUCT_VALUES: Omit<ProductInput, "name" | "description" | "category" | "status" | "selectedFields"> =
  {
    brand: "",
    ingredients: "",
    imageUrl: "",
    sku: "",
    instructions: "",
    defaultDosage: "",
    dosageUnit: "",
    frequency: "",
    recommendedTime: "",
    duration: "",
    additionalInstructions: "",
    storageInstructions: "",
    warnings: "",
    notes: "",
    websiteUrl: "",
  };

export function isProductOptionalField(value: unknown): value is ProductOptionalField {
  return typeof value === "string" && PRODUCT_OPTIONAL_FIELDS.includes(value as ProductOptionalField);
}

export function uniqueProductFields(fields: unknown): ProductOptionalField[] {
  if (!Array.isArray(fields)) {
    return [];
  }

  return PRODUCT_OPTIONAL_FIELDS.filter((field) => fields.includes(field));
}

export function inferSelectedFields(values: Partial<Record<ProductOptionalField, string>>): ProductOptionalField[] {
  return PRODUCT_OPTIONAL_FIELDS.filter((field) => Boolean(values[field]?.trim()));
}

export function getProductFieldValue(
  product: Pick<Product, ProductOptionalField>,
  field: ProductOptionalField,
): string {
  return product[field] ?? "";
}

export function fieldHasValue(value: string | undefined): boolean {
  return Boolean(value?.trim());
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
