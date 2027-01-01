import type { TProductCard, TProductFilters } from "../toolOutputs";
import ProductRow from "./ProductRow";

type TProductGridProps = {
  products: TProductCard[];
  total: number;
  filters: TProductFilters;
  onFollow: () => void;
  onSeeAll: (filters: TProductFilters) => void;
};

const ProductGrid = ({ products, total, filters, onFollow, onSeeAll }: TProductGridProps) => {
  if (products.length === 0) return <p className="assistant-card p-4 text-muted">No matching products.</p>;
  return (
    <div className="assistant-card p-2">
      <ul aria-label="Products">
        {products.map((product) => (
          <li key={product.id}>
            <ProductRow product={product} onFollow={onFollow} />
          </li>
        ))}
      </ul>
      {total > products.length && (
        <button
          type="button"
          onClick={() => onSeeAll(filters)}
          className="min-h-[2.75rem] px-2 font-semibold text-primary underline"
        >
          See all {total}
        </button>
      )}
    </div>
  );
};

export default ProductGrid;
