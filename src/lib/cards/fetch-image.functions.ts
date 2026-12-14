import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";

const MAX_BYTES = 4_000_000;
const MAX_REDIRECTS = 3;

function blockedIpv4(host: string): boolean {
  const parts = host.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function blockedAddress(address: string): boolean {
  const host = address.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "::1" || host === "0:0:0:0:0:0:0:1") return true;
  if (host.includes(":")) {
    if (host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) return true;
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(host);
    if (mapped) return blockedIpv4(mapped[1] ?? "");
    return false;
  }
  return blockedIpv4(host);
}

function publicImageUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("That image link is not a valid address.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Image links must start with http:// or https://.");
  }
  if (url.username || url.password) throw new Error("That image link is not allowed.");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || /^\d+$/.test(host)) {
    throw new Error("That image link is not allowed.");
  }
  if (blockedAddress(host)) throw new Error("That image link is not allowed.");
  return url;
}

function looksLikeImage(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return true;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return true;
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45) {
    return true;
  }
  return false;
}

function sniffedType(bytes: Uint8Array): string {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return "image/png";
  if (bytes[0] === 0x47 && bytes[1] === 0x49) return "image/gif";
  if (bytes[0] === 0x52 && bytes[1] === 0x49) return "image/webp";
  return "image/jpeg";
}

async function assertPublicHost(hostname: string): Promise<void> {
  const host = hostname.replace(/^\[|\]$/g, "");
  if (blockedAddress(host)) throw new Error("That image link is not allowed.");
  if (host.includes(":")) return;
  const { lookup } = await import("node:dns/promises");
  let records: { address: string }[];
  try {
    records = await lookup(host, { all: true });
  } catch {
    throw new Error("Couldn't download that image.");
  }
  if (records.length === 0 || records.some((record) => blockedAddress(record.address))) {
    throw new Error("That image link is not allowed.");
  }
}

async function readBody(response: Response): Promise<Uint8Array> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Couldn't download that image.");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const step = await reader.read();
    if (step.done) break;
    total += step.value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new Error("That image is too large.");
    }
    chunks.push(step.value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

async function discardBody(response: Response): Promise<void> {
  try {
    await response.arrayBuffer();
  } catch {
    try {
      await response.body?.cancel();
    } catch {
      /* ignore */
    }
  }
}

async function downloadImage(start: string): Promise<{ image: string; type: string }> {
  let current = publicImageUrl(start);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertPublicHost(current.hostname);
    const response = await fetch(current, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
      headers: {
        accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "cache-control": "no-cache",
      },
    });
    let consumed = false;
    try {
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) throw new Error("Couldn't download that image.");
        current = publicImageUrl(new URL(location, current).toString());
        continue;
      }
      if (!response.ok) throw new Error("Couldn't download that image.");
      const type = (response.headers.get("content-type") ?? "").toLowerCase();
      if (type.includes("svg")) throw new Error("That link is not an image.");
      const bytes = await readBody(response);
      consumed = true;
      if (!looksLikeImage(bytes)) throw new Error("That link is not an image.");
      return { image: Buffer.from(bytes).toString("base64"), type: sniffedType(bytes) };
    } finally {
      if (!consumed) await discardBody(response);
    }
  }
  throw new Error("Couldn't download that image.");
}

export const fetchCardImage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { url?: string; nonce?: string } | undefined) => {
    const echo = String(input?.url ?? "").trim();
    const url = publicImageUrl(echo);
    const nonce = String(input?.nonce ?? "").trim();
    if (nonce.length < 8 || nonce.length > 80 || !/^[0-9a-f-]+$/i.test(nonce)) {
      throw new Error("Couldn't download that image.");
    }
    return { url: url.toString(), nonce, echo };
  })
  .handler(async ({ context, data }) => {
    const url = data.url;
    const nonce = data.nonce;
    const echo = data.echo;
    if (!context.userId) throw new Error("Sign in to import cards.");
    const image = await downloadImage(url);
    return { image: image.image, type: image.type, nonce, url: echo };
  });
