import type { ThemeConfig } from "antd";
import { brandColors } from "../constants/brandColors";

// antd widgets (Table, Modal, Card, Pagination, Drawer) in the river-stone world:
// moss actions, shell surfaces, soft generous radii, Figtree text.
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: brandColors.primary,
    colorLink: brandColors.primary,
    colorText: brandColors.txtColor,
    colorTextSecondary: brandColors.muted,
    colorBgLayout: brandColors.bgColor,
    colorBgContainer: brandColors.shell,
    colorBgElevated: brandColors.shell,
    colorBorder: brandColors.pebble,
    colorBorderSecondary: "#dcd8cd",
    colorError: brandColors.danger,
    colorSuccess: brandColors.positive,
    colorWarning: brandColors.accentColor,
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif",
    fontSize: 15,
    borderRadius: 14,
    borderRadiusLG: 26,
    borderRadiusSM: 10,
    controlHeight: 40,
    boxShadowSecondary: "0 22px 40px -28px rgba(23, 32, 26, 0.55), 0 4px 10px -6px rgba(23, 32, 26, 0.18)",
  },
  components: {
    Layout: {
      headerBg: "transparent",
      bodyBg: "transparent",
      footerBg: "transparent",
    },
    Table: {
      headerBg: "#e9e7df",
      headerColor: brandColors.txtColor,
      rowHoverBg: "#eef0ea",
      borderColor: "#dcd8cd",
    },
    Card: {
      headerFontSize: 18,
    },
    Modal: {
      titleFontSize: 20,
    },
    Button: {
      primaryShadow: "0 10px 20px -12px rgba(47, 74, 46, 0.8)",
      fontWeight: 600,
    },
  },
};
