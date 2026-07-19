import { useSocketStore } from "../../src/store/socketStore.ts";
import { io } from "socket.io-client";
import NetInfo from "@react-native-community/netinfo";

jest.mock("socket.io-client", () => ({
  io: jest.fn(),
}));

jest.mock("@react-native-community/netinfo", () => ({
  __esModule: true,
  default: { fetch: jest.fn() },
}));

const mockIo = io as jest.MockedFunction<typeof io>;
const mockNetInfoFetch = NetInfo.fetch as jest.Mock;

const makeMockSocket = () => ({ disconnect: jest.fn() });

beforeEach(() => {
  useSocketStore.getState().disconnect();
  jest.clearAllMocks();
});

describe("socketStore — initial state", () => {
  it("starts with socket as null", () => {
    expect(useSocketStore.getState().socket).toBeNull();
  });
});

describe("socketStore — connect", () => {
  it("creates a socket when network is connected and no socket exists", async () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });

    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBe(fakeSocket);
  });

  it("calls io() with the correct url and required options", async () => {
    mockIo.mockReturnValue(makeMockSocket() as never);
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });

    await useSocketStore.getState().connect("http://api.example.com:4000");

    expect(mockIo).toHaveBeenCalledWith(
      "http://api.example.com:4000",
      expect.objectContaining({ transports: ["websocket"], reconnection: true }),
    );
  });

  it("does not create a socket when network is not connected", async () => {
    mockNetInfoFetch.mockResolvedValue({ isConnected: false });

    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).not.toHaveBeenCalled();
    expect(useSocketStore.getState().socket).toBeNull();
  });

  it("does not create a socket when connectivity state is unknown (isConnected: null)", async () => {
    // NetInfo returns null when the network state cannot be determined
    mockNetInfoFetch.mockResolvedValue({ isConnected: null });

    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).not.toHaveBeenCalled();
    expect(useSocketStore.getState().socket).toBeNull();
  });

  it("does not create a second socket when already connected", async () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });

    await useSocketStore.getState().connect("http://localhost:3000");
    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBe(fakeSocket);
  });

  it("keeps the first socket instance when connect is called again with a different url", async () => {
    const firstSocket = makeMockSocket();
    mockIo.mockReturnValue(firstSocket as never);
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });

    await useSocketStore.getState().connect("http://server-a.com");
    await useSocketStore.getState().connect("http://server-b.com");

    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBe(firstSocket);
  });

  it("creates a socket on retry after a prior failed attempt due to no network", async () => {
    // first call: no network — socket stays null
    mockNetInfoFetch.mockResolvedValueOnce({ isConnected: false });
    await useSocketStore.getState().connect("http://localhost:3000");
    expect(useSocketStore.getState().socket).toBeNull();

    // network becomes available — retry should succeed
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });
    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().socket).toBe(fakeSocket);
  });

  it("skips the NetInfo check when a socket already exists", async () => {
    mockIo.mockReturnValue(makeMockSocket() as never);
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });

    await useSocketStore.getState().connect("http://localhost:3000");
    jest.clearAllMocks();

    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockNetInfoFetch).not.toHaveBeenCalled();
  });

  it("propagates rejection and leaves socket as null when NetInfo.fetch() rejects", async () => {
    // connect() has no try/catch — a NetInfo failure surfaces to the caller
    mockNetInfoFetch.mockRejectedValue(new Error("NetInfo native module crashed"));

    await expect(
      useSocketStore.getState().connect("http://localhost:3000"),
    ).rejects.toThrow("NetInfo native module crashed");

    expect(useSocketStore.getState().socket).toBeNull();
  });
});

describe("socketStore — disconnect", () => {
  it("calls socket.disconnect() and clears the socket", async () => {
    const fakeSocket = makeMockSocket();
    mockIo.mockReturnValue(fakeSocket as never);
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });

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
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });

    await useSocketStore.getState().connect("http://localhost:3000");
    useSocketStore.getState().disconnect();

    expect(() => useSocketStore.getState().disconnect()).not.toThrow();
    expect(useSocketStore.getState().socket).toBeNull();
  });

  it("allows reconnection after disconnect", async () => {
    const firstSocket = makeMockSocket();
    const secondSocket = makeMockSocket();
    mockIo.mockReturnValueOnce(firstSocket as never).mockReturnValueOnce(secondSocket as never);
    mockNetInfoFetch.mockResolvedValue({ isConnected: true });

    await useSocketStore.getState().connect("http://localhost:3000");
    useSocketStore.getState().disconnect();
    await useSocketStore.getState().connect("http://localhost:3000");

    expect(mockIo).toHaveBeenCalledTimes(2);
    expect(useSocketStore.getState().socket).toBe(secondSocket);
  });
});
