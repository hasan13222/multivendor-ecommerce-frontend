import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useResetPasswordMutation } from "../../redux/features/auth/authApi";
import { CustomError } from "../../types/baseQueryApi";

type TResetPasswordValues = { newPassword: string };

const ResetPasswordForm = ({ token }: { token: string }) => {
  const {
    register,
    handleSubmit,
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
        <label htmlFor="reset-password-newPassword">New Password</label>
        <input
          id="reset-password-newPassword"
          aria-invalid={errors.newPassword ? true : undefined}
          type="password"
          autoComplete="new-password"
          className="py-2 border rounded-md px-2"
          {...register("newPassword", {
            required: "This field is required",
            minLength: { value: 6, message: "Password must be at least 6 characters" },
          })}
        />
        <p className="text-danger">
          {errors.newPassword && <span role="alert">{errors.newPassword.message}</span>}
        </p>
      </div>
      {isError && (
        <p className="text-danger" role="alert">
          {(error as CustomError).data?.message}
        </p>
      )}
      <input
        className="btn bg-primary text-white hover:bg-black"
        type="submit"
        value="Submit"
        disabled={isLoading}
      />
    </form>
  );
};

export default ResetPasswordForm;
