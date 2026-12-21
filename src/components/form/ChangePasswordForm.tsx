import { useForm } from "react-hook-form";

type TChangePasswordValues = { oldPassword: string; newPassword: string };
import { useNavigate } from "react-router-dom";
import { useChangePasswordMutation } from "../../redux/features/auth/authApi";
import { CustomError } from "../../types/baseQueryApi";
import { validatePassword } from "../../utils/passwordRules";
import PasswordChecklist from "../ui/PasswordChecklist";
import PasswordInput from "../ui/PasswordInput";

const ChangePasswordForm = () => {
  // react hook form options
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<TChangePasswordValues>();

  const [changePassword, {isError, error}] = useChangePasswordMutation(undefined);

  const navigate = useNavigate();
  // getting client contact message
  const onSubmit = async (data: TChangePasswordValues) => {
    const user = await changePassword(data);
    if (user.data) {
      navigate("/");
    }
  };
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="change-password-oldPassword">Old Password</label>
          <PasswordInput
            id="change-password-oldPassword"
            autoComplete="current-password"
            aria-invalid={errors.oldPassword ? true : undefined}
            {...register("oldPassword", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.oldPassword && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="change-password-newPassword">New Password</label>
          <PasswordInput
            id="change-password-newPassword"
            autoComplete="new-password"
            aria-invalid={errors.newPassword ? true : undefined}
            aria-describedby="change-password-rules"
            {...register("newPassword", { required: "This field is required", validate: validatePassword })}
          />
          <PasswordChecklist id="change-password-rules" password={watch("newPassword") ?? ""} />
          <p className="text-danger text-sm mt-1">
            {errors.newPassword && <span role="alert">{errors.newPassword.message}</span>}
          </p>
        </div>
        {isError && <p className="text-danger text-sm mt-1">{(error as CustomError).data?.message}</p>}
        <input
          className="btn-moss"
          type="submit"
          value="Submit"
        />
      </form>
    </>
  );
};

export default ChangePasswordForm;
