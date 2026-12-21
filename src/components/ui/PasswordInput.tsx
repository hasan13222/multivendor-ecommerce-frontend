import { forwardRef, InputHTMLAttributes, useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

type TPasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/** A `.field` password input with an eye button that shows or hides what was typed. */
const PasswordInput = forwardRef<HTMLInputElement, TPasswordInputProps>(
  ({ className = "field", ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <div className="relative">
        <input ref={ref} type={visible ? "text" : "password"} className={`${className} pr-12`} {...props} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          aria-controls={props.id}
          className="absolute inset-y-0 right-1 my-auto flex h-9 w-10 items-center justify-center rounded-full text-muted hover:text-primary"
        >
          {visible ? <FiEyeOff size={18} aria-hidden /> : <FiEye size={18} aria-hidden />}
        </button>
      </div>
    );
  },
);

PasswordInput.displayName = "PasswordInput";

export default PasswordInput;
