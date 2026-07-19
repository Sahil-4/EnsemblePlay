import React from "react";
import { renderHook } from "@testing-library/react-native";

import { useSocket } from "../../src/hooks/useSocket.ts";
import { SocketContext } from "../../src/context/SocketContext.tsx";
import type { SocketClientT } from "../../src/types/socket.types.ts";

describe("useSocket — returns context value", () => {
  it("returns null when context value is null (no socket connected)", async () => {
    const { result } = await renderHook(() => useSocket(), {
      wrapper: ({ children }) => (
        <SocketContext.Provider value={null}>{children}</SocketContext.Provider>
      ),
    });

    expect(result.current).toBeNull();
  });

  it("returns the socket instance when the context provides one", async () => {
    const mockSocket = { id: "sock-123" } as unknown as SocketClientT;

    const { result } = await renderHook(() => useSocket(), {
      wrapper: ({ children }) => (
        <SocketContext.Provider value={mockSocket}>{children}</SocketContext.Provider>
      ),
    });

    expect(result.current).toBe(mockSocket);
  });
});

describe("useSocket — outside a SocketProvider", () => {
  it("throws when called outside a SocketProvider", async () => {
    // Default context value is undefined — the hook guards against this and throws.
    // React logs the error to console.error before rethrowing; suppress that noise.
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(renderHook(() => useSocket())).rejects.toThrow(
      "useSocket must be used within a SocketProvider",
    );

    consoleSpy.mockRestore();
  });
});
