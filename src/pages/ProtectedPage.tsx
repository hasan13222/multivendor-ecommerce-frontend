import { ReactNode } from "react";
import RoleGuard from "../components/ui/RoleGuard";

const ProtectedPage = ({ children }: { children: ReactNode }) => (
  <RoleGuard roles={[]}>{children}</RoleGuard>
);

export default ProtectedPage;
