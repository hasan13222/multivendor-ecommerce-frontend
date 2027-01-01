import { Link } from "react-router-dom";
import type { TProductCard } from "../toolOutputs";
import AddButton from "./AddButton";
import ProductImage from "./ProductImage";

type TProductRowProps = { product: TProductCard; onFollow: () => void };

const ProductRow = ({ product, onFollow }: TProductRowProps) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 p-2">
    <ProductImage src={product.image} shapeKey={product.id} />
    <div className="min-w-0 flex-1">
      <Link
        to={`/products/${product.id}`}
        onClick={onFollow}
        className="line-clamp-2 font-semibold leading-tight hover:text-primary hover:underline"
      >
        {product.name}
      </Link>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="price font-display font-bold text-primary">${product.price}</span>
        {product.stock > 0 && <span className="tabular text-muted">{product.stock} in stock</span>}
        {product.rating !== null && (
          <span className="tabular text-accentDark">
            <span aria-hidden="true">★ </span>
            <span className="sr-only">Rated </span>
            {product.rating}
          </span>
        )}
      </p>
    </div>
    <AddButton product={product} />
  </div>
);

export default ProductRow;
