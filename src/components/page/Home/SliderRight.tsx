import { Link } from "react-router-dom";
import { TProduct } from "../../../types/productType";

const SliderRightProduct = ({ item }: { item: TProduct }) => {
  return (
    <div className="card w-full bg-white shadow-xl motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out hover:-translate-y-2 focus-within:-translate-y-2">
      <div className="flex flex-col sm:flex-row gap-3 p-5 sm:items-center">
        <figure className="shrink-0">
          <img
            src={item.images[0]}
            alt={item.name}
            width={200}
            height={120}
            className="rounded-xl w-full sm:w-[200px] h-[120px] object-cover"
          />
        </figure>
        <div className="card-body p-0">
          <div className="">
            <h2 className="card-title text-base font-bold leading-4">
              {item.name} is available now
            </h2>
          </div>

          <p>{(item.description ?? "").slice(0, 57)}...</p>

          <div className="card-actions flex justify-between items-center">
            <Link
              to="/products"
              className="btn btn-sm border-none bg-accentColor text-txtColor hover:bg-txtColor hover:text-white"
            >
              Shop Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SliderRightProduct;
