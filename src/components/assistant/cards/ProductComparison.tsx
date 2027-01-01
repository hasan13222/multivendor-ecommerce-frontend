import { Link } from "react-router-dom";
import type { TComparedProduct } from "../toolOutputs";
import ProductImage from "./ProductImage";

type TProductComparisonProps = { products: TComparedProduct[]; onFollow: () => void };

const rows: { label: string; value: (product: TComparedProduct) => string }[] = [
  { label: "Price", value: ({ price }) => `$${price}` },
  { label: "Stock", value: ({ stock }) => (stock > 0 ? `${stock} in stock` : "Out of stock") },
  {
    label: "Rating",
    value: ({ rating, reviewCount }) => (rating === null ? "No reviews" : `${rating} of 5 (${reviewCount})`),
  },
  { label: "Category", value: ({ category }) => category },
  { label: "Shop", value: ({ shopName }) => shopName },
];

// The table scrolls sideways inside its card, so it also fits on a phone.
const ProductComparison = ({ products, onFollow }: TProductComparisonProps) => (
  <div role="region" aria-label="Product comparison" tabIndex={0} className="assistant-card overflow-x-auto p-3">
    <table className="w-max min-w-full text-left text-sm">
      <thead>
        <tr>
          <td />
          {products.map((product) => (
            <th key={product.id} scope="col" className="w-32 max-w-32 p-2 align-top font-semibold">
              <ProductImage src={product.image} shapeKey={product.id} />
              <Link
                to={`/products/${product.id}`}
                onClick={onFollow}
                className="mt-2 block leading-tight hover:text-primary hover:underline"
              >
                {product.name}
              </Link>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, value }) => (
          <tr key={label} className="border-t border-pebble/50">
            <th scope="row" className="p-2 pl-0 align-top font-normal text-muted">
              {label}
            </th>
            {products.map((product) => (
              <td key={product.id} className="w-32 max-w-32 break-words p-2 align-top">
                {value(product)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default ProductComparison;
