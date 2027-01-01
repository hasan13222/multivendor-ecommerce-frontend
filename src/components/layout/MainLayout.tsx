import { Spin } from "antd";
import HeaderSection from "./Header";
import { Outlet } from "react-router-dom";
import FooterSection from "./Footer";
import { Suspense, useEffect } from "react";
import { content } from "../ui/Loading";
import EcoAssistant from "../assistant/EcoAssistant";
import StoneClips from "../ui/StoneClips";
import { markIntroSeen } from "../../utils/intro";

const MainLayout = () => {
  // the home intro is for sessions that start on the home page; the first
  // page has already decided by the time this runs
  useEffect(markIntroSeen, []);

  return (
    <div className="flex min-h-screen flex-col">
      <StoneClips />
      <HeaderSection />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* routes are lazy-loaded; show the standard spinner while a chunk downloads */}
        <Suspense
          fallback={
            <div className="container mx-auto px-5 py-10">
              <Spin tip="Loading" size="large">
                {content}
              </Spin>
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <FooterSection />
      <EcoAssistant />
    </div>
  );
};

export default MainLayout;
