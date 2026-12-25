declare module "cloudflare:sockets" {
  type SocketOptions = {
    secureTransport?: "off" | "on" | "starttls";
    allowHalfOpen?: boolean;
  };

  type Socket = {
    readable: ReadableStream<Uint8Array>;
    writable: WritableStream<Uint8Array>;
    opened: Promise<unknown>;
    closed: Promise<void>;
    close(): Promise<void>;
  };

  export function connect(
    address: string | { hostname: string; port: number },
    options?: SocketOptions,
  ): Socket;
}
