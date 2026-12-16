import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { hasRole, TRoleName } from "../../utils/auth";

/** Renders children only for a logged-in user with one of `roles` (any role if empty). */
const RoleGuard = ({ roles, children }: { roles: TRoleName[]; children: ReactNode }) => {
  const location = useLocation();
  if (!hasRole(...roles)) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
};

export default RoleGuard;
