import { useForm } from "react-hook-form";

type TChangePasswordValues = { oldPassword: string; newPassword: string };
import { useNavigate } from "react-router-dom";
import { useChangePasswordMutation } from "../../redux/features/auth/authApi";
import { CustomError } from "../../types/baseQueryApi";

const ChangePasswordForm = () => {
  // react hook form options
  const {
    register,
    handleSubmit,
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
          <input
            id="change-password-oldPassword"
            aria-invalid={errors.oldPassword ? true : undefined}
            type="password"
            className="field"
            // defaultValue={!isSPE ? data?.data?.name : ""}
            {...register("oldPassword", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.oldPassword && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="change-password-newPassword">New Password</label>
          <input
            id="change-password-newPassword"
            aria-invalid={errors.newPassword ? true : undefined}
            type="password"
            className="field"
            // defaultValue={!isSPE ? data?.data?.brand : ""}
            {...register("newPassword", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.newPassword && <span role="alert">This field is required</span>}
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
