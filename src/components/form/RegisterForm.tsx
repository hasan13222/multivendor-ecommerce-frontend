import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useRegisterMutation } from "../../redux/features/auth/authApi";
import { CustomError } from "../../types/baseQueryApi";
import { validatePassword } from "../../utils/passwordRules";
import PasswordInput from "../ui/PasswordInput";
import PasswordChecklist from "../ui/PasswordChecklist";

type TRegisterValues = {
  name: string;
  role: "Customer" | "Vendor";
  email: string;
  password: string;
  confirmPassword: string;
};

// Fields the server can name in errorSources; any other error is shown above Submit.
const FIELDS = ["name", "email", "password"] as const;
type TServerField = (typeof FIELDS)[number];
const isField = (path: unknown): path is TServerField => FIELDS.includes(path as TServerField);

const RegisterForm = () => {
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<TRegisterValues>({ defaultValues: { role: "Customer" } });

  const [signup, { isLoading }] = useRegisterMutation();
  const password = watch("password") ?? "";

  const navigate = useNavigate();
  const onSubmit = async (data: TRegisterValues) => {
    // confirmPassword is only checked here; the API doesn't take it.
    const result = await signup({ name: data.name, role: data.role, email: data.email, password: data.password });
    if (result.data) {
      toast.success("Account created. Please log in.");
      navigate("/login");
      return;
    }
    const err = (result.error as CustomError | undefined)?.data;
    // Show each field's first server message under that field.
    const placedFields = new Set<TServerField>();
    for (const source of err?.errorSources ?? []) {
      if (isField(source.path) && !placedFields.has(source.path)) {
        setError(source.path, { type: "server", message: source.message });
        placedFields.add(source.path);
      }
    }
    let placed = placedFields.size > 0;
    // A taken email (409) comes without a field path.
    if (!placed && /email/i.test(err?.message ?? "") && (result.error as CustomError).status === 409) {
      setError("email", { type: "server", message: err?.message });
      placed = true;
    }
    if (!placed) {
      setError("root.server", { type: "server", message: err?.message || "Registration failed. Please try again." });
    }
  };

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="register-name">Name</label>
        <input
          id="register-name"
          autoComplete="name"
          aria-invalid={errors.name ? true : undefined}
          className="field"
          {...register("name", { required: "This field is required" })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.name && <span role="alert">{errors.name.message}</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="register-role">Role</label>
        <select id="register-role" className="field" {...register("role")}>
          <option value="Customer">Customer</option>
          <option value="Vendor">Vendor</option>
        </select>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="register-email">Email</label>
        <input
          id="register-email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          className="field"
          {...register("email", {
            required: "This field is required",
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email address" },
          })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.email && <span role="alert">{errors.email.message}</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="register-password">Password</label>
        <PasswordInput
          id="register-password"
          autoComplete="new-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby="register-password-rules"
          {...register("password", { required: "This field is required", validate: validatePassword })}
        />
        <PasswordChecklist id="register-password-rules" password={password} />
        <p className="text-danger text-sm mt-1">
          {errors.password && <span role="alert">{errors.password.message}</span>}
        </p>
      </div>
      <div className="flex flex-col">
        <label className="field-label" htmlFor="register-confirmPassword">Confirm Password</label>
        <PasswordInput
          id="register-confirmPassword"
          autoComplete="new-password"
          aria-invalid={errors.confirmPassword ? true : undefined}
          {...register("confirmPassword", {
            required: "Please confirm your password",
            validate: (value) => value === watch("password") || "Passwords do not match",
          })}
        />
        <p className="text-danger text-sm mt-1">
          {errors.confirmPassword && <span role="alert">{errors.confirmPassword.message}</span>}
        </p>
      </div>
      {errors.root?.server && (
        <p className="text-danger text-sm" role="alert">{errors.root.server.message}</p>
      )}
      <input className="btn-moss" type="submit" value="Submit" disabled={isLoading} />
    </form>
  );
};

export default RegisterForm;
