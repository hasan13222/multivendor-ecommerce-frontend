import { useId } from "react";
import { useForm } from "react-hook-form";
import { NO_MAX_PRICE, SORT_OPTIONS } from "../page/Products/useProductFilters";

export type TProductFilterValues = {
  category: string;
  minPrice: number;
  maxPrice: number;
  sort: string;
};

type TFormValues = { category: string; minPrice: string; maxPrice: string; sort: string };

type TProductFilterFormProps = {
  categories: string[];
  initial: TProductFilterValues;
  onApply: (values: TProductFilterValues) => void;
  onClear: () => void;
};

// The mobile bottom sheet: category, price and order chosen together, applied once.
const ProductFilterForm = ({ categories, initial, onApply, onClear }: TProductFilterFormProps) => {
  const fieldId = useId();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TFormValues>({
    defaultValues: {
      category: initial.category,
      minPrice: initial.minPrice > 0 ? String(initial.minPrice) : "",
      maxPrice: initial.maxPrice < NO_MAX_PRICE ? String(initial.maxPrice) : "",
      sort: initial.sort,
    },
  });

  const onSubmit = (data: TFormValues) =>
    onApply({
      category: data.category,
      minPrice: data.minPrice.trim() === "" ? 0 : Number(data.minPrice),
      maxPrice: data.maxPrice.trim() === "" ? NO_MAX_PRICE : Number(data.maxPrice),
      sort: data.sort,
    });

  // The sheet mounts inside a portal before the portal joins the document, and
  // register() drops radio refs that are not connected yet, keeping only the
  // last one. So the two radio groups are controlled through watch/setValue.
  const radio = (name: "category" | "sort", value: string) => ({
    type: "radio" as const,
    name,
    value,
    checked: watch(name) === value,
    onChange: () => setValue(name, value),
    className: "sr-only",
  });

  const categoryOptions = [{ value: "", label: "All" }, ...categories.map((name) => ({ value: name, label: name }))];

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-7">
      <fieldset>
        <legend className="field-label mb-3">Category</legend>
        <div className="flex flex-wrap gap-2">
          {categoryOptions.map((option) => (
            <label key={option.value || "all"} className="choice-chip">
              <input {...radio("category", option.value)} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="field-label mb-3">Price range</legend>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col">
            <label className="text-sm text-muted mb-1" htmlFor={`${fieldId}-min`}>
              Min
            </label>
            <input
              id={`${fieldId}-min`}
              type="number"
              inputMode="numeric"
              min={0}
              placeholder="$0"
              className="field tabular"
              {...register("minPrice", { min: 0 })}
            />
          </div>
          <div className="flex flex-col">
            <label className="text-sm text-muted mb-1" htmlFor={`${fieldId}-max`}>
              Max
            </label>
            <input
              id={`${fieldId}-max`}
              type="number"
              inputMode="numeric"
              min={0}
              placeholder="Any"
              className="field tabular"
              aria-invalid={errors.maxPrice ? "true" : "false"}
              aria-describedby={errors.maxPrice ? `${fieldId}-error` : undefined}
              {...register("maxPrice", {
                min: 0,
                validate: (value, values) =>
                  value.trim() === "" ||
                  values.minPrice.trim() === "" ||
                  Number(value) >= Number(values.minPrice) ||
                  "Max must be at least the min price",
              })}
            />
          </div>
        </div>
        {errors.maxPrice?.message && (
          <p id={`${fieldId}-error`} role="alert" className="mt-2 text-sm text-danger">
            {errors.maxPrice.message}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="field-label mb-3">Sort by</legend>
        <div className="flex flex-wrap gap-2">
          {SORT_OPTIONS.map((option) => (
            <label key={option.value || "popular"} className="choice-chip">
              <input {...radio("sort", option.value)} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="sticky bottom-0 -mx-6 flex gap-3 bg-shell px-6 pb-2 pt-3">
        <button type="button" onClick={onClear} className="btn-ghost-stone flex-1">
          Clear all
        </button>
        <button type="submit" className="btn-moss flex-[2]">
          Show products
        </button>
      </div>
    </form>
  );
};

export default ProductFilterForm;
