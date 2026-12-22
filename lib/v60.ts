// All positions are in the same 512 × 640 camera as the step-by-step posters.
function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

async function artwork(name: string) {
  const image = new Image();
  image.src = `/images/preparation/v60/studio/${name}.webp`;
  await image.decode();
  return image;
}

export async function prepareV60(track: HTMLElement, iced: boolean) {
  const canvas = track.querySelector<HTMLCanvasElement>(".preparation-film");
  const context = canvas?.getContext("2d", { alpha: false });
  if (!context) throw new Error("V60 canvas unavailable");
  const ctx = context;
  const [server, cone, kettle, reflection, steam] = await Promise.all([
    artwork(iced ? "iced-fill" : "hot-fill"), artwork("cone"), artwork("gooseneck"), artwork("reflection"), artwork("steam"),
  ]);

  function drawServer(frame: number, top: number) {
    const index = Math.floor(frame);
    function tile(i: number) {
      ctx.drawImage(server, i % 4 * 360, Math.floor(i / 4) * 256, 360, 256, 99, top, 360, 256);
    }
    tile(index);
    if (frame > index) {
      ctx.globalAlpha = frame - index;
      tile(index + 1);
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(reflection, 53, top + 232);
  }

  function drawCone(position: number) {
    const lift = ease((position - 3) / .72);
    if (lift === 1) return;
    const phase = Math.min(3, Math.floor(position));
    const blend = ease((position - phase - (phase === 2 ? 0 : .22)) / .72);
    ctx.save();
    ctx.translate(126 + 26 * lift, 144 - 380 * lift);
    ctx.drawImage(cone, phase * 400, 0, 400, 340, 0, 0, 272, 230);
    if (phase < 3 && blend > 0) {
      // Water spreads from the centre of the bed before saturating the filter.
      if (phase === 0) {
        ctx.beginPath();
        ctx.ellipse(121, 82, 190 * blend, 160 * blend, 0, 0, 2 * Math.PI);
        ctx.clip();
      }
      ctx.globalAlpha = phase === 0 ? ease(blend * 3) : blend;
      ctx.drawImage(cone, (phase + 1) * 400, 0, 400, 340, 0, 0, 272, 230);
    }
    ctx.restore();
  }

  function pour(position: number) {
    const bloom = position < 1;
    const time = bloom ? position : position - 1;
    const reach = ease(time / .18) * ease((1 - time) / .18);
    if (!reach) return;
    const turn = (time - .15) * Math.PI * (bloom ? 3 : 7);
    const radius = (bloom ? 18 : 54) * Math.sin(Math.PI * time);
    const x = 247 + Math.cos(turn) * radius;
    const bed = 228 + Math.sin(turn) * radius * .37;
    const lip = 102 + (bed - 228) * .45;
    const flow = ease((time - .16) / .09) * ease((.85 - time) / .09);
    if (flow > 0) {
      const width = (bloom ? 3.6 : 5.2) * flow;
      const light = ctx.createLinearGradient(x - width, 0, x + width, 0);
      light.addColorStop(0, "#d7b28b33");
      light.addColorStop(.32, "#fff6e6ed");
      light.addColorStop(.55, "#f2dfc373");
      light.addColorStop(1, "#ffd9a922");
      ctx.strokeStyle = light;
      ctx.lineWidth = width * 1.65;
      ctx.beginPath();
      ctx.moveTo(x, lip);
      ctx.quadraticCurveTo(x - 3, lip + 24, x + Math.sin(turn * 4), lip + (bed - lip) * ease((time - .16) / .09));
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,217,165,${flow * ease((time - .235) / .025) * .55})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(x, bed, 8 + 2 * Math.sin(70 * time), 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x + 300 * (1 - reach), lip - 90 * (1 - reach));
    ctx.rotate(-.61 - .24 * reach);
    ctx.drawImage(kettle, -5, -68);
    ctx.restore();
  }

  function extract(position: number, frame: number) {
    if (position < .42 || position >= 3) return;
    const surface = (iced ? 475 : 540) - (iced ? 66 : 108) * frame / 31;
    const flow = ease((position - .6) / .6) * ease((2.46 - position) / .48);
    ctx.fillStyle = "#ad571c";
    if (flow > 0) {
      ctx.fillRect(245 - flow * 2, 360, flow * 4, surface - 360);
      ctx.fillStyle = "#ffbf718c";
      ctx.fillRect(245 - flow, 360, flow, surface - 360);
    }
    // The intervals widen as the filter empties. Each drop accelerates under gravity.
    for (const start of [.42, .59, .73, .85, .95, 2.26, 2.38, 2.56, 2.81]) {
      const fall = (position - start) / .14;
      if (fall < 0 || fall > 1) continue;
      const y = 361 + (surface - 361) * fall ** 2;
      ctx.fillStyle = "#b55b1f";
      ctx.beginPath();
      ctx.ellipse(245, y, 3, 4 + 4 * fall, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffdb96";
      ctx.fillRect(243, y - 2, 1, 3);
    }
  }

  return (position: number) => {
    const frame = 3 * ease((position - .42) / .58) + 19 * ease(position - 1) + 9 * ease(position - 2);
    const settle = ease((position - 3.38) / .62);
    const top = 318 - 120 * settle;
    ctx.fillStyle = "#140e0a";
    ctx.fillRect(0, 0, 512, 640);
    drawServer(frame, top);
    extract(position, frame);
    drawCone(position);
    const heat = ease((position - .27) / .55) * (1 - ease(position - 2.4));
    if (heat || (!iced && settle)) {
      ctx.globalAlpha = heat || settle;
      const y = heat ? 220 : top + 10;
      ctx.drawImage(steam, 148 + 12 * Math.sin(position * 7), y - 175 + 8 * Math.cos(position * 6));
      ctx.globalAlpha = 1;
    }
    if (position < 2) pour(position);
    if (position > 3.38) track.style.setProperty("--server-logo", `${(top + 164) / 6.4}%`);
    else track.style.removeProperty("--server-logo");
  };
}
