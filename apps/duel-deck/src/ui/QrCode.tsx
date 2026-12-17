import { useMemo } from "react";
import { qrMatrix } from "./qr";

/** A link as a QR code: dark on white with the quiet border scanners need. */
export function QrCode({ text, label }: { text: string; label: string }) {
  const modules = useMemo(() => qrMatrix(text), [text]);
  if (!modules) return null;
  const n = modules.length + 8;
  const d = modules.flatMap((row, r) => row.flatMap((on, c) => (on ? [`M${c + 4} ${r + 4}h1v1h-1z`] : []))).join("");
  return (
    <svg className="qr" viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label={label}>
      <rect width={n} height={n} fill="#fff" />
      <path d={d} fill="#14121f" />
    </svg>
  );
}
