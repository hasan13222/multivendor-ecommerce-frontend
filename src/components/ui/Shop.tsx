import { Link } from "react-router-dom";
import { TShop } from "../../types/models";
import { pebbleShape } from "../../utils/pebbleShape";

const Shop = ({ item }: { item: TShop }) => {
  return (
    <div className="shop group stone settle settle-hover relative flex h-full flex-col gap-4 p-6 sm:flex-row sm:items-center">
      <span className={`morph flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden bg-bgColor ${pebbleShape(item?.id)}`}>
        <img
          className="h-14 w-14 object-contain"
          src={item?.logo || "/store.png"}
          alt=""
          loading="lazy"
        />
      </span>
      <div className="min-w-0">
        <h2 className="font-display text-xl font-bold">
          {/* the whole stone is the link target; the name carries the name */}
          <Link
            to={`/products/shop/${item?.id}`}
            className="after:absolute after:inset-0 after:content-[''] group-hover:text-primary"
          >
            {item?.name}
          </Link>
        </h2>
        <p className="mt-1 text-muted">{item?.description}</p>
        <span className="chip mt-3">
          {item?._count?.followedShop ?? 0} following
        </span>
      </div>
    </div>
  );
};

export default Shop;
