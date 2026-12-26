import { useId } from "react";
import { QRCodeSVG } from "qrcode.react";

const espresso = "#281309";
const roast = "#693311";

function FinderMark({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect width="7" height="7" fill="white" />
    <rect width="7" height="7" rx="2.25" fill={espresso} />
    <rect x="1" y="1" width="5" height="5" rx="1.35" fill="white" />
    <g transform="translate(3.5 3.5) rotate(35)">
      <ellipse rx="1.41" ry="1.74" fill={roast} />
      <path d="M.16-1.73C-1.17-.5 1.1.56-.18 1.73C1.64.51-.64-.57.16-1.73" fill="#e9b97b" />
    </g>
  </g>;
}

/** A self-contained SVG. Each dark module gets its own bean-shaped tile. */
export function CoffeeQR({ value, title }: { value: string; title: string }) {
  const id = "roast" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  // Byte capacities at H for versions 5 and 8. Let the encoder handle
  // larger payloads without imposing fixed marker coordinates.
  const bytes = new TextEncoder().encode(value).length;
  const version = bytes <= 44 ? 5 : 8;
  const size = 17 + version * 4 + 8;
  if (bytes > 84) return <QRCodeSVG className="coffee-qr" value={value} size={300}
    level="H" marginSize={4} title={title} fgColor={espresso} />;
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${size} ${size}`} width="300" height="300"
    role="img" aria-label={title} className="coffee-qr">
    <title>{title}</title>
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width="1" height="1">
        <path d="M.96.04V.44Q.96.96.44.96H.04V.56Q.04.04.56.04Z" fill={espresso} />
        <path d="M.14.86C.32.42.68.58.86.14C.72.72.36.5.14.86" fill="#a46532" />
      </pattern>
    </defs>
    <QRCodeSVG value={value} size={size} minVersion={version} level="H" marginSize={4}
      fgColor={`url(#${id})`} bgColor="white" aria-hidden="true" />
    <FinderMark x={4} y={4} />
    <FinderMark x={size - 11} y={4} />
    <FinderMark x={4} y={size - 11} />
    {/* Leave the central alignment marker unobstructed on version 8. */}
    <g transform={`translate(${size / 2} ${version === 5 ? size / 2 : size / 2 - 9})`}>
      <circle r="4.1" fill="white" />
      <circle r="3.65" fill={roast} />
      <path fill="white" d="M-2.15-.65H1.4V.14H2.4V.42Q2.4 1.45 1.12 1.45Q.6 2-.36 2Q-2.15 2-2.15.25ZM1.36.55Q1.34.89 1.27 1.05Q1.88 1 1.94.55Z" fillRule="evenodd" />
      <path fill="white" d="M-1.3-1C-2-1.77-.96-2-1.34-2.48C-.48-1.86-1.57-1.63-1.3-1ZM-.34-1C-1.16-1.89.14-2.18-.3-2.94C.71-2.1-.63-1.8-.34-1ZM.65-1C-.08-1.77 1-2 .61-2.48C1.5-1.86.4-1.63.65-1ZM-2.4 2.14H1.8Q1.62 2.55.8 2.55H-1.4Q-2.22 2.55-2.4 2.14Z" />
    </g>
  </svg>;
}
