import { jwtDecode } from "jwt-decode";
import { ReactNode, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { CustomJwtPayload } from "../../types";

const VendorProtected = ({ children }: { children: ReactNode }) => {
  const [loading, setLoading] = useState(true);
  let decoded;
  const token = localStorage.getItem("token");
  if (token) {
    decoded = jwtDecode(token) as CustomJwtPayload;
    
  }

  useEffect(() => {
    setLoading(false);
  }, [token]);

  if (loading) {
    return (
      <button type="button" className="bg-primary" disabled>
        <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
        Loading...
      </button>
    );
  }

  if (decoded && decoded.role === "Vendor" && (Number(decoded.exp!*1000) > Date.now())) {
    return <>{children}</>;
  } else {
    return <Navigate to="/login" />;
  }
};

export default VendorProtected;
