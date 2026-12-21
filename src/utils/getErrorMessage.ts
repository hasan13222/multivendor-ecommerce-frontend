export const DEFAULT_ERROR_MESSAGE = "Something went wrong. Please try again.";

const nonEmpty = (value: unknown) =>
  typeof value === "string" && value.trim() ? value : undefined;

/**
 * A message to show for any error: an RTK Query error (`{ status, data: { message } }`),
 * a serialized or thrown Error (`{ message }`) or a plain string. Never returns an empty
 * string, so a toast is never blank.
 */
export const getErrorMessage = (err: unknown, fallback = DEFAULT_ERROR_MESSAGE): string => {
  if (typeof err !== "object" || err === null) return nonEmpty(err) ?? fallback;
  const { data, message } = err as { data?: unknown; message?: unknown };
  const dataMessage =
    typeof data === "object" && data !== null ? (data as { message?: unknown }).message : undefined;
  return nonEmpty(dataMessage) ?? nonEmpty(message) ?? fallback;
};

/** True for an RTK Query error with HTTP status 401. */
export const isUnauthorizedError = (err: unknown) =>
  typeof err === "object" && err !== null && (err as { status?: unknown }).status === 401;
