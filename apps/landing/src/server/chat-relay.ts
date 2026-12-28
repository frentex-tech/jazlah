import { io, type Socket } from "socket.io-client";
import { read } from "./session";
type Sink = { write: (frame: string) => void; end: () => void };
type Relay = {
  socket: Socket;
  sinks: Set<Sink>;
  timer: ReturnType<typeof setInterval>;
};
// Next may bundle the logout and events handlers separately in one worker.
const shared = globalThis as typeof globalThis & {
  jazlaChat?: Map<string, Relay>;
};
const relays = (shared.jazlaChat ??= new Map<string, Relay>());
const uuid = (v: unknown) =>
  typeof v === "string" &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
function record(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object";
}
function hint(event: string, p: unknown) {
  if (!record(p) || !uuid(p.conversationId)) return;
  if (event === "chat.message") {
    const m = p.message;
    if (
      !record(m) ||
      m.conversationId !== p.conversationId ||
      !uuid(m.id) ||
      !uuid(m.senderId) ||
      !uuid(m.clientMessageId) ||
      typeof m.sentByMe !== "boolean" ||
      typeof m.createdAt !== "string" ||
      !(
        (m.type === "text" && typeof m.body === "string") ||
        (m.type === "image" && record(m.image))
      )
    )
      return;
  } else if (event === "chat.read") {
    if (
      !uuid(p.readerId) ||
      !uuid(p.upToMessageId) ||
      typeof p.readAt !== "string"
    )
      return;
  } else if (event !== "chat.conversation") return;
  // Never serialize upstream objects. REST supplies the authorized message and read state.
  return (
    "event: " +
    event +
    "\ndata: " +
    JSON.stringify({ conversationId: p.conversationId }) +
    "\n\n"
  );
}
export function closeChat(id: string) {
  const relay = relays.get(id);
  if (!relay) return;
  relays.delete(id);
  clearInterval(relay.timer);
  relay.socket.removeAllListeners();
  relay.socket.disconnect();
  for (const sink of relay.sinks) sink.end();
}
function connect(id: string, api: string, token: string) {
  const socket = io(api + "/rt", {
    auth: { token },
    transports: ["websocket"],
    reconnection: false,
    forceNew: true,
    timeout: 10000,
  });
  const sinks = new Set<Sink>();
  const stop = () => {
    if (relays.get(id)?.socket === socket) closeChat(id);
  };
  const timer = setInterval(() => {
    void read(id).then((session) => {
      if (session?.tokens?.accessToken !== token) return stop();
      for (const sink of sinks) sink.write(": keepalive\n\n");
    }, stop);
  }, 25000);
  const relay = { socket, sinks, timer };
  relays.set(id, relay);
  socket.on("connect", () => {
    for (const sink of sinks) sink.write(": connected\n\n");
  });
  socket.on("connect_error", stop);
  socket.on("disconnect", stop);
  for (const name of ["chat.message", "chat.read", "chat.conversation"])
    socket.on(name, (value: unknown) => {
      const frame = hint(name, value);
      if (frame) for (const sink of sinks) sink.write(frame);
    });
  return relay;
}
export function streamChat(
  id: string,
  api: string,
  token: string,
  signal: AbortSignal,
) {
  if (signal.aborted) return new Response(null, { status: 204 });
  const relay = relays.get(id) ?? connect(id, api, token);
  if (relay.sinks.size >= 5)
    return new Response(null, {
      status: 429,
      headers: { "Retry-After": "15", "Cache-Control": "no-store" },
    });
  const encoder = new TextEncoder();
  let cancel: () => void;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      function finish(cancelled = false) {
        if (closed) return;
        closed = true;
        signal.removeEventListener("abort", sink.end);
        relay.sinks.delete(sink);
        if (!cancelled) controller.close();
        if (!relay.sinks.size && relays.get(id) === relay) closeChat(id);
      }
      const sink: Sink = {
        end: () => finish(),
        write: (frame) => {
          if (closed) return;
          if ((controller.desiredSize ?? 0) < -32) return finish();
          controller.enqueue(encoder.encode(frame));
        },
      };
      cancel = () => finish(true);
      relay.sinks.add(sink);
      signal.addEventListener("abort", sink.end, { once: true });
      if (relay.socket.connected) sink.write(": connected\n\n");
    },
    cancel() {
      cancel();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
