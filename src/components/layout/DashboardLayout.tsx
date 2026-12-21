import { menuItems } from "../../constants/menuItems";
import { getStoredAuth } from "../../utils/auth";
import { NavLink } from "react-router-dom";
import { ReactNode, useState } from "react";
import { Drawer } from "antd";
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

  const decoded = getStoredAuth();
  const roleItems = menuItems.filter((item) => item.access === decoded?.role);

  const links = (onNavigate?: () => void) => (
    <ul className="flex flex-col gap-1">
      <li>
        <NavLink className="dash-link" to="/dashboard" end onClick={onNavigate}>
          Dashboard
        </NavLink>
      </li>
      {roleItems.map((item) => (
        <li key={item.title}>
          <NavLink className="dash-link" to={item.path} onClick={onNavigate}>
            {item.title}
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="dashboard container mx-auto px-5 py-8 lg:py-10">
      <div className="flex flex-col sm:flex-row gap-6 lg:gap-8 items-start">
        <Drawer
          title="Dashboard menu"
          placement={"left"}
          closable={false}
          onClose={onClose}
          open={open}
          key={"left"}
          rootClassName="dash-drawer"
        >
          {links(onClose)}
        </Drawer>
        <button
          type="button"
          className="btn-moss sm:hidden"
          onClick={showDrawer}
          aria-label="Open dashboard menu"
        >
          <FaBars aria-hidden="true" /> Menu
        </button>
        <nav
          aria-label="Dashboard"
          className="sidebar stone-slate w-[250px] shrink-0 hidden sm:block p-4 sm:sticky sm:top-28"
        >
          <p className="px-4 pt-2 pb-3 font-display text-sm font-bold uppercase tracking-wider text-accentColor">
            {decoded?.role}
          </p>
          {links()}
        </nav>
        <div className="dash-content flex-grow min-w-0 w-full">
          {children}
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
