import type { ServerToClientEvents, SocketClientT } from "../types/socket.types.ts";

type ReplyHandlers = Partial<ServerToClientEvents & { disconnect: () => void }>;
type AnyListener = (...args: unknown[]) => void;

/**
 * Waits for the one answer to a request: the first of these events to arrive runs
 * its handler and removes all of them. Returns a function that stops waiting.
 */
export function listenOnce(socket: SocketClientT, handlers: ReplyHandlers): () => void {
  const listeners = (Object.entries(handlers) as [string, AnyListener][]).map(
    ([event, handler]): [string, AnyListener] => [
      event,
      (...args) => {
        stop();
        handler(...args);
      },
    ]
  );
  const stop = () =>
    listeners.forEach(([event, listener]) => socket.off(event as never, listener as never));

  listeners.forEach(([event, listener]) => socket.on(event as never, listener as never));
  return stop;
}
