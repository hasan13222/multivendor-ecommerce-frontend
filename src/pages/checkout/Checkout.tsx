import CheckoutForm from "../../components/form/CheckoutForm";

const Checkout = () => {
  return (
    <>
      <div className="products container mx-auto px-5 py-10">
        <h1 className="page-title mb-8">Checkout</h1>
        <CheckoutForm />
      </div>
    </>
  );
};

export default Checkout;
