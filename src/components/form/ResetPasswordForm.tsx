import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useResetPasswordMutation } from "../../redux/features/auth/authApi";
import { CustomError } from "../../types/baseQueryApi";
import { validatePassword } from "../../utils/passwordRules";
import PasswordChecklist from "../ui/PasswordChecklist";
import PasswordInput from "../ui/PasswordInput";

type TResetPasswordValues = { newPassword: string };

const ResetPasswordForm = ({ token }: { token: string }) => {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<TResetPasswordValues>();

  const [resetPassword, { isError, error, isLoading }] = useResetPasswordMutation();

  const navigate = useNavigate();
  const onSubmit = async (data: TResetPasswordValues) => {
    const result = await resetPassword({ newPassword: data.newPassword, token });
    if (result.data) {
      toast.success("Password changed. Please log in with your new password.");
      navigate("/login");
    }
  };
  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="reset-password-newPassword">New Password</label>
        <PasswordInput
          id="reset-password-newPassword"
          aria-invalid={errors.newPassword ? true : undefined}
          aria-describedby="reset-password-rules"
          autoComplete="new-password"
          {...register("newPassword", { required: "This field is required", validate: validatePassword })}
        />
        <PasswordChecklist id="reset-password-rules" password={watch("newPassword") ?? ""} />
        <p className="text-danger text-sm mt-1">
          {errors.newPassword && <span role="alert">{errors.newPassword.message}</span>}
        </p>
      </div>
      {isError && (
        <p className="text-danger" role="alert">
          {(error as CustomError).data?.message}
        </p>
      )}
      <input
        className="btn-moss"
        type="submit"
        value="Submit"
        disabled={isLoading}
      />
    </form>
  );
};

export default ResetPasswordForm;
