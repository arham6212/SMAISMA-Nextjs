import { QRCodeSVG } from "qrcode.react";

/** Keep the cup outside the four-module quiet zone. The small bean uses
 * high error correction and never covers the three position markers. */
export function CoffeeQR({ value, title }: { value: string; title: string }) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="256" height="256"
    role="img" aria-label={title} className="coffee-qr">
    <title>{title}</title>
    <g fill="none" stroke="#a36029" strokeWidth="10" strokeLinecap="round">
      <path d="M239 75C211 48 256 44 237 20M296 71C257 36 312 37 292 6M350 75C325 51 365 44 351 23" />
      <path d="M509 179C615 155 614 348 506 361" strokeWidth="17" />
      <path d="M42 554H546Q523 586 453 586H135Q67 586 42 554Z" fill="#a36029" strokeLinejoin="round" />
      <path d="M78 102H510V425Q510 537 399 537H189Q78 537 78 425Z" fill="#fff" stroke="none" />
    </g>
    <QRCodeSVG x={87} y={111} value={value} size={414} level="H" marginSize={4} fgColor="#2c190f" bgColor="transparent" />
    <path d="M78 102H510V425Q510 537 399 537H189Q78 537 78 425Z" stroke="#a36029" strokeWidth="13" strokeLinejoin="round" fill="none" />
    {/* Longer table URLs use a central QR alignment pattern. Keep it clear. */}
    <g transform={value.includes("?t=") ? "translate(294 248) rotate(36) scale(.84)" : "translate(294 318) rotate(36)"}>
      <circle r="37" fill="white" />
      <ellipse rx="22" ry="31" fill="#713819" />
      <path d="M2 -31C-19 -9 19 6 -2 31C27 7 -10 -6 2 -31" fill="#fff4db" />
    </g>
  </svg>;
}
