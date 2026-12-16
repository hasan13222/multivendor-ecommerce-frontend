import { Layout } from "antd";
import MenuSection from "./Menu";
import "../../styles/header.css";
import { FaFacebook, FaInstagramSquare, FaLinkedin } from "react-icons/fa";

const { Header } = Layout;

const HeaderSection = () => {
  return (
    <>
      <a
        href="#main-content"
        className="absolute left-3 top-3 z-[1000] -translate-y-[200%] rounded-md bg-primary px-4 py-2 text-white focus:translate-y-0"
      >
        Skip to main content
      </a>
      <div className="topbar bg-secondary py-2 text-txtColor">
        <div className="container mx-auto px-3">
          <div className="flex justify-between items-center">
            <p>Welcome to EcoHub</p>
            <div className="flex gap-5">
              <p>Follow Us at</p>
              {/* TODO: point these at the real profiles */}
              <div className="flex items-center gap-4">
                <a href="/" aria-label="EcoHub on Facebook">
                  <FaFacebook aria-hidden="true" />
                </a>
                <a href="/" aria-label="EcoHub on LinkedIn">
                  <FaLinkedin aria-hidden="true" />
                </a>
                <a href="/" aria-label="EcoHub on Instagram">
                  <FaInstagramSquare aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div
      className="bg-bgColor"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 1,
        }}
      >
        <div className="container mx-auto">
          <Header
            className="text-primary bg-bgColor"
            style={{
              display: "flex",
              alignItems: "center",
              padding: 0,
            }}
          >
            <MenuSection />
          </Header>
        </div>
      </div>
    </>
  );
};

export default HeaderSection;
