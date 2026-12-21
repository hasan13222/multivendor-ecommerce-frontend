// Keep in step with the backend's passwordSchema (src/app/modules/auth/auth.validation.ts).
export type TPasswordRule = { label: string; message: string; test: (value: string) => boolean };

export const PASSWORD_RULES: TPasswordRule[] = [
  {
    label: "At least 8 characters",
    message: "Password must be at least 8 characters",
    test: (v) => v.length >= 8,
  },
  {
    label: "A letter",
    message: "Password must contain at least one letter",
    test: (v) => /[A-Za-z]/.test(v),
  },
  {
    label: "A number",
    message: "Password must contain at least one number",
    test: (v) => /\d/.test(v),
  },
  {
    label: "A special character (e.g. ! @ # $)",
    message: "Password must contain at least one special character",
    test: (v) => /[^A-Za-z0-9]/.test(v),
  },
];

/** A react-hook-form `validate` function: true, or the first rule the password breaks. */
export const validatePassword = (value: string): true | string =>
  PASSWORD_RULES.find((rule) => !rule.test(value ?? ""))?.message ?? true;
