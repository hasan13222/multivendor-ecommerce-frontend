import { Link } from "react-router-dom";
import type { TProductDetails } from "../toolOutputs";
import ProductRow from "./ProductRow";

type TProductDetailsProps = { product: TProductDetails; onFollow: () => void };

const ProductDetails = ({ product, onFollow }: TProductDetailsProps) => (
  <div className="assistant-card p-2">
    <ProductRow product={product} onFollow={onFollow} />
    <div className="flex flex-col gap-2 px-2 pb-2 text-sm">
      {product.description && <p className="line-clamp-4 text-muted">{product.description}</p>}
      <p className="flex flex-wrap items-center gap-2">
        {product.category && <span className="chip">{product.category}</span>}
        <span>
          Sold by{" "}
          <Link
            to={`/products/shop/${product.shopId}`}
            onClick={onFollow}
            className="inline-flex min-h-[2.75rem] items-center font-semibold text-primary underline"
          >
            {product.shopName}
          </Link>
        </span>
      </p>
    </div>
  </div>
);

export default ProductDetails;
