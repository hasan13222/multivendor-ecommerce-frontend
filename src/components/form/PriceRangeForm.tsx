import { useId } from "react";
import { useForm } from "react-hook-form";
import { NO_MAX_PRICE } from "../page/Products/useProductFilters";

type TPriceRangeValues = { minPrice: string; maxPrice: string };

type TPriceRangeFormProps = {
  minPrice: number;
  maxPrice: number;
  onApply: (minPrice: number, maxPrice: number) => void;
  onReset: () => void;
};

// Blank means no bound.
const toBound = (value: string, fallback: number) =>
  value.trim() === "" ? fallback : Number(value);

const PriceRangeForm = ({ minPrice, maxPrice, onApply, onReset }: TPriceRangeFormProps) => {
  const fieldId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TPriceRangeValues>({
    defaultValues: {
      minPrice: minPrice > 0 ? String(minPrice) : "",
      maxPrice: maxPrice < NO_MAX_PRICE ? String(maxPrice) : "",
    },
  });

  const onSubmit = (data: TPriceRangeValues) => {
    onApply(toBound(data.minPrice, 0), toBound(data.maxPrice, NO_MAX_PRICE));
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex w-64 flex-col gap-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col">
          <label className="field-label text-sm" htmlFor={`${fieldId}-min`}>
            Min
          </label>
          <input
            id={`${fieldId}-min`}
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="$0"
            className="field tabular"
            aria-invalid={errors.minPrice ? "true" : "false"}
            {...register("minPrice", { min: 0 })}
          />
        </div>
        <div className="flex flex-col">
          <label className="field-label text-sm" htmlFor={`${fieldId}-max`}>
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
        <p id={`${fieldId}-error`} role="alert" className="-mt-2 text-sm text-danger">
          {errors.maxPrice.message}
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onReset} className="btn-ghost-stone px-4 text-sm">
          Reset
        </button>
        <button type="submit" className="btn-moss px-5 text-sm">
          Apply
        </button>
      </div>
    </form>
  );
};

export default PriceRangeForm;
