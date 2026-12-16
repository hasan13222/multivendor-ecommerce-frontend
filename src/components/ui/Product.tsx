import { FaStar, FaRegStar } from "react-icons/fa";
import { TProduct } from "../../types/productType";
import Rating from "react-rating";
import { Link } from "react-router-dom";

const Product = ({ item }: { item: TProduct }) => {
  const reviews = item.Reviews ?? [];
  const totalRating = reviews.reduce((acc, val) => {
    return acc + val.rating;
  }, 0);
  // no reviews yet: show empty stars instead of NaN
  const averageRating = reviews.length ? totalRating / reviews.length : 0;

  return (
    <>
      {/* product card */}
      <div className="card w-full bg-white shadow-xl motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out hover:-translate-y-2 focus-within:-translate-y-2">
        <figure className="px-5 pt-5">
          <img
            src={item?.images[0]}
            alt={item?.name}
            width={250}
            height={150}
            loading="lazy"
            decoding="async"
            className="rounded-xl w-full h-[150px] object-cover"
          />
        </figure>
        <div className="card-body p-5 pt-4">
          <div className="">
            <h3 className="card-title text-base font-bold leading-5 mb-2">
              {item?.name}
            </h3>
            {item?.category?.name && (
              <span className="inline-block px-2 py-1 rounded-sm bg-txtColor text-white text-sm">
                {item.category.name}
              </span>
            )}
          </div>

          <p>{(item?.description ?? "").slice(0, 63)}...</p>
          <p>
            <span className="font-semibold">Code:</span> {item?.code}
          </p>
          <div className="rating_price flex justify-between items-center">
            <div
              className="rating"
              role="img"
              aria-label={
                reviews.length
                  ? `Rated ${averageRating.toFixed(1)} out of 5`
                  : "No ratings yet"
              }
            >
              <Rating
                placeholderRating={averageRating}
                emptySymbol={<FaRegStar className="text-primary" />}
                placeholderSymbol={<FaStar className="text-primary" />}
                fullSymbol={<FaStar className="text-primary" />}
                readonly={true}
              />
            </div>
            <div className="price">
              <p className="font-bold">${item?.price}</p>
            </div>
          </div>
          <div className="card-actions flex justify-between items-center">
            <span className="text-sm font-semibold text-accentDark">
              In Stock: {item?.stock}
            </span>
            <Link
              to={`/products/${item.id}`}
              aria-label={`View details for ${item?.name}`}
              className="btn btn-sm border-none bg-primary text-white hover:bg-txtColor"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default Product;
