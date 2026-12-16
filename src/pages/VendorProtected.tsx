import { ReactNode } from "react";
import RoleGuard from "../components/ui/RoleGuard";

const VendorProtected = ({ children }: { children: ReactNode }) => (
  <RoleGuard roles={["Vendor"]}>{children}</RoleGuard>
);

export default VendorProtected;
