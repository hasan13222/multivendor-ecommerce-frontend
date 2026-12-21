import StripReveal from "../../components/ui/StripReveal";
const stream = [
  {
    title: "Our Products",
    text: "We offer a wide range of eco-friendly products, including: Home Essentials: Reusable, biodegradable, and sustainably sourced household items. Fashion: Ethically made clothing, accessories, and footwear. Personal Care: Organic and cruelty-free beauty and skincare products. Tech Gadgets: Energy-efficient and sustainably manufactured electronics. Food & Beverages: Organic, non-GMO, and fair-trade options.",
  },
  {
    title: "Our Promise",
    text: "We are committed to providing an exceptional shopping experience that prioritizes quality, transparency, and sustainability. Our dedicated team works tirelessly to ensure that both buyers and sellers enjoy a seamless and trustworthy marketplace.",
  },
  {
    title: "Our Vision",
    text: "Ecohub envisions a future where sustainable shopping becomes the norm. We aim to build a thriving community of eco-conscious consumers and businesses working together to reduce environmental impact and create a healthier planet for future generations.",
  },
];

const AboutUs = () => {
  return (
    <>
      <div className="about_us container mx-auto px-5 py-10 lg:py-14">
        <StripReveal as="h1" className="page-title mb-10">About Ecohub</StripReveal>

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-10 items-center about_us">
          <div className="texts stone surface p-7 sm:p-11">
            <h2 className="section-title mb-3">Our Shop</h2>
            <p className="text-lg leading-relaxed max-w-prose">
              Our Shop Welcome to Ecohub Multivendor Ecommerce, your premier
              destination for sustainable shopping! Founded with a vision of
              promoting eco-friendly lifestyles, Ecohub brings together a
              diverse community of sellers offering high-quality,
              environmentally conscious products across various categories.
            </p>
            <h2 className="section-title mt-10 mb-3">Our Mission</h2>
            <p className="text-lg leading-relaxed max-w-prose">
              our mission is to empower consumers to make sustainable choices by
              providing a platform that connects them with ethical and
              eco-friendly brands. We believe in creating a positive impact on
              the planet by making green shopping accessible, affordable, and
              convenient for everyone.
            </p>
          </div>
          <div className="group_img stone-shadow"><div className="clip-stone-1 overflow-hidden bg-shell">
            <img
              className="w-full aspect-[4/3] object-cover"
              src="/ecohub-shop-2.webp"
              alt="Inside the EcoHub shop: curved green walls, lit wooden shelves of jars, baskets and plants, and a rail of linen clothes"
              width={1200}
              height={900}
              decoding="async"
            />
          </div></div>
        </div>

        {/* the rest flows downstream, each stone offset from the last */}
        <div className="about_btm mt-16 flex flex-col gap-8">
          {stream.map((item, i) => (
            <section
              key={item.title}
              className={`stone p-7 sm:p-10 max-w-3xl ${["", "lg:ml-[18%]", "lg:ml-[6%]"][i]}`}
            >
              <h2 className="section-title mb-3">{item.title}</h2>
              <p className="text-lg leading-relaxed">{item.text}</p>
            </section>
          ))}

          <section className="stone-slate grid gap-8 sm:grid-cols-2 p-7 sm:p-11 lg:ml-[30%] max-w-3xl">
            <div>
              <h2 className="font-display text-2xl font-bold text-shell mb-2">Our Store Location</h2>
              <p className="text-secondary">15/2C, Heritage Home, East London, England</p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-shell mb-2">Our Contact Info</h2>
              <p className="text-secondary">
                demo@mail.com
                <br />
                019524855455
              </p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
};

export default AboutUs;
