import { Spin } from "antd";
import { useGetProductsQuery } from "../../redux/features/product/productApi";
import Product from "../../components/ui/Product";
import { TProduct } from "../../types/productType";
import { content } from "../../components/ui/Loading";
import LoadError from "../../components/ui/LoadError";
import BackToTop from "../../components/ui/BackToTop";
import { useAppDispatch } from "../../redux/hooks";
import {
  setCategory,
  setPage,
  setSearchTerm,
} from "../../redux/features/product/productQuerySlice";
import { Link, useNavigate } from "react-router-dom";
import { useGetCategoriesQuery } from "../../redux/features/category/categoryApi";
import { TCategory } from "../../types/categoryType";
import { DEFAULT_CATEGORY_IMAGE, showDefaultCategoryImage } from "../../utils/categoryImage";
import { useCreateNewsletterMutation } from "../../redux/features/newsletter/newsletterApi";
import { toast } from "sonner";
import { BsBox } from "react-icons/bs";
import { GrDeliver } from "react-icons/gr";
import { GoCreditCard } from "react-icons/go";
import { TfiHeadphoneAlt } from "react-icons/tfi";
import { FormEvent } from "react";
import CurrentEdge from "../../components/ui/CurrentEdge";
import FeaturedStones from "../../components/page/Home/FeaturedStones";
import { pebbleShape } from "../../utils/pebbleShape";

const promises = [
  { Icon: GrDeliver, title: "Fastest Delivery", text: "Delivery in 24/7" },
  { Icon: BsBox, title: "24 Hours Return", text: "100% money back guarantee" },
  { Icon: GoCreditCard, title: "Secure Payment", text: "Your money is safe" },
  { Icon: TfiHeadphoneAlt, title: "24/7 Customer Support", text: "Live Contact" },
];

// category pebbles vary in size so the row reads like stones in a stream
const categorySizes = ["w-36", "w-44", "w-40", "w-48", "w-36", "w-44"];

const Home = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { data: categories } = useGetCategoriesQuery(undefined);

  const { data, isError, error, isLoading, refetch } =
    useGetProductsQuery({
      limit: 12,
    });
  const products = data?.data ?? [];

  const [addNewsletter] = useCreateNewsletterMutation(undefined);

  const categoryHandler = (category: string) => {
    dispatch(setCategory(category));
    navigate("/products");
  };

  function searchHandler(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("searchText") as HTMLInputElement;
    dispatch(setSearchTerm(input.value.trim()));
    dispatch(setPage(1));
    navigate("/products");
  }

  async function newsletterHandler(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const emailInput = form.elements.namedItem("email") as HTMLInputElement;
    const addedNewsletter = await addNewsletter({
      email: emailInput.value,
    });
    if (addedNewsletter.data) {
      toast("You have successfully subscribed to the newsletter");
      form.reset();
    }
  }

  // one product section; shows nothing when there are no products for it.
  // On wide screens every other stone sits lower, like stones in a stream.
  const productSection = (title: string, items: TProduct[], id: string) =>
    items.length > 0 && (
      <section aria-labelledby={id} className="featured_section container mx-auto px-5 py-10">
        <h2 id={id} className="section-title mb-8">{title}</h2>
        <div className="featured_products grid lg:grid-cols-4 sm:grid-cols-2 grid-cols-1 gap-x-7 gap-y-9">
          {items.map((product: TProduct) => (
            <div
              key={product.id}
              className="surface lg:[&:nth-child(even)]:mt-6"
            >
              <Product item={product} />
            </div>
          ))}
        </div>
      </section>
    );

  return (
    <>
      {/* the opening: one large slate stone with the offer and a working search,
          real featured products resting beside it */}
      <section className="hero container mx-auto px-5 pt-8 pb-6 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1.12fr_1fr] gap-8 lg:gap-6 items-center">
          <div className="stone-slate surface relative px-7 py-12 sm:px-12 sm:py-16 lg:px-14 lg:py-20">
            <h1 className="font-display font-extrabold text-shell text-[clamp(2.6rem,6.2vw,5.4rem)] leading-[0.95] tracking-[-0.035em] max-w-[12ch]">
              <span className="sr-only">EcoHub: </span>
              Eco-friendly products from many shops
            </h1>
            <p className="mt-6 max-w-md text-lg text-secondary">
              A multivendor marketplace for eco-friendly products.
            </p>
            <form
              role="search"
              onSubmit={searchHandler}
              className="mt-8 flex max-w-lg flex-col gap-2 sm:flex-row sm:items-center sm:gap-0 sm:bg-shell sm:p-1.5 sm:[border-radius:1.7rem_1.4rem_1.8rem_1.3rem/1.5rem_1.8rem_1.3rem_1.7rem]"
            >
              <label htmlFor="home-search" className="sr-only">
                Search products
              </label>
              <input
                id="home-search"
                name="searchText"
                type="search"
                placeholder="Search products"
                className="field sm:border-transparent sm:bg-transparent sm:shadow-none sm:focus:shadow-none flex-1"
              />
              <button type="submit" className="btn-moss sm:px-7">
                Search
              </button>
            </form>
            <Link
              to="/shops"
              className="mt-6 inline-block font-semibold text-shell underline decoration-accentColor decoration-2 hover:text-accentColor"
            >
              Browse the shops
            </Link>
          </div>

          {!isError && (
            <FeaturedStones products={products.slice(0, 3)} isLoading={isLoading} />
          )}
        </div>
      </section>

      {/* why choose us: four promises along a moss bank */}
      <section aria-labelledby="why-ecohub" className="mt-10 text-primary">
        <h2 id="why-ecohub" className="sr-only">Why shop with EcoHub</h2>
        <CurrentEdge />
        <div className="bg-primary text-shell">
          <ul className="chooseUs container mx-auto px-5 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {promises.map(({ Icon, title, text }, i) => (
              <li key={title} className="flex items-center gap-4">
                <span
                  className={`flex h-14 w-14 shrink-0 items-center justify-center bg-shell/15 text-accentColor ${pebbleShape(i)}`}
                >
                  {/* GrDeliver draws with stroke only; tint it from the parent */}
                  <Icon size={24} aria-hidden="true" className="[&_path]:stroke-current" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-shell">{title}</h3>
                  <p className="text-secondary">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <CurrentEdge flip className="rotate-180" />
      </section>

      {/* product sections share one request: one loading and one error state */}
      {isLoading && (
        <div className="container mx-auto px-5 py-8">
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        </div>
      )}
      {isError && (
        <div className="container mx-auto px-5 py-8">
          <LoadError what="products" error={error} onRetry={refetch} />
        </div>
      )}
      {productSection("Recommended For You", products.slice(0, 4), "recommended")}

      {productSection("Top Picks for you", products.slice(4, 8), "top-picks")}

      {/* promotion: the banner's calm left side carries the offer; on phones the
          offer rests on a stone just below the picture */}
      <section className="container mx-auto px-5 py-12">
        <div className="promo relative overflow-hidden bg-shell shadow-[0_40px_70px_-40px_rgb(23_32_26/0.7)] [border-radius:3rem_5rem_3.5rem_6rem/4rem_3rem_5rem_3.5rem] lg:[border-radius:4rem_8rem_5rem_9rem/6rem_4rem_8rem_5rem]">
          <img
            src="/ecohub-banner.webp"
            alt="A kraft shopping bag, a green steel bottle, a bamboo-lidded jar and a wrapped gift on stone plinths among leaves"
            width={1440}
            height={810}
            loading="lazy"
            decoding="async"
            className="h-[240px] w-full object-cover object-[78%_center] sm:h-[340px] lg:h-[480px]"
          />
          <div className="relative -mt-10 mx-3 mb-3 stone p-7 sm:p-9 lg:absolute lg:inset-y-0 lg:left-0 lg:m-0 lg:flex lg:w-[46%] lg:flex-col lg:justify-center lg:bg-none lg:p-14 lg:pl-16 lg:shadow-none">
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-extrabold leading-[0.95] tracking-tight text-txtColor mb-5">
              Huge Discount !!!
            </h2>
            <p className="text-lg md:text-xl text-muted lg:text-txtColor/80 max-w-sm">
              Use Coupon code{" "}
              <span className="chip bg-primary text-base text-shell align-middle">B71</span>{" "}
              to get upto $71 discount on your product purchase.
            </p>
          </div>
        </div>
      </section>

      {/* categories: a stream of pebbles */}
      {(categories?.data?.length ?? 0) > 0 && (
        <section aria-labelledby="we-sell" className="categories_section container mx-auto px-5 py-10">
          <h2 id="we-sell" className="section-title mb-8">We Proudly Sell</h2>
          <ul className="flex flex-wrap items-end gap-x-5 gap-y-6">
            {categories?.data?.map((category: TCategory, i: number) => (
              <li key={category.id} className={i % 2 ? "sm:mb-6" : ""}>
                <button
                  type="button"
                  onClick={() => categoryHandler(category.name)}
                  className={`group stone settle settle-hover flex flex-col items-center gap-3 px-4 pt-5 pb-4 ${categorySizes[i % categorySizes.length]}`}
                >
                  <span className={`morph flex h-20 w-20 items-center justify-center overflow-hidden bg-bgColor ${pebbleShape(category.id)}`}>
                    <img
                      className="h-14 w-14 object-cover"
                      loading="lazy"
                      src={category.image || DEFAULT_CATEGORY_IMAGE}
                      alt=""
                      onError={showDefaultCategoryImage}
                    />
                  </span>
                  <span className="font-display font-bold group-hover:text-primary">
                    {category.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {productSection("Featured Products", products.slice(8, 12), "featured")}

      {/* newsletter: a still moss pool */}
      <section className="container mx-auto px-5 pt-10">
        <div className="relative overflow-hidden bg-primary text-shell px-7 py-14 sm:px-14 sm:py-16 [border-radius:4rem_6rem_4.5rem_7rem/5rem_4rem_6rem_4.5rem]">
          <div
            aria-hidden="true"
            className="pebble-c absolute -right-16 -top-20 h-64 w-72 bg-shell/10"
          />
          <div
            aria-hidden="true"
            className="pebble-a absolute right-24 -bottom-16 h-40 w-44 bg-accentColor/25"
          />
          <div className="relative max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-6">
              Subscribe to our Newsletter
            </h2>
            <form
              onSubmit={newsletterHandler}
              className="flex flex-col sm:flex-row gap-3"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                className="field flex-1 border-transparent"
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="Put Your Email Here"
              />
              <input
                className="btn-stone bg-accentColor hover:bg-shell"
                type="submit"
                value="Subscribe"
              />
            </form>
          </div>
        </div>
      </section>

      <BackToTop />
    </>
  );
};

export default Home;
