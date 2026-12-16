import { useForm } from "react-hook-form";

type TResetPasswordValues = { newPassword: string };
import { useNavigate } from "react-router-dom";
import {  useResetPasswordMutation } from "../../redux/features/auth/authApi";
import { CustomError } from "../../types/baseQueryApi";

const ResetPasswordForm = () => {
  // react hook form options
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TResetPasswordValues>();

  const [resetPassword, { isError, error }] =
    useResetPasswordMutation(undefined);

  const navigate = useNavigate();
  // getting client contact message
  const onSubmit = async (data: TResetPasswordValues) => {
    const user = await resetPassword(data);
    if (user.data) {
      navigate("/");
    }
  };
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label htmlFor="reset-password-newPassword">New Password</label>
          <input
            id="reset-password-newPassword"
            aria-invalid={errors.newPassword ? true : undefined}
            type="password"
            className="py-2 border rounded-md px-2"
            // defaultValue={!isSPE ? data?.data?.brand : ""}
            {...register("newPassword", { required: true })}
          />
          <p className="text-danger">
            {errors.newPassword && <span role="alert">This field is required</span>}
          </p>
        </div>
        {isError && (
          <p className="text-danger">
            {(error as CustomError).data?.message}
          </p>
        )}
        <input
          className="btn bg-primary text-white hover:bg-black"
          type="submit"
          value="Submit"
        />
      </form>
    </>
  );
};

export default ResetPasswordForm;
