import { Layout, Spin } from "antd";
import HeaderSection from "./Header";
import { Outlet } from "react-router-dom";
import FooterSection from "./Footer";
import { Suspense } from "react";
import { content } from "../ui/Loading";

const { Content, Footer } = Layout;

const MainLayout = () => {
  return (
    <>
      {/* project main layout */}
      <Layout className="font-inter bg-bgColor">
        <HeaderSection />
        <Content style={{ padding: "0" }}>
          <main id="main-content" tabIndex={-1} className="focus:outline-none">
            {/* routes are lazy-loaded; show the standard spinner while a chunk downloads */}
            <Suspense
              fallback={
                <div className="container mx-auto px-3 py-8">
                  <Spin tip="Loading" size="large">
                    {content}
                  </Spin>
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </main>
        </Content>
        <Footer className="bg-bgColor" style={{ padding: 0 }}>
          <FooterSection />
        </Footer>
      </Layout>
    </>
  );
};

export default MainLayout;
