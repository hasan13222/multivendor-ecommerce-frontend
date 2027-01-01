import { Link, useLocation } from "react-router-dom";

/** Shows the current address, and links to the pages the tests visit. */
const Where = () => {
  const { pathname, state } = useLocation();
  return (
    <>
      <p data-testid="path">{pathname}</p>
      <p data-testid="state">{JSON.stringify(state)}</p>
      {["/", "/products", "/cart", "/checkout", "/login", "/dashboard", "/products/11111111-1111-4111-8111-111111111111", "/products/shop/glow"].map(
        (to) => (
          <Link key={to} to={to}>{`go ${to}`}</Link>
        ),
      )}
    </>
  );
};

export default Where;
