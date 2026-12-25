import { useSocketStore } from "../../src/store/socketStore.ts";
import { io } from "socket.io-client";

jest.mock("socket.io-client", () => ({
  io: jest.fn(),
}));

const mockIo = io as jest.MockedFunction<typeof io>;

const makeMockSocket = () => {
  const onDisconnect: ((reason: string) => void)[] = [];
  return {
    on: jest.fn((event: string, listener: (reason: string) => void) => {
      if (event === "disconnect") onDisconnect.push(listener);
    }),
    connect: jest.fn(),
    disconnect: jest.fn(),
    drop: (reason: string) => onDisconnect.forEach((listener) => listener(reason)),
  };
};

beforeEach(() => {
  useSocketStore.getState().disconnect();
  useSocketStore.getState().setOffline(false);
  jest.clearAllMocks();
});

describe("socketStore — initial state", () => {
  it("starts with socket as null", () => {
    expect(useSocketStore.getState().socket).toBeNull();
  });
});

describe("socketStore — connect", () => {
  it("creates a socket when none exists", async () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);

    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBe(fakeSocket);
  });

  it("calls io() with the correct url and required options", async () => {
    mockIo.mockReturnValue(makeMockSocket() as never);

    await useSocketStore.getState().connect("http://api.example.com:4000");

    expect(mockIo).toHaveBeenCalledWith(
      "http://api.example.com:4000",
      expect.objectContaining({ transports: ["websocket"], reconnection: true }),
    );
  });

  it("creates a socket at once without a network, so that Socket.IO keeps trying", () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);
    useSocketStore.getState().setOffline(true);

    useSocketStore.getState().connect("http://localhost:3000");

    expect(useSocketStore.getState().socket).toBe(fakeSocket);
    expect(mockIo).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ reconnectionAttempts: expect.anything() }),
    );
  });

  it("creates one socket when called twice in a row", () => {
    mockIo.mockImplementation(() => makeMockSocket() as never);

    useSocketStore.getState().connect("http://localhost:3000");
    useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).toHaveBeenCalledTimes(1);
  });

  it("does not create a second socket when already connected", async () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);

    await useSocketStore.getState().connect("http://localhost:3000");
    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBe(fakeSocket);
  });

  it("keeps the first socket instance when connect is called again with a different url", async () => {
    const firstSocket = makeMockSocket();
    mockIo.mockReturnValue(firstSocket as never);

    await useSocketStore.getState().connect("http://server-a.com");
    await useSocketStore.getState().connect("http://server-b.com");

    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBe(firstSocket);
  });

});

describe("socketStore — a lost connection", () => {
  const connectSocket = () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);
    useSocketStore.getState().connect("http://localhost:3000");
    return fakeSocket;
  };

  it("connects the same socket again each time the server ends the connection", () => {
    const fakeSocket = connectSocket();
    fakeSocket.drop("io server disconnect");
    expect(fakeSocket.connect).toHaveBeenCalledTimes(1);
    fakeSocket.drop("io server disconnect");
    expect(fakeSocket.connect).toHaveBeenCalledTimes(2);
    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBe(fakeSocket);
  });

  it.each(["transport close", "transport error", "ping timeout"])(
    "leaves reconnecting after a %s to Socket.IO",
    (reason) => {
      const fakeSocket = connectSocket();
      fakeSocket.drop(reason);
      expect(fakeSocket.connect).not.toHaveBeenCalled();
    },
  );

  it("stays disconnected after our own disconnect", () => {
    const fakeSocket = connectSocket();
    fakeSocket.disconnect.mockImplementation(() => fakeSocket.drop("io client disconnect"));
    useSocketStore.getState().disconnect();
    expect(fakeSocket.connect).not.toHaveBeenCalled();
    expect(useSocketStore.getState().socket).toBeNull();
  });
});

describe("socketStore — disconnect", () => {
  it("calls socket.disconnect() and clears the socket", async () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);

    await useSocketStore.getState().connect("http://localhost:3000");
    useSocketStore.getState().disconnect();

    expect(fakeSocket.disconnect).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBeNull();
  });

  it("is a no-op when socket is null", () => {
    expect(() => useSocketStore.getState().disconnect()).not.toThrow();
    expect(useSocketStore.getState().socket).toBeNull();
  });

  it("is idempotent — calling disconnect twice does not throw", async () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);

    await useSocketStore.getState().connect("http://localhost:3000");
    useSocketStore.getState().disconnect();

    expect(() => useSocketStore.getState().disconnect()).not.toThrow();
    expect(useSocketStore.getState().socket).toBeNull();
  });

  it("allows reconnection after disconnect", async () => {
    const firstSocket = makeMockSocket();
    const secondSocket = makeMockSocket();
    mockIo.mockReturnValueOnce(firstSocket as never).mockReturnValueOnce(secondSocket as never);

    await useSocketStore.getState().connect("http://localhost:3000");
    useSocketStore.getState().disconnect();
    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).toHaveBeenCalledTimes(2);
    expect(useSocketStore.getState().socket).toBe(secondSocket);
  });
});
