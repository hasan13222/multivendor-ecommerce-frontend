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

// export type TResponse = {

// }