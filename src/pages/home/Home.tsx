import {  Spin } from "antd";
import { useGetProductsQuery } from "../../redux/features/product/productApi";
import Product from "../../components/ui/Product";
import { TProduct } from "../../types/productType";
import { content } from "../../components/ui/Loading";
import LoadError from "../../components/ui/LoadError";
import BackToTop from "../../components/ui/BackToTop";
import ScrollAnimation from "react-animate-on-scroll";
import "animate.css/animate.compat.css";
import { useAppDispatch } from "../../redux/hooks";
import {
  setCategory,
  // setSort,
} from "../../redux/features/product/productQuerySlice";
import { useNavigate } from "react-router-dom";
import { Fragment } from "react";
import { useGetCategoriesQuery } from "../../redux/features/category/categoryApi";
import { TCategory } from "../../types/categoryType";
import { DEFAULT_CATEGORY_IMAGE, showDefaultCategoryImage } from "../../utils/categoryImage";
import Slider from "../../components/ui/Slider";
import "../../styles/discount.css";
import { useCreateNewsletterMutation } from "../../redux/features/newsletter/newsletterApi";
import { toast } from "sonner";
import SliderRightProduct from "../../components/page/Home/SliderRight";
import { BsBox } from "react-icons/bs";
import { GrDeliver } from "react-icons/gr";
import { GoCreditCard } from "react-icons/go";
import { TfiHeadphoneAlt } from "react-icons/tfi";
import { FormEvent } from "react";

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

  // one product grid section; shows nothing when there are no products for it
  const productSection = (title: string, items: TProduct[], className: string) =>
    items.length > 0 && (
      <section className={`featured_section container mx-auto px-3 ${className}`}>
        <h2 className="font-bold text-2xl mb-5">{title}</h2>
        <ScrollAnimation animateIn="fadeIn" animateOnce>
          <div className="featured_products grid lg:grid-cols-4 sm:grid-cols-2 grid-cols-1 gap-7">
            {items.map((product: TProduct) => (
              <Fragment key={product.id}>
                <Product item={product} />
              </Fragment>
            ))}
          </div>
        </ScrollAnimation>
      </section>
    );

  return (
    <>
      <h1 className="sr-only">EcoHub: eco-friendly products from many shops</h1>

      {/* slider: left out when products fail to load, so there is no empty hero */}
      {!isError && (
        <div className="slider_section featured_section container mx-auto px-3 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="col-span-1">
              <Slider />
            </div>
            <div className="col-span-1 flex flex-col justify-center gap-3">
              {products[2] && <SliderRightProduct item={products[2]} />}
              {products[1] && <SliderRightProduct item={products[1]} />}
            </div>
          </div>
        </div>
      )}

      {/* why choose us */}
        <section aria-labelledby="why-ecohub" className="container my-8 mx-auto px-3">
          <h2 id="why-ecohub" className="sr-only">Why shop with EcoHub</h2>
          <div className="chooseUs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 justify-between mt-1 border rounded-md p-5">
            <div className="item flex items-center gap-3">
              <GrDeliver size={25} aria-hidden="true" />
              <div className="text">
                <h3 className="font-semibold text-base">Fastest Delivery</h3>
                <p>Delivery in 24/7</p>
              </div>
            </div>
            <div className="item flex items-center gap-3">
              <BsBox size={25} aria-hidden="true" />
              <div className="text">
                <h3 className="font-semibold text-base">24 Hours Return</h3>
                <p>100% money back guarantee</p>
              </div>
            </div>
            <div className="item flex items-center gap-3">
              <GoCreditCard size={25} aria-hidden="true" />
              <div className="text">
                <h3 className="font-semibold text-base">Secure Payment</h3>
                <p>Your money is safe</p>
              </div>
            </div>
            <div className="item flex items-center gap-3">
              <TfiHeadphoneAlt size={25} aria-hidden="true" />
              <div className="text">
                <h3 className="font-semibold text-base">
                  24/7 Customer Support
                </h3>
                <p>Live Contact</p>
              </div>
            </div>
          </div>
        </section>

      {/* product sections share one request: one loading and one error state */}
      {isLoading && (
        <div className="container mx-auto px-3 py-5">
          <Spin tip="Loading" size="large">
            {content}
          </Spin>
        </div>
      )}
      {isError && (
        <div className="container mx-auto px-3 py-5">
          <LoadError what="products" error={error} onRetry={refetch} />
        </div>
      )}
      {productSection("Recommended For You", products.slice(0, 4), "py-5")}

      {productSection("Top Picks for you", products.slice(4, 8), "py-8")}

      {/* promotion section */}
      <div className="container my-8 mx-auto px-3 text-center text-white">
        <div className="discount rounded-md">
          <div className="bg-black/50 py-16 md:py-24 px-4 rounded-md">
            <h2 className="scroll-m-20 text-bgclr text-3xl md:text-5xl italic font-semibold tracking-tight mb-5">
              Huge Discount !!!
            </h2>
            <p className="text-lg md:text-2xl text-bgclr mb-3">
              Use Coupon code B71 to get upto $71 discount on your product
              purchase.
            </p>
          </div>
        </div>
      </div>

      {/* categories */}
      <div className="categories_section container mx-auto px-3 py-8">
        <h2 className="font-bold text-2xl mb-5">We Proudly Sell</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 justify-around gap-3 border rounded-md">
          {categories?.data?.map((category: TCategory) => (
            <div key={category.id} className="item p-5 flex flex-col gap-3 items-center">
              <img
                className="w-16 h-16 object-cover"
                loading="lazy"
                src={category.image || DEFAULT_CATEGORY_IMAGE}
                alt={category.name}
                onError={showDefaultCategoryImage}
              />
              <button
                className="hover:bg-white hover:text-primary cursor-pointer font-semibold px-1"
                onClick={() => categoryHandler(category.name)}
              >
                {category.name}
              </button>
            </div>
          ))}
        </div>
      </div>

      {productSection("Featured Products", products.slice(8, 12), "py-8")}

      {/* newsletter section */}
      <div className="container my-8 mx-auto px-3 text-center text-white/90">
        <div className="discount newsletter rounded-md">
          <div className="bg-black/80 py-16 md:py-24 px-4 rounded-md">
            <h2 className="scroll-m-20 text-bgclr text-3xl italic font-semibold tracking-tight mb-5">
              Subscribe to our Newsletter
            </h2>
            <form
              onSubmit={newsletterHandler}
              className="flex flex-wrap gap-4 items-center justify-center"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                className="form-input p-4 rounded-md text-black"
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="Put Your Email Here"
              />
              <input
                className="btn border-none bg-secondary text-txtColor hover:bg-white"
                type="submit"
                value="Subscribe"
              />
            </form>
          </div>
        </div>
      </div>

      <BackToTop />
    </>
  );
};

export default Home;
