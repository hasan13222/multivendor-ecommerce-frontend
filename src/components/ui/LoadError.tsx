import { CustomError } from "../../types/baseQueryApi";

type TLoadErrorProps = {
  // what failed to load, e.g. "products"
  what: string;
  error?: unknown;
  onRetry?: () => void;
};

// Shown when a request fails, so a failed fetch never looks like an empty store.
const LoadError = ({ what, error, onRetry }: TLoadErrorProps) => {
  const serverMessage = (error as CustomError | undefined)?.data?.message;
  return (
    <div
      role="alert"
      className="stone flex flex-col items-start gap-3 p-6 sm:p-8 border border-danger/30"
    >
      <p className="font-display text-lg font-bold text-danger">We couldn't load the {what}.</p>
      <p className="text-muted">
        {serverMessage ?? "Check your connection and try again."}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-moss">
          Try again
        </button>
      )}
    </div>
  );
};

export default LoadError;
