// Artwork coordinates are in the locked 512 × 640 camera, independent of CSS size.
const clamp = (value: number) => Math.max(0, Math.min(1, value));
function ease(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

async function loadPlate(name: string) {
  const image = new Image();
  image.src = `/images/preparation/spanish-latte/${name}.webp`;
  await image.decode();
  return image;
}

export async function prepareLatte(track: HTMLElement) {
  const canvas = track.querySelector<HTMLCanvasElement>(".preparation-film");
  const context = canvas?.getContext("2d", { alpha: false });
  const glass = track.querySelector<HTMLImageElement>(".preparation-frame img");
  if (!context || !glass) throw new Error("Missing latte artwork");
  const ctx = context;
  const [liquid, bar] = await Promise.all([loadPlate("pour-sequence"), loadPlate("pour-tools")]);

  // Interpolate adjacent crops only. The base, countertop and camera stay fixed.
  function fill(frame: number) {
    const index = Math.floor(frame);
    function draw(i: number, alpha: number) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(liquid, i % 8 * 240, Math.floor(i / 8) * 230, 240, 230, 104, 208, 300, 288);
    }
    if (index === 0) chill(1);
    else draw(index, 1);
    if (frame > index) draw(index + 1, frame - index);
    ctx.globalAlpha = 1;
  }

  // Trace the five visible faces in a 3× enlargement of the first 240×230 tile.
  // All silhouettes sample the same photograph at their final coordinates.
  const cubes = [
    [189, 530, "M73 450 Q76 436 92 439 L265 469 L317 451 Q328 451 325 479 L306 586 Q303 613 252 636 L87 617 Q49 613 54 585 Z"],
    [477, 504, "M338 416 Q339 395 359 387 L461 366 L586 399 Q614 405 615 438 L623 595 Q624 621 599 626 L420 644 Q343 636 335 600 Z"],
    [541, 306, "M410 317 L476 208 Q492 189 517 193 Q644 198 672 252 Q680 277 651 402 Q647 427 626 422 L435 355 Q404 347 410 317 Z"],
    [201, 338, "M57 270 Q59 213 186 203 L348 261 Q369 271 357 319 L344 418 Q342 453 261 473 L65 439 Q42 437 46 407 Z"],
    [357, 184, "M191 196 L254 75 Q266 53 318 60 Q365 40 505 116 Q538 124 518 159 L439 300 Q426 322 388 306 L208 225 Q183 217 191 196 Z"],
  ] as const;
  const pieces = cubes.map(([x, y, outline]) => ({ x, y, mask: new Path2D(outline) }));

  // The upper-left cube hides this face in the photograph. Borrow the adjacent
  // cube’s top surface and tuck it behind the front face of the first cube.
  const topFace = new Path2D("M74 447 Q76 439 98 432 L176 414 Q192 410 214 417 L315 451 L265 477 L73 455 Z");

  function chill(progress: number) {
    ctx.save();
    ctx.translate(104, 208);
    ctx.scale(300 / 720, 288 / 690);
    pieces.forEach(({ x, y, mask }, i) => {
      const time = (progress - i * .14) / .33;
      if (time <= 0) return;
      const remaining = 1 - Math.min(1, time) ** 2;
      const bounce = Math.sin(Math.PI * clamp((time - 1) * 4));
      const side = i % 2 ? -1 : 1;
      ctx.save();
      ctx.translate(x - side * 24 * remaining, y - (y + 690) * remaining - 19 * bounce);
      ctx.rotate(side * (.38 * remaining - .045 * bounce));
      ctx.translate(-x, -y);
      if (i === 0) {
        ctx.save();
        ctx.clip(topFace);
        ctx.translate(192, 438);
        ctx.rotate(.18);
        ctx.drawImage(liquid, 113, 121, 92, 31, -116, -30, 250, 80);
        ctx.restore();
      }
      ctx.clip(mask);
      ctx.drawImage(liquid, 0, 0, 240, 230, 0, 0, 720, 690);
      ctx.restore();
    });
    ctx.restore();
  }

  function pour(time: number, kind: "condensed" | "milk" | "espresso", surface: number) {
    if (time <= 0 || time >= 1) return;
    const thick = kind === "condensed";
    const width = (thick ? 22 : kind === "milk" ? 17 : 12) * (1 - .75 * ease((time - .75) * 5));
    const impact = thick ? .24 : .13;
    const tip = Math.min(surface, surface * (time / impact) ** 2);
    const tail = surface * ease((time - .82) / .18);
    const x = 254 + Math.sin(time * 7) * (thick ? 4 : 9);
    ctx.save();
    ctx.beginPath();
    const lean = thick ? .045 : .12;
    const center = x + (surface - tip) * lean;
    const radius = Math.min(width / 2, (tip - tail) / 2);
    ctx.moveTo(0, tail);
    ctx.lineTo(512, tail);
    ctx.lineTo(512, tip - radius);
    ctx.arc(center, tip - radius, radius, 0, Math.PI);
    ctx.lineTo(0, tip - radius);
    ctx.closePath();
    ctx.clip();
    ctx.translate(x, surface);
    ctx.transform(1, 0, -lean, 1, 0, 0);
    // Pan along the continuous stream texture without a visible tile seam.
    const column = thick ? 0 : kind === "milk" ? 48 : 96;
    const drift = time * (thick ? 68 : 172);
    ctx.drawImage(bar, column, 0, 48, 512, -width, drift - 640, width * 2, 640);
    ctx.restore();
  }

  function stir(t: number) {
    if (t <= 0 || t >= 1) return;
    const angle = ease((t - .18) / .64) * Math.PI * 2;
    const depth = ease(t / .24) * ease((1 - t) / .24);
    ctx.save();
    ctx.translate(254 + 37 * Math.sin(angle), 246 + 10 * Math.cos(angle));
    ctx.rotate(-.21 + .14 * Math.sin(angle));
    const tip = 394 * depth - 310;
    ctx.beginPath();
    ctx.rect(-40, -550, 80, 550);
    ctx.clip();
    ctx.drawImage(bar, 144, 0, 64, 512, -29, tip - 458, 58, 464);
    ctx.restore();
  }

  return (position: number) => {
    ctx.drawImage(glass, 0, 0);
    if (position < 1) {
      chill(position);
    } else if (position < 2) {
      const syrup = (position - 1) / .36;
      const milk = (position - 1.36) / .64;
      const base = ease((syrup - .24) / .7);
      const rise = ease((milk - .13) / .8);
      fill(9 * base + 20 * rise);
      pour(syrup, "condensed", 465 - 20 * base);
      pour(milk, "milk", 445 - 143 * rise);
    } else if (position < 3) {
      const time = position - 2;
      fill(29 + 17 * ease((time - .1) / .9));
      pour(time / .82, "espresso", 302 - 59 * ease((time - .1) / .9));
    } else {
      const time = position - 3;
      fill(46 + 17 * ease((time - .18) / .78));
      stir(time);
    }
    // The front lip stays in front of every falling object.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(254, 184, 150, 17, 0, 0, Math.PI);
    ctx.ellipse(254, 184, 150, 11, 0, Math.PI, 0, true);
    ctx.clip();
    ctx.drawImage(glass, 104, 184, 300, 18, 104, 184, 300, 18);
    ctx.restore();
  };
}
