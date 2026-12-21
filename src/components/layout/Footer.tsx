import { Link } from "react-router-dom";
import { FaFacebook, FaInstagramSquare, FaLinkedin, FaYoutube } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import CurrentEdge from "../ui/CurrentEdge";
import StoneMark from "../ui/StoneMark";

// Only links to pages that exist.
const footerLinks = [
  {
    title: "Shop",
    links: [
      { label: "All products", to: "/products" },
      { label: "Shops", to: "/shops" },
      { label: "Cart", to: "/cart" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About EcoHub", to: "/about" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", to: "/login" },
      { label: "Create an account", to: "/register" },
      { label: "Dashboard", to: "/dashboard" },
    ],
  },
];

// TODO: point these at the real profiles
const socialLinks = [
  { label: "Facebook", href: "/", Icon: FaFacebook },
  { label: "LinkedIn", href: "/", Icon: FaLinkedin },
  { label: "X (Twitter)", href: "/", Icon: FaXTwitter },
  { label: "YouTube", href: "/", Icon: FaYoutube },
  { label: "Instagram", href: "/", Icon: FaInstagramSquare },
];

const FooterSection = () => {
  return (
    <footer className="mt-16 text-riverbed">
      <CurrentEdge className="-mb-px" />
      <div className="bg-riverbed text-secondary">
        <div className="container mx-auto px-5 pt-10 pb-12 grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <p className="flex items-center gap-3 font-display text-4xl font-extrabold tracking-tight text-shell">
              <StoneMark className="h-10 w-12 text-pebble" />
              EcoHub
            </p>
            <p className="mt-4 text-lg leading-relaxed max-w-xs">
              A multivendor marketplace for eco-friendly products.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            {footerLinks.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <h2 className="font-display text-base font-bold text-accentColor mb-3">
                  {group.title}
                </h2>
                <ul className="flex flex-col gap-2">
                  {group.links.map((link) => (
                    <li key={link.to}>
                      <Link to={link.to} className="hover:text-shell hover:underline">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
            <nav aria-label="Social">
              <h2 className="font-display text-base font-bold text-accentColor mb-3">Social</h2>
              <div className="flex flex-wrap gap-2">
                {socialLinks.map(({ label, href, Icon }, i) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={`EcoHub on ${label}`}
                    className={`flex h-10 w-10 items-center justify-center bg-shell/10 text-shell settle hover:bg-primary ${["pebble-a", "pebble-b", "pebble-c", "pebble-d"][i % 4]}`}
                  >
                    <Icon aria-hidden="true" />
                  </a>
                ))}
              </div>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default FooterSection;
