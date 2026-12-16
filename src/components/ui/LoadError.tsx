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
      className="flex flex-col items-start gap-3 rounded-md border border-danger/30 bg-white p-5"
    >
      <p className="font-semibold text-danger">We couldn't load the {what}.</p>
      <p>
        {serverMessage ?? "Check your connection and try again."}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md bg-primary px-4 py-2 text-white hover:bg-txtColor"
        >
          Try again
        </button>
      )}
    </div>
  );
};

export default LoadError;
