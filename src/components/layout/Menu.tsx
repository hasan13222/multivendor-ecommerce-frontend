import { FaShoppingBasket } from "react-icons/fa";
import { menuItems } from "../../constants/menuItems";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { Dropdown, MenuProps } from "antd";
import { toast } from "sonner";
import { clearStoredAuth, getStoredAuth } from "../../utils/auth";
import { setCart } from "../../redux/features/cart/cartSlice";
import { resetAssistant } from "../../redux/features/assistant/assistantSlice";
import { baseApi } from "../../redux/api/baseApi";
import { useEffect, useState } from "react";
import StoneMark from "../ui/StoneMark";

const publicItems = menuItems.filter((item) => item.access === "public");

const MenuSection = () => {
  const { cartItems } = useAppSelector((state) => state.cart);
  const cartCount = cartItems?.length || 0;

  const navigate = useNavigate();
  const { pathname } = useLocation();
  const decoded = getStoredAuth();

  const dispatch = useAppDispatch();

  // the mobile menu closes whenever the route changes
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Forget the session, the cart, the Eco AI conversation and every cached response, so the next person
  // using this browser sees none of it.
  function logoutHandler() {
    clearStoredAuth();
    localStorage.removeItem("cartItems");
    dispatch(setCart([]));
    dispatch(resetAssistant());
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
    <nav
      aria-label="Main"
      className="stone relative flex items-center gap-2 px-3 py-2 sm:px-5 bg-shell/95 backdrop-blur-sm"
    >
      {/* mobile menu toggle */}
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={mobileOpen}
        aria-controls="mobile-menu"
        onClick={() => setMobileOpen((open) => !open)}
        className="lg:hidden flex h-11 w-11 items-center justify-center pebble-b hover:bg-secondary/60"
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
            d={mobileOpen ? "M6 6l12 12M18 6L6 18" : "M4 7c4-2 12 2 16 0M4 12h10M4 17c4-2 12 2 16 0"}
          />
        </svg>
      </button>

      <Link
        className="flex items-center gap-2 pr-2 text-txtColor hover:text-primary"
        to="/"
        aria-label="EcoHub home"
      >
        <StoneMark className="h-8 w-9 text-slate" />
        <span className="font-display text-2xl font-extrabold tracking-tight">EcoHub</span>
      </Link>

      {/* desktop menu */}
      <ul className="hidden lg:flex items-center gap-1 mx-auto">
        {publicItems.map((item) => (
          <li key={item.title}>
            <NavLink to={item.path} end={item.path === "/"} className="nav-link inline-block">
              {item.title}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="ml-auto lg:ml-0 flex items-center gap-2">
        {!decoded && (
          <button
            type="button"
            onClick={() => navigate("/register")}
            className="btn-ghost-stone hidden sm:inline-flex"
          >
            Register
          </button>
        )}
        {!decoded && (
          <button type="button" onClick={() => navigate("/login")} className="btn-moss">
            Login
          </button>
        )}
        {decoded && (
          <Dropdown menu={{ items }} trigger={["click"]}>
            <button
              type="button"
              aria-label="Account menu"
              className="h-11 w-11 overflow-hidden pebble-c bg-secondary settle hover:pebble-a"
            >
              <img className="h-full w-full object-cover" src="/user.png" alt="" />
            </button>
          </Dropdown>
        )}

        {/* cart */}
        <Link
          to="/cart"
          aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
          className="relative flex h-11 w-12 items-center justify-center pebble-a bg-slate text-shell settle hover:bg-primary"
        >
          <FaShoppingBasket className="text-lg" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="tabular absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center px-1 pebble-d bg-accentColor text-[11px] font-bold text-txtColor"
          >
            {cartCount}
          </span>
        </Link>
      </div>

      {/* mobile menu panel */}
      {mobileOpen && (
        <ul
          id="mobile-menu"
          className="stone lg:hidden absolute left-0 right-0 top-full mt-2 flex flex-col gap-1 p-3"
        >
          {publicItems.map((item) => (
            <li key={item.title}>
              <NavLink to={item.path} end={item.path === "/"} className="nav-link block">
                {item.title}
              </NavLink>
            </li>
          ))}
          {!decoded && (
            <li className="sm:hidden">
              <NavLink to="/register" className="nav-link block">
                Register
              </NavLink>
            </li>
          )}
        </ul>
      )}
    </nav>
  );
};

export default MenuSection;
