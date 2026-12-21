import MenuSection from "./Menu";
import "../../styles/header.css";
import { FaFacebook, FaInstagramSquare, FaLinkedin } from "react-icons/fa";

const HeaderSection = () => {
  return (
    <>
      <a
        href="#main-content"
        className="btn-moss absolute left-3 top-3 z-[1000] -translate-y-[200%] focus:translate-y-0"
      >
        Skip to main content
      </a>
      <div className="topbar hidden sm:block text-sm text-muted">
        <div className="container mx-auto px-5 pt-3">
          <div className="flex justify-between items-center">
            <p>Welcome to EcoHub</p>
            <div className="flex gap-4 items-center">
              <p>Follow Us at</p>
              {/* TODO: point these at the real profiles */}
              <div className="flex items-center gap-3">
                <a href="/" aria-label="EcoHub on Facebook" className="hover:text-primary">
                  <FaFacebook aria-hidden="true" />
                </a>
                <a href="/" aria-label="EcoHub on LinkedIn" className="hover:text-primary">
                  <FaLinkedin aria-hidden="true" />
                </a>
                <a href="/" aria-label="EcoHub on Instagram" className="hover:text-primary">
                  <FaInstagramSquare aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <header className="sticky top-0 z-[200] pt-3 px-3">
        <div className="container mx-auto">
          <MenuSection />
        </div>
      </header>
    </>
  );
};

export default HeaderSection;
