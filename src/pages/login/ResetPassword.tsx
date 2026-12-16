import { Link, useSearchParams } from "react-router-dom";
import ResetPasswordForm from "../../components/form/ResetPasswordForm";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  return (
    <div className="contact_us container mx-auto px-3 py-8">
      <h1 className="font-bold text-3xl mb-2">Reset Password</h1>
      <div className="grid grid-cols-2">
        <div className="col-span-2 sm:col-span-1">
          {token ? (
            <ResetPasswordForm token={token} />
          ) : (
            <p role="alert">
              This reset link is missing its token.{" "}
              <Link className="underline" to="/forget-password">
                Request a new link
              </Link>
              .
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
