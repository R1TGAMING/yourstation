type SocketRequestInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

const REQUEST_TIMEOUT = 15000;
const CHUNK_TERMINATOR = new TextEncoder().encode("\r\n0\r\n\r\n");

export function isCloudflareWorker(): boolean {
  return (
    typeof navigator !== "undefined" &&
    navigator.userAgent === "Cloudflare-Workers"
  );
}

function findHeaderEnd(bytes: Uint8Array): number {
  for (let index = 0; index <= bytes.length - 4; index++) {
    if (
      bytes[index] === 13 &&
      bytes[index + 1] === 10 &&
      bytes[index + 2] === 13 &&
      bytes[index + 3] === 10
    ) {
      return index;
    }
  }
  return -1;
}

function encodeHeaderText(value: string): Uint8Array<ArrayBuffer> {
  const output = new Uint8Array(value.length);
  for (let index = 0; index < value.length; index++) {
    output[index] = value.charCodeAt(index) & 0xff;
  }
  return output;
}

function concatBytes(chunks: Uint8Array[], total?: number): Uint8Array<ArrayBuffer> {
  const length = total ?? chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const output = new Uint8Array(length);
  let cursor = 0;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return output;
}

function decodeChunked(input: Uint8Array): Uint8Array<ArrayBuffer> {
  const decoder = new TextDecoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;
  let total = 0;

  while (offset < input.length) {
    let lineEnd = offset;
    while (
      lineEnd + 1 < input.length &&
      !(input[lineEnd] === 13 && input[lineEnd + 1] === 10)
    ) {
      lineEnd++;
    }
    if (lineEnd + 1 >= input.length) break;

    const sizeText = decoder
      .decode(input.subarray(offset, lineEnd))
      .split(";")[0]
      .trim();
    const size = Number.parseInt(sizeText, 16);
    if (!Number.isFinite(size) || size <= 0) break;

    const start = lineEnd + 2;
    const chunk = input.subarray(start, start + size);
    chunks.push(chunk);
    total += chunk.byteLength;
    offset = start + size + 2;
  }

  return concatBytes(chunks, total);
}

function endsChunked(input: Uint8Array): boolean {
  if (input.byteLength < CHUNK_TERMINATOR.byteLength) return false;
  const start = input.byteLength - CHUNK_TERMINATOR.byteLength;
  for (let index = 0; index < CHUNK_TERMINATOR.byteLength; index++) {
    if (input[start + index] !== CHUNK_TERMINATOR[index]) return false;
  }
  return true;
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  onTimeout: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        onTimeout();
        reject(new Error("Permintaan provider timeout"));
      }, ms);
    }),
  ]);
}

function buildResponse(
  status: number,
  responseHeaders: Headers,
  body: Uint8Array<ArrayBuffer> | null,
): Response {
  return new Response(body && body.byteLength ? body : null, {
    status,
    headers: responseHeaders,
  });
}

class ChunkedDecoder {
  private buffer = new Uint8Array(0);
  private remaining = 0;
  private needsCrlf = false;
  public finished = false;

  push(input: Uint8Array): Uint8Array[] {
    const data = new Uint8Array(this.buffer.byteLength + input.byteLength);
    data.set(this.buffer);
    data.set(input, this.buffer.byteLength);
    const output: Uint8Array[] = [];
    let offset = 0;

    while (offset < data.byteLength && !this.finished) {
      if (this.needsCrlf) {
        if (data.byteLength - offset < 2) break;
        offset += 2;
        this.needsCrlf = false;
        continue;
      }

      if (this.remaining > 0) {
        const take = Math.min(this.remaining, data.byteLength - offset);
        output.push(data.subarray(offset, offset + take));
        offset += take;
        this.remaining -= take;
        if (this.remaining === 0) this.needsCrlf = true;
        continue;
      }

      let lineEnd = offset;
      while (
        lineEnd + 1 < data.byteLength &&
        !(data[lineEnd] === 13 && data[lineEnd + 1] === 10)
      ) {
        lineEnd++;
      }
      if (lineEnd + 1 >= data.byteLength) break;

      const size = Number.parseInt(
        new TextDecoder()
          .decode(data.subarray(offset, lineEnd))
          .split(";")[0]
          .trim(),
        16,
      );
      offset = lineEnd + 2;
      if (!Number.isFinite(size) || size <= 0) {
        this.finished = true;
        break;
      }
      this.remaining = size;
    }

    this.buffer = data.slice(offset);
    return output;
  }
}

// Cloudflare adds a non-removable CF-Worker header to outbound fetch()
// requests. MovieBox rejects that header with HTTP 429, so Worker runtimes
// speak raw HTTPS over a TCP socket instead.
export async function socketFetch(
  url: string,
  init: SocketRequestInit = {},
): Promise<Response> {
  const target = new URL(url);
  if (target.protocol !== "https:") {
    throw new Error("Hanya HTTPS yang didukung");
  }

  const { connect } = await import("cloudflare:sockets");
  const encoder = new TextEncoder();
  const bodyBytes = init.body ? encoder.encode(init.body) : null;
  const headers = Object.entries(init.headers ?? {})
    .filter(([key]) => !/^(host|connection|content-length)$/i.test(key))
    .map(([key, value]) => `${key}: ${value}`);
  const lines = [
    `${init.method ?? "GET"} ${target.pathname}${target.search} HTTP/1.1`,
    `Host: ${target.host}`,
    "Connection: keep-alive",
    ...(bodyBytes ? [`Content-Length: ${bodyBytes.byteLength}`] : []),
    ...headers,
    "",
    "",
  ];
  const headBytes = encodeHeaderText(lines.join("\r\n"));

  const socket = connect(
    { hostname: target.hostname, port: target.port ? Number(target.port) : 443 },
    { secureTransport: "on", allowHalfOpen: true },
  );
  const deadline = Date.now() + REQUEST_TIMEOUT;
  const remaining = () => Math.max(1, deadline - Date.now());
  const abort = () => {
    socket.close().catch(() => {});
  };

  try {
    await withTimeout(socket.opened, remaining(), abort);
    const writer = socket.writable.getWriter();
    await withTimeout(writer.write(headBytes), remaining(), abort);
    if (bodyBytes) {
      await withTimeout(writer.write(bodyBytes), remaining(), abort);
    }

    const reader = socket.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    let headerEnd = -1;
    let status = 0;
    let responseHeaders: Headers | null = null;
    let contentLength: number | null = null;
    let chunked = false;
    let chunkedTail = new Uint8Array(0);

    for (;;) {
      const { done, value } = await withTimeout(reader.read(), remaining(), () => {
        reader.cancel().catch(() => {});
        abort();
      });
      if (value?.byteLength) {
        chunks.push(value);
        total += value.byteLength;
      }

      if (headerEnd < 0 && total >= 4) {
        const raw = concatBytes(chunks, total);
        headerEnd = findHeaderEnd(raw);
        if (headerEnd >= 0) {
          const head = new TextDecoder("latin1").decode(raw.subarray(0, headerEnd));
          const [statusLine, ...headerLines] = head.split("\r\n");
          status = Number.parseInt(statusLine.split(" ")[1] ?? "", 10);
          if (!Number.isFinite(status)) {
            throw new Error("Status provider tidak valid");
          }
          responseHeaders = new Headers();
          for (const line of headerLines) {
            const separator = line.indexOf(":");
            if (separator <= 0) continue;
            responseHeaders.append(
              line.slice(0, separator).trim(),
              line.slice(separator + 1).trim(),
            );
          }
          chunked = /\bchunked\b/i.test(
            responseHeaders.get("transfer-encoding") ?? "",
          );
          const lengthHeader = responseHeaders.get("content-length");
          if (lengthHeader && /^\d+$/.test(lengthHeader)) {
            contentLength = Number.parseInt(lengthHeader, 10);
          }
          if (status === 204 || status === 304) {
            return buildResponse(status, responseHeaders, null);
          }
          if (chunked) {
            const body = raw.subarray(headerEnd + 4);
            chunkedTail = body.subarray(Math.max(0, body.byteLength - 8));
          }
        }
      } else if (chunked && headerEnd >= 0 && value?.byteLength) {
        const combined = new Uint8Array(chunkedTail.byteLength + value.byteLength);
        combined.set(chunkedTail);
        combined.set(value, chunkedTail.byteLength);
        chunkedTail = combined.subarray(Math.max(0, combined.byteLength - 8));
      }

      if (headerEnd >= 0 && responseHeaders) {
        const bodyLength = total - (headerEnd + 4);
        if (contentLength !== null && bodyLength >= contentLength) {
          const raw = concatBytes(chunks, total);
          return buildResponse(
            status,
            responseHeaders,
            raw.subarray(headerEnd + 4, headerEnd + 4 + contentLength),
          );
        }
        if (chunked && endsChunked(chunkedTail)) {
          const raw = concatBytes(chunks, total);
          const body = raw.subarray(headerEnd + 4);
          return buildResponse(status, responseHeaders, decodeChunked(body));
        }
      }

      if (done) break;
    }

    if (headerEnd < 0 || !responseHeaders) {
      throw new Error("Respons provider tidak valid");
    }
    const raw = concatBytes(chunks, total);
    const body = raw.subarray(headerEnd + 4);
    return buildResponse(
      status,
      responseHeaders,
      chunked ? decodeChunked(body) : body,
    );
  } finally {
    await socket.close().catch(() => {});
  }
}

export async function socketStream(
  url: string,
  init: SocketRequestInit = {},
): Promise<Response> {
  const target = new URL(url);
  if (target.protocol !== "https:") {
    throw new Error("Hanya HTTPS yang didukung");
  }

  const { connect } = await import("cloudflare:sockets");
  const headers = Object.entries(init.headers ?? {})
    .filter(([key]) => !/^(host|connection|content-length)$/i.test(key))
    .map(([key, value]) => `${key}: ${value}`);
  const headBytes = encodeHeaderText(
    [
      `${init.method ?? "GET"} ${target.pathname}${target.search} HTTP/1.1`,
      `Host: ${target.host}`,
      "Connection: keep-alive",
      ...headers,
      "",
      "",
    ].join("\r\n"),
  );

  const socket = connect(
    { hostname: target.hostname, port: target.port ? Number(target.port) : 443 },
    { secureTransport: "on", allowHalfOpen: true },
  );
  const deadline = Date.now() + REQUEST_TIMEOUT;
  const remaining = () => Math.max(1, deadline - Date.now());
  let closed = false;
  const closeSocket = () => {
    if (closed) return;
    closed = true;
    socket.close().catch(() => {});
  };

  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    await withTimeout(socket.opened, remaining(), closeSocket);
    const writer = socket.writable.getWriter();
    await withTimeout(writer.write(headBytes), remaining(), closeSocket);
    reader = socket.readable.getReader();

    const chunks: Uint8Array[] = [];
    let total = 0;
    let headerEnd = -1;
    let status = 0;
    let responseHeaders: Headers | null = null;
    let contentLength: number | null = null;
    let chunked = false;

    while (headerEnd < 0) {
      const { done, value } = await withTimeout(
        reader.read(),
        remaining(),
        () => {
          reader?.cancel().catch(() => {});
          closeSocket();
        },
      );
      if (value?.byteLength) {
        chunks.push(value);
        total += value.byteLength;
      }
      if (done) break;
      if (total < 4) continue;

      const raw = concatBytes(chunks, total);
      headerEnd = findHeaderEnd(raw);
      if (headerEnd < 0) continue;

      const head = new TextDecoder("latin1").decode(raw.subarray(0, headerEnd));
      const [statusLine, ...headerLines] = head.split("\r\n");
      status = Number.parseInt(statusLine.split(" ")[1] ?? "", 10);
      if (!Number.isFinite(status)) {
        throw new Error("Status provider tidak valid");
      }
      responseHeaders = new Headers();
      for (const line of headerLines) {
        const separator = line.indexOf(":");
        if (separator <= 0) continue;
        responseHeaders.append(
          line.slice(0, separator).trim(),
          line.slice(separator + 1).trim(),
        );
      }
      chunked = /\bchunked\b/i.test(
        responseHeaders.get("transfer-encoding") ?? "",
      );
      const lengthHeader = responseHeaders.get("content-length");
      if (lengthHeader && /^\d+$/.test(lengthHeader)) {
        contentLength = Number.parseInt(lengthHeader, 10);
      }
    }

    if (headerEnd < 0 || !responseHeaders) {
      throw new Error("Respons provider tidak valid");
    }

    const raw = concatBytes(chunks, total);
    const initialBody = raw.subarray(headerEnd + 4);
    const activeReader = reader;
    const writerHolder = { writer };

    if (status === 204 || status === 304 || contentLength === 0) {
      activeReader.cancel().catch(() => {});
      closeSocket();
      return new Response(null, { status, headers: responseHeaders });
    }

    let initial: Uint8Array = initialBody;
    let bodyRemaining = contentLength;
    const chunkDecoder = chunked ? new ChunkedDecoder() : null;
    let finished = false;

    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const emit = (bytes: Uint8Array) => {
          if (!bytes.byteLength) return;
          if (bodyRemaining !== null) {
            if (bodyRemaining <= 0) return;
            const take = Math.min(bodyRemaining, bytes.byteLength);
            controller.enqueue(bytes.subarray(0, take));
            bodyRemaining -= take;
            if (bodyRemaining === 0) {
              finished = true;
              controller.close();
              activeReader.cancel().catch(() => {});
              void writerHolder.writer;
              closeSocket();
            }
            return;
          }
          controller.enqueue(bytes);
        };

        if (initial.byteLength) {
          const bytes = initial;
          initial = new Uint8Array(0);
          if (chunkDecoder) {
            const output = chunkDecoder.push(bytes);
            for (const part of output) emit(part);
            if (chunkDecoder.finished) {
              finished = true;
              controller.close();
              activeReader.cancel().catch(() => {});
              void writerHolder.writer;
              closeSocket();
            }
          } else {
            emit(bytes);
          }
          return;
        }

        while (!finished) {
          let result: ReadableStreamReadResult<Uint8Array>;
          try {
            result = await withTimeout(activeReader.read(), 30000, () => {
              activeReader.cancel().catch(() => {});
              closeSocket();
            });
          } catch (error) {
            if (!finished) {
              finished = true;
              controller.error(error);
            }
            closeSocket();
            return;
          }

          if (result.value?.byteLength) {
            if (chunkDecoder) {
              const output = chunkDecoder.push(result.value);
              for (const part of output) {
                if (finished) break;
                emit(part);
              }
              if (chunkDecoder.finished && !finished) {
                finished = true;
                controller.close();
                activeReader.cancel().catch(() => {});
                void writerHolder.writer;
                closeSocket();
              }
            } else {
              emit(result.value);
            }
            return;
          }

          if (result.done) {
            if (!finished) {
              finished = true;
              controller.close();
            }
            closeSocket();
            return;
          }
        }
      },
      cancel() {
        finished = true;
        activeReader.cancel().catch(() => {});
        void writerHolder.writer;
        closeSocket();
      },
    });

    return new Response(body, { status, headers: responseHeaders });
  } catch (error) {
    reader?.cancel().catch(() => {});
    closeSocket();
    throw error;
  }
}
