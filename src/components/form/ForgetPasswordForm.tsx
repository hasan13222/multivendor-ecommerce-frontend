import { useForm } from "react-hook-form"
import { useForgetPasswordMutation } from "../../redux/features/auth/authApi"
import { CustomError } from "../../types/baseQueryApi"
import { toast } from "sonner"

type TForgetPasswordValues = { email: string }

const ForgetPasswordForm = () => {
  // react hook form options
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TForgetPasswordValues>()

  const [forgetPassword, { isError, error }] =
    useForgetPasswordMutation(undefined)

  // getting client contact message
  const onSubmit = async (data: TForgetPasswordValues) => {
    try {
      const user = await forgetPassword(data)
      if (user.data) {
        toast("We have sent a password reset link to your email.")
      }
    } catch (error) {
      toast.error(
        (error as CustomError).data?.message ||
          "Failed to send password reset email.",
      )
    }
  }
  return (
    <>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col">
          <label htmlFor="forget-password-email">Email</label>
          <input
            id="forget-password-email"
            aria-invalid={errors.email ? true : undefined}
            className="py-2 border rounded-md px-2"
            // defaultValue={!isSPE ? data?.data?.name : ""}
            {...register("email", { required: true })}
          />
          <p className="text-danger">
            {errors.email && <span role="alert">This field is required</span>}
          </p>
        </div>
        {isError && (
          <p className="text-danger">{(error as CustomError).data?.message}</p>
        )}
        <input
          className="btn bg-primary text-white hover:bg-black"
          type="submit"
          value="Submit"
        />
      </form>
    </>
  )
}

export default ForgetPasswordForm
