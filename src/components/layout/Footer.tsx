import { Link } from "react-router-dom";
import { FaFacebook, FaInstagramSquare, FaLinkedin, FaYoutube } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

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
    <footer className="footer bg-bgColor border-t text-txtColor p-10 justify-between">
      {footerLinks.map((group) => (
        <nav key={group.title} aria-label={group.title}>
          <h2 className="footer-title text-txtColor opacity-100">{group.title}</h2>
          {group.links.map((link) => (
            <Link key={link.to} to={link.to} className="link link-hover">
              {link.label}
            </Link>
          ))}
        </nav>
      ))}
      <nav aria-label="Social">
        <h2 className="footer-title text-txtColor opacity-100">Social</h2>
        <div className="grid grid-cols-2 gap-4">
          {socialLinks.map(({ label, href, Icon }) => (
            <a key={label} href={href} aria-label={`EcoHub on ${label}`}>
              <Icon aria-hidden="true" />
            </a>
          ))}
        </div>
      </nav>
      <div>
        <p className="text-2xl font-bold text-primary">EcoHub</p>
        <p className="max-w-xs">
          A multivendor marketplace for eco-friendly products.
        </p>
      </div>
    </footer>
  );
};

export default FooterSection;
