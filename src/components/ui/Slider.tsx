import { Carousel } from "antd";
import { useState } from "react";
import { FaPause, FaPlay } from "react-icons/fa";
import { useGetProductsQuery } from "../../redux/features/product/productApi";
import { TProduct } from "../../types/productType";
import { useNavigate } from "react-router-dom";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

const Slider = () => {
  const { data, isLoading, isError } = useGetProductsQuery({
    limit: 3,
  });

  const navigate = useNavigate();

  // WCAG 2.2.2: moving content needs a pause control; never autoplay under reduced motion
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());

  if (isLoading) {
    return (
      <div
        aria-hidden="true"
        className="w-full h-[360px] rounded-md bg-primary/10 animate-pulse"
      />
    );
  }

  // on error or no products, leave the hero out rather than show empty slides
  const slides = data?.data ?? [];
  if (isError || slides.length === 0) return null;

  return (
    // hero slider
    <section aria-label="Featured products" aria-roledescription="carousel" className="relative">
      <Carousel
        autoplay={playing}
        autoplaySpeed={5000}
        pauseOnHover
        pauseOnFocus
      >
        {slides.map((item: TProduct) => (
          <div key={item.id} className="w-full h-[360px] overflow-hidden relative rounded-md">
            <img
              className="w-full h-full object-cover"
              src={item?.images[0]}
              alt=""
            />
            <div className="absolute w-full h-full left-0 top-0 flex flex-col justify-center items-center text-center text-white bg-black/50">
              <h2 className="text-2xl font-bold capitalize">{item?.name}</h2>
              <p className="text-base mb-2 px-5 max-w-prose">
                {(item?.description ?? "").slice(0, 137)}...
              </p>
              <button
                type="button"
                onClick={() => navigate(`/products/${item.id}`)}
                className="bg-accentColor px-3 rounded-md py-1 text-txtColor font-semibold hover:bg-white"
              >
                Order Now
              </button>
            </div>
          </div>
        ))}
      </Carousel>
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause slideshow" : "Play slideshow"}
        className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black"
      >
        {playing ? <FaPause aria-hidden="true" /> : <FaPlay aria-hidden="true" />}
      </button>
    </section>
  );
};

export default Slider;
