const SAFE_RING = "0 0 0 1px rgba(255,255,255,0.08)";

let scratch: CanvasRenderingContext2D | null = null;

/** Resolve any CSS color, including color-mix and oklch, to a legacy rgb() html2canvas can parse. */
function legacyColor(value: string): string {
  if (!value || value === "transparent" || value === "rgba(0, 0, 0, 0)") return "transparent";
  if (!scratch) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    scratch = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!scratch) return "transparent";
  scratch.clearRect(0, 0, 1, 1);
  scratch.fillStyle = "#000000";
  try {
    scratch.fillStyle = value;
  } catch {
    return "transparent";
  }
  scratch.fillRect(0, 0, 1, 1);
  const pixel = scratch.getImageData(0, 0, 1, 1).data;
  const r = pixel[0] ?? 0;
  const g = pixel[1] ?? 0;
  const b = pixel[2] ?? 0;
  const a = pixel[3] ?? 0;
  if (a === 0) return "transparent";
  if (a === 255) return `rgb(${r}, ${g}, ${b})`;
  return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
}

function flattenColors(root: HTMLElement) {
  const view = root.ownerDocument.defaultView;
  if (!view) return;
  const stack: HTMLElement[] = [root];
  while (stack.length > 0) {
    const el = stack.pop();
    if (!el) break;
    const computed = view.getComputedStyle(el);
    el.style.setProperty("color", legacyColor(computed.color));
    el.style.setProperty("background-color", legacyColor(computed.backgroundColor));
    el.style.setProperty("border-top-color", legacyColor(computed.borderTopColor));
    el.style.setProperty("border-right-color", legacyColor(computed.borderRightColor));
    el.style.setProperty("border-bottom-color", legacyColor(computed.borderBottomColor));
    el.style.setProperty("border-left-color", legacyColor(computed.borderLeftColor));
    el.style.setProperty("text-decoration-color", legacyColor(computed.textDecorationColor));
    el.style.setProperty("outline-color", legacyColor(computed.outlineColor));
    el.style.setProperty("box-shadow", computed.boxShadow && computed.boxShadow !== "none" ? SAFE_RING : "none");
    el.style.setProperty("text-shadow", "none");
    for (const child of el.children) {
      if (child instanceof HTMLElement) stack.push(child);
    }
  }
}

export async function elementToPng(node: HTMLElement): Promise<Blob> {
  const { default: html2canvas } = await import("html2canvas");
  const width = Math.max(1, Math.ceil(node.getBoundingClientRect().width));
  const host = document.createElement("div");
  host.setAttribute("data-summary-shot", "true");
  host.style.position = "fixed";
  host.style.left = "0";
  host.style.top = "0";
  host.style.width = `${width}px`;
  host.style.zIndex = "-1";
  host.style.pointerEvents = "none";
  host.style.background = "#090c0b";
  const clone = node.cloneNode(true) as HTMLElement;
  clone.style.width = `${width}px`;
  clone.style.maxHeight = "none";
  clone.style.height = "auto";
  clone.style.overflow = "visible";
  host.appendChild(clone);
  document.body.appendChild(host);
  const height = Math.max(1, Math.ceil(clone.scrollHeight));
  host.style.height = `${height}px`;
  try {
    const canvas = await html2canvas(clone, {
      backgroundColor: "#090c0b",
      scale: height > 4000 ? 1 : 2,
      logging: false,
      width,
      height,
      windowWidth: width,
      windowHeight: height,
      scrollX: 0,
      scrollY: 0,
      onclone: (doc, cloned) => {
        doc.documentElement.style.backgroundColor = "#090c0b";
        if (doc.body) doc.body.style.backgroundColor = "#090c0b";
        cloned.style.width = `${width}px`;
        flattenColors(cloned);
      },
    });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Could not make the image.");
    return blob;
  } finally {
    host.remove();
  }
}
