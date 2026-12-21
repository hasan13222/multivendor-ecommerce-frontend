import { Link, useSearchParams } from "react-router-dom";
import ResetPasswordForm from "../../components/form/ResetPasswordForm";
import StoneFormPage from "../../components/ui/StoneFormPage";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  return (
    <StoneFormPage title="Reset Password">
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p role="alert">
          This reset link is missing its token.{" "}
          <Link className="font-semibold text-primary underline" to="/forget-password">
            Request a new link
          </Link>
          .
        </p>
      )}
    </StoneFormPage>
  );
};

export default ResetPassword;
