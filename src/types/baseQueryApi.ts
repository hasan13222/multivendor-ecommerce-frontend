export type CustomError = {
  status: number;
  data: {
    success: boolean;
    message: string;
    errorSources: {
      path: string;
      message: string;
    }[];
    stack?: string | null;
  };
}

/** Pagination info the backend sends with list endpoints that support it. */
export type TMeta = {
  page: number;
  limit: number;
  total: number;
};

/** The JSON shape of every successful response from the backend's sendResponse(). */
export type TResponse<T> = {
  success: boolean;
  status: number;
  message: string;
  data: T;
  meta: TMeta | null;
};