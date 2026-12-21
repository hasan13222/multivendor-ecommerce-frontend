import { FaStar, FaRegStar, FaArrowRight } from "react-icons/fa";
import { TProduct } from "../../types/productType";
import Rating from "react-rating";
import { Link } from "react-router-dom";
import { pebbleShape } from "../../utils/pebbleShape";

const Product = ({ item }: { item: TProduct }) => {
  const reviews = item.Reviews ?? [];
  const totalRating = reviews.reduce((acc, val) => {
    return acc + val.rating;
  }, 0);
  // no reviews yet: show empty stars instead of NaN
  const averageRating = reviews.length ? totalRating / reviews.length : 0;

  return (
    <>
      {/* product card: a stone with the product resting in a pebble.
          The whole stone is one link; the arrow pebble only marks it. */}
      <div className="card group stone settle settle-hover relative h-full w-full p-3">
        <figure className={`morph relative overflow-hidden bg-secondary ${pebbleShape(item.id)}`}>
          <img
            data-reveal="image"
            src={item?.images[0]}
            alt={item?.name}
            width={320}
            height={170}
            loading="lazy"
            decoding="async"
            className="w-full h-[170px] object-contain p-3"
          />
        </figure>
        {item?.category?.name && (
          <span className="chip absolute left-6 top-6 bg-shell/90 shadow-sm">
            {item.category.name}
          </span>
        )}
        <div className="flex flex-1 flex-col gap-2 px-2 pt-3 pb-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 flex-1 font-display text-lg font-bold leading-tight line-clamp-2">
              {item?.name}
            </h3>
            <p className="price shrink-0 font-display text-lg font-bold leading-tight text-primary">
              ${item?.price}
            </p>
          </div>

          <p className="text-sm text-muted line-clamp-2">{item?.description}</p>

          <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            <div className="flex flex-col gap-0.5">
              <div
                className="rating text-sm text-accentDark"
                role="img"
                aria-label={
                  reviews.length
                    ? `Rated ${averageRating.toFixed(1)} out of 5`
                    : "No ratings yet"
                }
              >
                <Rating
                  placeholderRating={averageRating}
                  emptySymbol={<FaRegStar />}
                  placeholderSymbol={<FaStar />}
                  fullSymbol={<FaStar />}
                  readonly={true}
                />
              </div>
              <span className="tabular text-xs font-semibold text-accentDark">
                In Stock: {item?.stock}
              </span>
            </div>
            <span
              aria-hidden="true"
              className="flex h-10 w-11 shrink-0 items-center justify-center pebble-a bg-primary text-shell settle group-hover:pebble-c group-hover:bg-riverbed"
            >
              <FaArrowRight className="text-sm transition-transform duration-500 ease-settle group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
        <Link
          to={`/products/${item.id}`}
          aria-label={`View details for ${item?.name}`}
          className="absolute inset-0 z-10 [border-radius:inherit]"
        />
      </div>
    </>
  );
};

export default Product;
