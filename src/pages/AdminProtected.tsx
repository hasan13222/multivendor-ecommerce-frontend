import { ReactNode } from "react";
import RoleGuard from "../components/ui/RoleGuard";

const AdminProtected = ({ children }: { children: ReactNode }) => (
  <RoleGuard roles={["Admin"]}>{children}</RoleGuard>
);

export default AdminProtected;
