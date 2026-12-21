import { useForm } from "react-hook-form";
import { useLoginMutation } from "../../redux/features/auth/authApi";
import { useLocation, useNavigate } from "react-router-dom";
import { CustomError } from "../../types/baseQueryApi";
import { getDemoAccounts, TDemoAccount } from "../../constants/demoAccounts";
import { useEffect, useMemo, useState } from "react";

const LoginForm = () => {
  const [dfEmail, setDfEmail] = useState("");
  const [dfPassword, setDfPassword] = useState("");

  
  const defaultValues = useMemo(() => {
    return {email: dfEmail, password: dfPassword}
  }, [dfEmail, dfPassword]);

  const demoAccounts = useMemo(() => getDemoAccounts(), []);
  function fillDemo(account: TDemoAccount) {
    setDfEmail(account.email);
    setDfPassword(account.password);
  }

  // react hook form options
  const {
    reset,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({defaultValues});

  const [login, {isError, error}] = useLoginMutation(undefined);

  const navigate = useNavigate();
  // A guard that sent the user here passes the page they wanted in state.from.
  const wanted = (useLocation().state as { from?: string } | null)?.from;
  // Only same-site paths: never "//host" or "/\host", which browsers treat as other sites.
  const from = wanted && /^\/(?![/\\])/.test(wanted) ? wanted : "/";
  // getting client contact message
  const onSubmit = async (data: typeof defaultValues) => {
    const user = await login(data);
    if (user.data) {
      localStorage.setItem("token", user.data?.data?.token);
      localStorage.setItem("refreshToken", user.data?.data?.refreshToken);
      navigate(from, { replace: true });
    }
  };

  useEffect(() => {
    reset(defaultValues)
  }, [reset, defaultValues])
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label className="field-label" htmlFor="login-email">Email</label>
          <input
            id="login-email"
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
          <label className="field-label" htmlFor="login-password">Password</label>
          <input
            id="login-password"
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
        <p className="text-muted">Forget Password? <button type="button" onClick={() => navigate('/forget-password')} className="font-semibold text-primary underline">Reset Password</button></p>
        {isError && <p className="text-danger text-sm mt-1">{(error as CustomError).data?.message}</p>}
        <input
          className="btn-moss"
          type="submit"
          value="Submit"
        />
        {demoAccounts.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-pebble/50 pt-4">
            {demoAccounts.map((account) => (
              <button
                key={account.label}
                className="btn-stone"
                onClick={() => fillDemo(account)}
                type="button"
              >
                {account.label}
              </button>
            ))}
          </div>
        )}
      </form>
    </>
  );
};

export default LoginForm;
