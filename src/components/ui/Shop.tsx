import { Link } from "react-router-dom";
import { TShop } from "../../types/models";

const Shop = ({item}: { item: TShop }) => {
  return (
    <div className="shop flex items-center gap-5 border-b pb-5">
      <img
        className="h-16 object-contain"
        src={item?.logo || "/store.png"}
        alt=""
        loading="lazy"
      />
      <div>
        <h2 className="font-semibold text-base">
          <Link to={`/products/shop/${item?.id}`} className="hover:text-primary hover:underline">
            {item?.name}
          </Link>
        </h2>
        <p>{item?.description}</p>
        <span className="px-2 py-1 text-[12px] rounded-sm border-primary border text-primary">
          {item?._count?.followedShop ?? 0} following
        </span>
      </div>
    </div>
  );
};

export default Shop;
