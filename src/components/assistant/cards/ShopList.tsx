import { Link } from "react-router-dom";
import type { TShopCard } from "../toolOutputs";
import ProductImage from "./ProductImage";

type TShopListProps = { shops: TShopCard[]; onFollow: () => void };

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const ShopList = ({ shops, onFollow }: TShopListProps) => {
  if (shops.length === 0) return <p className="assistant-card p-4 text-muted">No matching shops.</p>;
  return (
    <ul aria-label="Shops" className="assistant-card p-2">
      {shops.map((shop) => (
        <li key={shop.id} className="flex items-center gap-3 p-2">
          <ProductImage src={shop.logo || "/store.png"} shapeKey={shop.id} />
          <div className="min-w-0 flex-1">
            <Link
              to={`/products/shop/${shop.id}`}
              onClick={onFollow}
              className="font-display font-bold hover:text-primary hover:underline"
            >
              {shop.name}
            </Link>
            {shop.description && <p className="line-clamp-2 text-sm text-muted">{shop.description}</p>}
            <p className="tabular text-sm">
              {count(shop.productCount, "product")}, {count(shop.followerCount, "follower")}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
};

export default ShopList;
