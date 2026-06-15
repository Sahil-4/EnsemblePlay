class SocketResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;

  constructor(success: boolean, data?: T, error?: string, code?: string) {
    this.success = success;
    this.data = data;
    this.error = error;
    this.code = code;
  }
}

const successResponse = <T>(data: T): SocketResponse<T> => new SocketResponse(true, data);

const errorResponse = (
  message: string,
  code?: string,
): SocketResponse<{ message: string }> =>
  new SocketResponse(false, { message }, message, code);

export { SocketResponse, successResponse, errorResponse };
export default SocketResponse;
