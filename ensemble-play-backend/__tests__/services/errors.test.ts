import { ServiceError, SERVICE_ERROR } from "../../src/services/errors.js";

describe("SERVICE_ERROR constants", () => {
  it("defines ROOM_NOT_FOUND", () => {
    expect(SERVICE_ERROR.ROOM_NOT_FOUND).toBe("ROOM_NOT_FOUND");
  });

  it("defines VIEWER_NOT_FOUND", () => {
    expect(SERVICE_ERROR.VIEWER_NOT_FOUND).toBe("VIEWER_NOT_FOUND");
  });

  it("defines FORBIDDEN", () => {
    expect(SERVICE_ERROR.FORBIDDEN).toBe("FORBIDDEN");
  });
});

describe("ServiceError", () => {
  it("is an instance of Error", () => {
    const err = new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    expect(err).toBeInstanceOf(Error);
  });

  it("sets the error code", () => {
    const err = new ServiceError(SERVICE_ERROR.VIEWER_NOT_FOUND, "viewer not found");
    expect(err.code).toBe(SERVICE_ERROR.VIEWER_NOT_FOUND);
  });

  it("sets the error message", () => {
    const err = new ServiceError(SERVICE_ERROR.FORBIDDEN, "forbidden");
    expect(err.message).toBe("forbidden");
  });

  it("can be caught as a generic Error", () => {
    expect(() => {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "test");
    }).toThrow(Error);
  });
});
