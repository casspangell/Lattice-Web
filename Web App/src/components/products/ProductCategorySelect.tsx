"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/hooks/useAuth";
import { useProductCategories } from "@/hooks/useProductCategories";
import { useProducts } from "@/hooks/useProducts";
import { getFirestoreErrorMessage } from "@/lib/errors";
import { createProductCategory, normalizeCategoryName } from "@/lib/productCategories";

const NEW_CATEGORY_VALUE = "__new_category__";

type ProductCategorySelectProps = {
  value: string;
  onChange: (category: string) => void;
};

export function ProductCategorySelect({ value, onChange }: ProductCategorySelectProps) {
  const { user } = useAuth();
  const { categories, loading } = useProductCategories(user?.uid);
  const { products } = useProducts(user?.uid);
  const [popupOpen, setPopupOpen] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoryNames = useMemo(() => {
    const names = new Set<string>();

    for (const category of categories) {
      names.add(category.name);
    }

    for (const product of products) {
      const name = normalizeCategoryName(product.category);
      if (name) {
        names.add(name);
      }
    }

    if (value.trim()) {
      names.add(normalizeCategoryName(value));
    }

    return Array.from(names).sort((left, right) => left.localeCompare(right));
  }, [categories, products, value]);

  const hasCategories = categoryNames.length > 0;

  function closePopup() {
    setPopupOpen(false);
    setNewCategory("");
    setError(null);
  }

  async function handleAdd() {
    if (!user) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const created = await createProductCategory(user.uid, newCategory);
      onChange(created.name);
      closePopup();
    } catch (createError) {
      setError(getFirestoreErrorMessage(createError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Select
        label="Product Category"
        name="category"
        value={popupOpen ? NEW_CATEGORY_VALUE : value}
        onChange={(event) => {
          if (event.target.value === NEW_CATEGORY_VALUE) {
            setPopupOpen(true);
            return;
          }

          onChange(event.target.value);
        }}
      >
        {loading ? <option value="">Loading categories...</option> : null}
        {!loading ? <option value="">Select a category</option> : null}
        {categoryNames.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
        {!loading ? <option value={NEW_CATEGORY_VALUE}>New category</option> : null}
      </Select>

      <Modal
        open={popupOpen}
        title="New category"
        description="Add a category to use for this product and future catalog items."
        overlayClassName="z-[90]"
        onClose={closePopup}
      >
        <div className="space-y-4">
          <Input
            label="Category name"
            name="newCategory"
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handleAdd();
              }
            }}
            placeholder="Enter a category name"
            autoFocus
          />
          {error ? <p className="text-sm text-[#e8a0b0]">{error}</p> : null}
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={closePopup}>
              Cancel
            </Button>
            <Button onClick={() => void handleAdd()} disabled={saving || !newCategory.trim()}>
              {saving ? "Adding..." : "Add"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
