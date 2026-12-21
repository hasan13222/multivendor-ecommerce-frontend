import StripReveal from "../../components/ui/StripReveal";
import CheckoutForm from "../../components/form/CheckoutForm";

const Checkout = () => {
  return (
    <>
      <div className="products container mx-auto px-5 py-10">
        <StripReveal as="h1" className="page-title mb-8">Checkout</StripReveal>
        <CheckoutForm />
      </div>
    </>
  );
};

export default Checkout;
