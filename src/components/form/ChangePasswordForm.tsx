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
          <label htmlFor="change-password-oldPassword">Old Password</label>
          <input
            id="change-password-oldPassword"
            aria-invalid={errors.oldPassword ? true : undefined}
            type="password"
            className="py-2 border rounded-md px-2"
            // defaultValue={!isSPE ? data?.data?.name : ""}
            {...register("oldPassword", { required: true })}
          />
          <p className="text-danger">
            {errors.oldPassword && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label htmlFor="change-password-newPassword">New Password</label>
          <input
            id="change-password-newPassword"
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
        {isError && <p className="text-danger">{(error as CustomError).data?.message}</p>}
        <input
          className="btn bg-primary text-white hover:bg-black"
          type="submit"
          value="Submit"
        />
      </form>
    </>
  );
};

export default ChangePasswordForm;
