const AboutUs = () => {
  return (
    <>
      <div className="about_us container mx-auto px-3 py-8">
        <h1 className="font-bold text-3xl mb-2">About Ecohub</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center about_us">
          <div className="texts max-w-prose">
            <h2 className="text-xl font-semibold mt-6 mb-1">Our Shop</h2>
            <p>
              Our Shop Welcome to Ecohub Multivendor Ecommerce, your premier
              destination for sustainable shopping! Founded with a vision of
              promoting eco-friendly lifestyles, Ecohub brings together a
              diverse community of sellers offering high-quality,
              environmentally conscious products across various categories.
            </p>
            <h2 className="text-xl font-semibold mt-6 mb-1">Our Mission</h2>
            <p>
              our mission is to empower consumers to make sustainable choices by
              providing a platform that connects them with ethical and
              eco-friendly brands. We believe in creating a positive impact on
              the planet by making green shopping accessible, affordable, and
              convenient for everyone.
            </p>
          </div>
          <div className="group_img p-0 md:p-8">
            <img
              className="w-full h-[300px] object-contain"
              src="/ecohub-shop.jpg"
              alt="The EcoHub shop"
              loading="lazy"
            />
          </div>
        </div>
        <div className="about_btm max-w-prose">
          <h2 className="text-xl font-semibold mt-6 mb-1">Our Products</h2>
          <p>
            We offer a wide range of eco-friendly products, including: Home
            Essentials: Reusable, biodegradable, and sustainably sourced
            household items. Fashion: Ethically made clothing, accessories, and
            footwear. Personal Care: Organic and cruelty-free beauty and
            skincare products. Tech Gadgets: Energy-efficient and sustainably
            manufactured electronics. Food & Beverages: Organic, non-GMO, and
            fair-trade options.
          </p>

          <h2 className="text-xl font-semibold mt-6 mb-1">Our Promise</h2>
          <p>
            We are committed to providing an exceptional shopping experience
            that prioritizes quality, transparency, and sustainability. Our
            dedicated team works tirelessly to ensure that both buyers and
            sellers enjoy a seamless and trustworthy marketplace.
          </p>
          <h2 className="text-xl font-semibold mt-6 mb-1">Our Vision</h2>
          <p>
            Ecohub envisions a future where sustainable shopping becomes the
            norm. We aim to build a thriving community of eco-conscious
            consumers and businesses working together to reduce environmental
            impact and create a healthier planet for future generations.
          </p>
          <h2 className="text-xl font-semibold mt-6 mb-1">Our Store Location</h2>
          <p>15/2C, Heritage Home, East London, England</p>
          <h2 className="text-xl font-semibold mt-6 mb-1">Our Contact Info</h2>
          <p>
            demo@mail.com
            <br />
            019524855455
          </p>
        </div>
      </div>
    </>
  );
};

export default AboutUs;
