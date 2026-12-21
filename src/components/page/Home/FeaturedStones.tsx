import { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { TProduct } from "../../../types/productType";
import { useParallax } from "../../../hooks/useParallax";

type TFeaturedStonesProps = {
  products: TProduct[];
  isLoading: boolean;
};

// Three featured products resting as stones of different sizes, off-balance:
// one large, two small. Each stone links to its product.
const layouts = [
  {
    wrap: "col-span-2 sm:col-span-1 sm:row-span-2",
    shape: "clip-stone-1",
    img: "h-[260px] sm:h-[420px]",
    speed: 0.04,
    depth: 6,
  },
  {
    wrap: "sm:mt-10",
    shape: "clip-stone-2",
    img: "h-[150px] sm:h-[190px]",
    speed: -0.07,
    depth: 16,
  },
  {
    wrap: "sm:-ml-6",
    shape: "clip-stone-3",
    img: "h-[150px] sm:h-[170px]",
    speed: 0.1,
    depth: 11,
  },
];

type TFloatingStoneProps = {
  className: string;
  speed: number;
  depth: number;
  delay: number;
  children: ReactNode;
};

// One stone afloat: it drifts with the scroll at its own speed and leans toward
// the mouse by its own depth (the hero section supplies --pointer-x/y).
const FloatingStone = ({ className, speed, depth, delay, children }: TFloatingStoneProps) => {
  const ref = useParallax<HTMLElement>(speed, 40);
  return (
    <article
      ref={ref}
      className={`group surface parallax relative ${className}`}
      style={{ animationDelay: `${delay}ms`, "--depth": depth } as CSSProperties}
    >
      {children}
    </article>
  );
};

const FeaturedStones = ({ products, isLoading }: TFeaturedStonesProps) => {
  if (isLoading) {
    return (
      <div aria-hidden="true" className="grid grid-cols-2 gap-4">
        <div className="pebble-a col-span-2 h-[300px] bg-slate/15 animate-pulse" />
        <div className="pebble-c h-[150px] bg-slate/15 animate-pulse" />
        <div className="pebble-d h-[150px] bg-slate/15 animate-pulse" />
      </div>
    );
  }

  // with no products, leave the space empty rather than show blank stones
  if (products.length === 0) return null;

  return (
    <section aria-label="Featured products" className="grid grid-cols-2 gap-x-4 gap-y-6 sm:items-start">
      {products.map((item, i) => {
        const layout = layouts[i];
        const isLead = i === 0;
        return (
          <FloatingStone
            key={item.id}
            className={layout.wrap}
            speed={layout.speed}
            depth={layout.depth}
            delay={150 + i * 140}
          >
            <Link
              to={`/products/${item.id}`}
              className="block focus-visible:outline-offset-4"
              // the lead stone has its own "Order Now" button; keep one tab stop
              tabIndex={isLead ? -1 : undefined}
              aria-hidden={isLead || undefined}
              aria-label={isLead ? undefined : `View ${item.name}`}
            >
              <div className="stone-shadow">
                <div className={`overflow-hidden bg-secondary ${layout.shape}`}>
                  <img
                    data-reveal="image"
                    src={item.images[0]}
                    alt=""
                    className={`w-full object-cover transition-transform duration-[900ms] ease-settle group-hover:scale-105 ${layout.img}`}
                  />
                </div>
              </div>
            </Link>
            <div
              data-reveal
              className={
                isLead
                  ? "stone relative -mt-16 ml-6 mr-2 sm:ml-10 px-5 py-4"
                  : "relative -mt-6 ml-2 inline-block stone px-4 py-2"
              }
            >
              <h2 className={`font-display font-bold leading-tight ${isLead ? "text-xl" : "text-base"}`}>
                {item.name}
                {isLead && <span className="font-normal text-muted"> is available now</span>}
              </h2>
              {isLead ? (
                <>
                  <p className="mt-1 text-sm text-muted">
                    {(item.description ?? "").slice(0, 90)}...
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="price font-display text-lg font-bold text-primary">${item.price}</span>
                    <Link to={`/products/${item.id}`} className="btn-moss min-h-0 py-2 text-sm">
                      Order Now
                    </Link>
                  </div>
                </>
              ) : (
                <p className="price text-sm font-semibold text-primary">${item.price}</p>
              )}
            </div>
          </FloatingStone>
        );
      })}
    </section>
  );
};

export default FeaturedStones;
