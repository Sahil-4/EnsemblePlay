class SocketResponse<T> {
  success: boolean;
  data?: T;
  error?: string;

  constructor(success: boolean, data?: T, error?: string) {
    this.success = success;
    this.data = data;
    this.error = error;
  }
}

const successResponse = <T>(data: T): SocketResponse<T> => new SocketResponse(true, data);

const errorResponse = (message: string): SocketResponse<{ message: string }> =>
  new SocketResponse(false, { message }, message);

export { SocketResponse, successResponse, errorResponse };
export default SocketResponse;
