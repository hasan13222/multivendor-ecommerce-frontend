import { jwtDecode } from "jwt-decode";
import { CustomJwtPayload } from "../../../types";
import { menuItems } from "../../constants/menuItems";
import { NavLink } from "react-router-dom";
import { ReactNode, useState } from "react";
import { Button, Drawer } from "antd";
import { FaBars } from "react-icons/fa";
import '../../styles/dashboard.css'
const DashboardLayout = ({children}: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);

  const showDrawer = () => {
    setOpen(true);
  };

  const onClose = () => {
    setOpen(false);
  };

  let decoded: CustomJwtPayload | undefined;
  const token = localStorage.getItem("token");
  if (token) {
    decoded = jwtDecode(token) as CustomJwtPayload;
  }

  return (
    <div className="dashboard container mx-auto px-3 py-8">
      <div className="flex gap-5">
        <Drawer
          title="Dashboard menu"
          placement={"left"}
          closable={false}
          onClose={onClose}
          open={open}
          key={"left"}
        >
          <ul className=" ">
            <li className="bg-white mb-2 rounded-md hover:bg-bgColor">
              <NavLink className="w-full inline-block p-2" to="/dashboard" onClick={onClose}>
                Dashboard
              </NavLink>
            </li>
            {menuItems.map((item) => {
              if (item.access === decoded?.role) {
                return (
                  <li
                    className="bg-white mb-2 rounded-md hover:bg-bgColor"
                    key={item.title}
                  >
                    <NavLink
                      className="w-full inline-block p-2"
                      to={`${item.path}`}
                      onClick={onClose}
                    >
                      {item.title}
                    </NavLink>
                  </li>
                );
              }
            })}
          </ul>
        </Drawer>
        <Button
          className="inline-block sm:hidden bg-primary text-white"
          onClick={showDrawer}
          aria-label="Open dashboard menu"
        >
          <FaBars aria-hidden="true" />
        </Button>
        <nav
          aria-label="Dashboard"
          className="sidebar w-[240px] shrink-0 hidden sm:block bg-primary/10 rounded-md p-3"
        >
          <ul className="">
            <li className="bg-white mb-2 rounded-md hover:bg-bgColor">
              <NavLink className="w-full inline-block p-2" to={`/dashboard`}>
                Dashboard
              </NavLink>
            </li>
            {menuItems.map((item) => {
              if (item.access === decoded?.role) {
                return (
                  <li
                    className="bg-white mb-2 rounded-md hover:bg-bgColor"
                    key={item.title}
                  >
                    <NavLink
                      className="w-full inline-block p-2"
                      to={`${item.path}`}
                    >
                      {item.title}
                    </NavLink>
                  </li>
                );
              }
            })}
          </ul>
        </nav>
        <div className="flex-grow min-w-0">
          {children}
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
