import { useForm } from "react-hook-form";

type TRegisterValues = { name: string; role: "Customer" | "Vendor"; email: string; password: string };
import { useNavigate } from "react-router-dom";
import { useRegisterMutation } from "../../redux/features/auth/authApi";

const RegisterForm = () => {
  // react hook form options
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TRegisterValues>();

  const [signup] = useRegisterMutation(undefined);

  const navigate = useNavigate();
  // getting client contact message
  const onSubmit = async (data: TRegisterValues) => {
    const user = await signup(data);
    if(user.data){
      navigate('/login');
    }
  };
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="register-name">Name</label>
          <input
            id="register-name"
            aria-invalid={errors.name ? true : undefined}
            className="field"
            // defaultValue={!isSPE ? data?.data?.name : ""}
            {...register("name", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.name && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="register-role">Role</label>
          <select
            id="register-role"
            className="field"
            defaultValue="Customer"
            {...register("role", { required: false })}
          >
            <option value="Customer">Customer</option>
            <option value="Vendor">Vendor</option>
          </select>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="register-email">Email</label>
          <input
            id="register-email"
            aria-invalid={errors.email ? true : undefined}
            className="field"
            // defaultValue={!isSPE ? data?.data?.name : ""}
            {...register("email", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.email && <span role="alert">This field is required</span>}
          </p>
        </div>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="register-password">Password</label>
          <input
            id="register-password"
            aria-invalid={errors.password ? true : undefined}
            type="password"
            className="field"
            // defaultValue={!isSPE ? data?.data?.brand : ""}
            {...register("password", { required: true })}
          />
          <p className="text-danger text-sm mt-1">
            {errors.password && <span role="alert">This field is required</span>}
          </p>
        </div>

        <input
          className="btn-moss"
          type="submit"
          value="Submit"
        />
      </form>
    </>
  );
};

export default RegisterForm;
