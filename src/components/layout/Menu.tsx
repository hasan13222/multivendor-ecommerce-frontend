import { FaShopify } from "react-icons/fa";
import { menuItems } from "../../constants/menuItems";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { Dropdown, MenuProps } from "antd";
import { toast } from "sonner";
import { clearStoredAuth, getStoredAuth } from "../../utils/auth";
import { setCart } from "../../redux/features/cart/cartSlice";
import { baseApi } from "../../redux/api/baseApi";
const MenuSection = () => {
  const { cartItems } = useAppSelector((state) => state.cart);
  const cartCount = cartItems?.length || 0;

  const navigate = useNavigate();
  const decoded = getStoredAuth();

  const dispatch = useAppDispatch();

  // Forget the session, the cart and every cached response, so the next person
  // using this browser sees none of it.
  function logoutHandler() {
    clearStoredAuth();
    localStorage.removeItem("cartItems");
    dispatch(setCart([]));
    dispatch(baseApi.util.resetApiState());
    navigate("/login");
    toast("Logged out successfully");
  }

  const items: MenuProps["items"] = [
    {
      label: <Link to="/dashboard">Dashboard</Link>,
      key: "1",
    },
    {
      label: (
        <button type="button" onClick={logoutHandler}>
          Logout
        </button>
      ),
      key: "2",
    },
    {
      label: <Link to="/change-password">Change Password</Link>,
      key: "3",
    },
  ];

  return (
    <>
      {/* menu */}
      <div className="navbar bg-bgColor p-0 h-full border-b border-white">
        <div className="navbar-start">
          <div className="dropdown mt-4">
            <div
              tabIndex={0}
              role="button"
              aria-label="Open menu"
              className="btn btn-ghost lg:hidden"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                aria-hidden="true"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 6h16M4 12h8m-8 6h16"
                />
              </svg>
            </div>
            <ul
              tabIndex={0}
              className="menu menu-sm dropdown-content bg-base-100 rounded-box z-[300] mt-3 w-52 p-2 shadow"
            >
              {/* mobile menu */}
              {menuItems.map((item) => {
                if (item.access === "public") {
                  return (
                    <li key={item.title}>
                      <NavLink to={`${item.path}`}>{item.title}</NavLink>
                    </li>
                  );
                }
              })}
            </ul>
          </div>
          <Link className="pt-5 hover:text-accentDark" to="/" aria-label="EcoHub home">
            <div className="demo-logo">
              <p className="logo mr-10 relative">
                <span className="text-3xl font-bold">EcoHub</span>
              </p>
            </div>
          </Link>
        </div>
        <div className="navbar-center hidden lg:flex">
          <ul className="menu menu-horizontal px-1">
            {/* desktop menu */}
            {menuItems.map((item) => {
              if (item.access === "public") {
                return (
                  <li key={item.title}>
                    <NavLink to={`${item.path}`}>{item.title}</NavLink>
                  </li>
                );
              }
            })}
          </ul>
        </div>
        <div className="navbar-end items-center">
          <div className="flex gap-2 items-center relative h-8 overflow-hidden">
            {!decoded && (
              <button
                onClick={() => navigate("/register")}
                className="px-2 py-1 rounded-sm bg-txtColor text-white"
              >
                Register
              </button>
            )}
            {!decoded && (
              <button
                onClick={() => navigate("/login")}
                className="px-2 py-1 rounded-sm bg-primary text-white"
              >
                Login
              </button>
            )}
          </div>
          {decoded && (
            <Dropdown menu={{ items }} trigger={["click"]}>
              <button type="button" aria-label="Account menu" className="rounded-full">
                <img
                  style={{ height: "40px", objectFit: "contain" }}
                  src="/user.png"
                  alt=""
                />
              </button>
            </Dropdown>
          )}

          {/* cart menu */}
          <Link
            to="/cart"
            aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
            className="btn bg-transparent border-none shadow-none relative hover:bg-transparent"
          >
            <FaShopify className="font-bold text-4xl text-primary" aria-hidden="true" />
            <small
              aria-hidden="true"
              className="text-xs bg-txtColor text-white w-4 h-4 rounded-full absolute top-1 right-3"
            >
              {cartCount}
            </small>
          </Link>
        </div>
      </div>
    </>
  );
};

export default MenuSection;
