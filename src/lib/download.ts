export type DownloadOutcome = "saved" | "blocked";

function isFramed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Start a file download. Inside a frame the click is aimed at a hidden iframe
 * so a blocked download cannot navigate the app away, and the caller should
 * open the copy sheet.
 */
export function downloadBlob(filename: string, blob: Blob): DownloadOutcome {
  if (typeof document === "undefined" || !document.body) return "blocked";
  const framed = isFramed();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  let frame: HTMLIFrameElement | null = null;
  try {
    if (framed) {
      frame = document.createElement("iframe");
      frame.name = "showmycard-download";
      frame.style.display = "none";
      frame.setAttribute("aria-hidden", "true");
      document.body.appendChild(frame);
      anchor.target = frame.name;
    }
    document.body.appendChild(anchor);
    anchor.click();
  } catch {
    anchor.remove();
    frame?.remove();
    URL.revokeObjectURL(url);
    return "blocked";
  }
  anchor.remove();
  window.setTimeout(() => {
    frame?.remove();
    URL.revokeObjectURL(url);
  }, 30_000);
  return framed ? "blocked" : "saved";
}

export function textFile(filename: string, text: string): { filename: string; blob: Blob } {
  return { filename, blob: new Blob([text], { type: "text/csv;charset=utf-8" }) };
}
