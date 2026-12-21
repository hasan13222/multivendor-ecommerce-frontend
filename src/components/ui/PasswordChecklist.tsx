import { FiCheck, FiCircle } from "react-icons/fi";
import { PASSWORD_RULES } from "../../utils/passwordRules";

/** The password format, shown under a new-password field and ticked off as the user types. */
const PasswordChecklist = ({ id, password }: { id: string; password: string }) => (
  <ul id={id} className="mt-2 grid gap-1 text-sm sm:grid-cols-2" aria-label="Password must contain">
    {PASSWORD_RULES.map((rule) => {
      const met = rule.test(password ?? "");
      return (
        <li key={rule.label} className={`flex items-center gap-2 ${met ? "text-positive" : "text-muted"}`}>
          {met ? <FiCheck aria-hidden className="shrink-0" /> : <FiCircle aria-hidden size={10} className="mx-0.5 shrink-0" />}
          <span>
            {rule.label}
            <span className="sr-only">{met ? " (done)" : " (missing)"}</span>
          </span>
        </li>
      );
    })}
  </ul>
);

export default PasswordChecklist;
