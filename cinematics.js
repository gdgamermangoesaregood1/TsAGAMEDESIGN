export const RENDER_SCALE = 4;

export const SCENE_LENGTHS = {
  intro: 600,
  manhole: 180,
  sewer_flight: 360,
  rescue_preview: 240,
  cage_drop: 180,
  station_drop: 90,
  train: 180,
  ending: 720,
  credits: 480,
  lever_rise: 180,
};

export const INK = "rgb(10, 14, 24)";
export const CREAM = "rgb(236, 223, 174)";

export function rgb(r, g, b, a = 1) {
  return a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function easeInOut(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

export function easeOut(t) {
  t = Math.max(0, Math.min(1, t));
  return 1 - (1 - t) ** 3;
}

export function easeIn(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t;
}

export function fillRect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function strokeRect(ctx, color, x, y, w, h, lineWidth = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  const off = lineWidth % 2 === 1 ? 0.5 : 0;
  ctx.strokeRect(
    Math.round(x) + off,
    Math.round(y) + off,
    Math.round(w) - (lineWidth % 2 === 1 ? 1 : 0),
    Math.round(h) - (lineWidth % 2 === 1 ? 1 : 0),
  );
}

export function drawLine(ctx, color, x1, y1, x2, y2, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5);
  ctx.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5);
  ctx.stroke();
}

export function drawCircle(ctx, color, cx, cy, r, strokeWidth = 0) {
  if (r <= 0) return;
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), r, 0, Math.PI * 2);
  if (strokeWidth > 0) {
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function drawEllipse(ctx, color, x, y, w, h, strokeWidth = 0) {
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2);
  if (strokeWidth > 0) {
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function drawText(ctx, text, x, y, color = CREAM, align = "left", size = 8) {
  ctx.font = `700 ${size}px "Consolas", "Courier New", monospace`;
  ctx.textBaseline = "top";
  ctx.textAlign = align;
  ctx.fillStyle = "rgba(5, 8, 15, 0.88)";
  ctx.fillText(text, x + 0.65, y + 0.65);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = "left";
}

export function drawSkyGradient(ctx, top, bottom, height = 150) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, rgb(top[0], top[1], top[2]));
  grad.addColorStop(1, rgb(bottom[0], bottom[1], bottom[2]));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 320, height);
}

export function drawGlow(ctx, cx, cy, radius, color, alpha = 90) {
  if (radius <= 0 || alpha <= 0) return;
  const maxA = (alpha / 255) * 0.85;
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, rgb(color[0], color[1], color[2], maxA));
  grad.addColorStop(0.45, rgb(color[0], color[1], color[2], maxA * 0.45));
  grad.addColorStop(1, rgb(color[0], color[1], color[2], 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawExplorerSprite(
  ctx,
  x,
  y,
  facing = 1,
  frame = 0,
  moving = false,
  reaching = false,
  headlamp = true,
) {
  const stride = moving ? Math.floor(frame / 6) % 2 : 0;
  const bob = moving && stride ? -1 : 0;
  const yy = y + bob;
  const packX = facing > 0 ? x - 2 : x + 8;
  fillRect(ctx, "rgb(82, 62, 44)", packX, yy + 8, 4, 8);
  fillRect(ctx, "rgb(112, 86, 59)", packX, yy + 8, 4, 2);

  fillRect(ctx, "rgb(176, 138, 74)", x + 1, yy + 8, 8, 8);
  fillRect(ctx, "rgb(132, 98, 52)", x + 1, yy + 13, 8, 3);
  fillRect(ctx, "rgb(158, 66, 56)", x + 2, yy + 7, 6, 2);

  fillRect(ctx, "rgb(226, 180, 130)", x + 2, yy + 3, 6, 5);
  const eyeX = x + (facing > 0 ? 6 : 3);
  fillRect(ctx, INK, eyeX, yy + 5, 1, 2);

  fillRect(ctx, "rgb(104, 82, 48)", x, yy + 2, 10, 2);
  fillRect(ctx, "rgb(148, 120, 68)", x + 2, yy, 6, 2);
  const lampX = x + (facing > 0 ? 8 : 0);
  fillRect(ctx, CREAM, lampX, yy + 2, 2, 2);
  if (headlamp) {
    drawGlow(ctx, lampX + 1, yy + 3, 6, [255, 236, 170], 85);
  }

  if (reaching) {
    const armX = x + (facing > 0 ? 8 : -1);
    fillRect(ctx, "rgb(176, 138, 74)", armX, yy + 4, 3, 5);
    fillRect(ctx, "rgb(226, 180, 130)", armX, yy + 3, 2, 2);
  } else {
    const handX = x + (facing > 0 ? 8 : -1);
    fillRect(ctx, "rgb(186, 194, 184)", handX, yy + 10, 3, 2);
  }

  fillRect(ctx, "rgb(49, 61, 70)", x + 1, yy + 16, 3, 4 - stride);
  fillRect(ctx, "rgb(49, 61, 70)", x + 6, yy + 16, 3, 3 + stride);
  fillRect(ctx, "rgb(33, 39, 46)", x + 1, yy + 19 - stride, 3, 1);
  fillRect(ctx, "rgb(33, 39, 46)", x + 6, yy + 18 + stride, 3, 1);
}

export function drawFriend(ctx, x, y, frame = 0, moving = false, struggling = false) {
  const stride = moving ? Math.floor(frame / 6) % 2 : 0;
  const kick = struggling ? Math.round(Math.sin(frame * 0.45) * 2) : 0;
  const bob = moving && stride ? -1 : 0;
  const yy = y + bob;

  drawEllipse(ctx, "rgb(52, 60, 88)", x - 2, yy - 1, 14, 13);
  drawEllipse(ctx, "rgb(74, 85, 120)", x - 1, yy, 12, 10, 1);
  fillRect(ctx, "rgb(30, 35, 52)", x + 1, yy + 2, 8, 7);
  fillRect(ctx, "rgb(218, 177, 134)", x + 2, yy + 3, 6, 5);
  fillRect(ctx, INK, x + 3, yy + 5, 1, 1);
  fillRect(ctx, INK, x + 6, yy + 5, 1, 1);

  fillRect(ctx, "rgb(66, 76, 110)", x, yy + 9, 10, 8);
  fillRect(ctx, "rgb(50, 58, 86)", x + 2, yy + 13, 6, 3);
  drawLine(ctx, "rgb(186, 194, 212)", x + 4, yy + 9, x + 4, yy + 12);
  drawLine(ctx, "rgb(186, 194, 212)", x + 6, yy + 9, x + 6, yy + 12);
  if (struggling) {
    fillRect(ctx, "rgb(66, 76, 110)", x - 2, yy + 6 - Math.trunc(kick / 2), 2, 4);
    fillRect(ctx, "rgb(66, 76, 110)", x + 10, yy + 6 + Math.trunc(kick / 2), 2, 4);
  }
  fillRect(ctx, "rgb(29, 34, 48)", x + 1, yy + 17 + Math.trunc(kick / 2), 3, 3 - stride);
  fillRect(ctx, "rgb(29, 34, 48)", x + 6, yy + 17 - Math.trunc(kick / 2), 3, 3 + stride);
}

export function drawSpirit(ctx, x, y, frame = 0, angry = false) {
  const bob = Math.round(Math.sin(frame * 0.14 + x * 0.05) * 2);
  const yy = y + bob;
  const auraColor = angry ? [232, 128, 118] : [126, 206, 212];
  const bodyColor = angry ? [224, 152, 144] : [164, 202, 208];
  const highlight = angry ? [248, 206, 198] : [216, 240, 244];
  drawGlow(ctx, x + 7, yy + 10, 15, auraColor, 70);

  const ox = x - 2;
  const oy = yy - 1;
  drawEllipse(ctx, rgb(bodyColor[0], bodyColor[1], bodyColor[2], 215 / 255), ox + 2, oy + 1, 15, 19);
  drawEllipse(ctx, rgb(highlight[0], highlight[1], highlight[2], 180 / 255), ox + 5, oy + 3, 7, 6);
  for (let i = 0; i < 4; i++) {
    const wave = Math.round(Math.sin(frame * 0.25 + i * 1.4) * 2);
    drawEllipse(
      ctx,
      rgb(bodyColor[0], bodyColor[1], bodyColor[2], 200 / 255),
      ox + 2 + i * 4,
      oy + 15 + wave,
      5,
      8,
    );
  }
  const eyeColor = angry ? [255, 232, 148] : [22, 34, 46];
  fillRect(ctx, rgb(eyeColor[0], eyeColor[1], eyeColor[2], 240 / 255), ox + 6, oy + 7, 2, 3);
  fillRect(ctx, rgb(eyeColor[0], eyeColor[1], eyeColor[2], 240 / 255), ox + 11, oy + 7, 2, 3);
}

export function drawManuscript(ctx, x, y, frame = 0) {
  drawGlow(ctx, x + 5, y + 4, 10, [255, 224, 130], 95);
  fillRect(ctx, "rgb(238, 224, 174)", x, y, 10, 8);
  strokeRect(ctx, "rgb(186, 156, 98)", x, y, 10, 8, 1);
  drawLine(ctx, "rgb(118, 86, 56)", x + 2, y + 2, x + 7, y + 2);
  drawLine(ctx, "rgb(118, 86, 56)", x + 2, y + 5, x + 6, y + 5);
  const sx = x + 5 + Math.round(Math.cos(frame * 0.12) * 7);
  const sy = y + 2 + Math.round(Math.sin(frame * 0.16) * 5);
  fillRect(ctx, "rgb(255, 244, 194)", sx, sy, 1, 1);
}

function posMod(n, m) {
  return ((n % m) + m) % m;
}

export function drawCitySkyline(
  ctx,
  scroll,
  frame,
  farColor,
  nearColor,
  windowColor,
  horizonY = 150,
) {
  const farScroll = Math.floor(scroll / 3);
  const farStart = Math.floor(farScroll / 36) - 1;
  const farStr = rgb(...farColor);
  for (let idx = farStart; idx < farStart + 12; idx++) {
    const bx = idx * 36 - farScroll;
    const bh = 44 + posMod(idx * 29 + 11, 5) * 11;
    const bw = 26 + posMod(idx * 7, 8);
    fillRect(ctx, farStr, bx, horizonY - bh, bw, bh);
  }

  const midScroll = Math.floor(scroll / 2);
  const midStart = Math.floor(midScroll / 48) - 1;
  const nearStr = rgb(...nearColor);
  const winStr = rgb(...windowColor);
  const dimStr = rgb(
    Math.max(0, nearColor[0] + 10),
    Math.max(0, nearColor[1] + 12),
    Math.max(0, nearColor[2] + 14),
  );
  for (let idx = midStart; idx < midStart + 10; idx++) {
    const bx = idx * 48 - midScroll;
    const bh = 62 + posMod(idx * 37 + 5, 4) * 14;
    const bw = 36;
    const top = horizonY - bh;
    fillRect(ctx, nearStr, bx, top, bw, bh);
    if (posMod(idx, 3) === 0) {
      fillRect(ctx, nearStr, bx + 6, top - 6, 14, 6);
    } else if (posMod(idx, 3) === 1) {
      fillRect(ctx, nearStr, bx + 22, top - 5, 10, 5);
    }
    for (let row = 0; row < 3; row++) {
      const wy = top + 10 + row * 16;
      if (wy + 6 >= horizonY - 4) continue;
      for (let col = 0; col < 3; col++) {
        if (posMod(idx * 13 + row * 7 + col * 5, 4) !== 0) {
          const lit = posMod(idx + row + col, 3) === 0 ? winStr : dimStr;
          fillRect(ctx, lit, bx + 6 + col * 9, wy, 4, 6);
        }
      }
    }
  }

  for (let i = 0; i < 6; i++) {
    const mx = posMod(i * 68 - (Math.floor(scroll / 2) + Math.floor(frame / 4)), 390) - 35;
    drawEllipse(ctx, "rgba(160, 180, 200, 0.07)", mx, horizonY - 14 + (i % 2) * 4, 84, 14);
  }
}

export function zoomCanvas(canvas, ctx, scratchCanvas, focus, factor, shake = [0, 0]) {
  if (factor <= 1.001 && shake[0] === 0 && shake[1] === 0) return;
  factor = Math.max(1, factor);
  const scale = canvas.width / 320;
  const rw = Math.round(320 / factor);
  const rh = Math.round(180 / factor);
  let rx = Math.round(focus[0] + shake[0] - rw / 2);
  let ry = Math.round(focus[1] + shake[1] - rh / 2);
  rx = Math.max(0, Math.min(320 - rw, rx));
  ry = Math.max(0, Math.min(180 - rh, ry));

  const sctx = scratchCanvas.getContext("2d");
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.imageSmoothingEnabled = true;
  sctx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sctx.drawImage(
    canvas,
    rx * scale,
    ry * scale,
    rw * scale,
    rh * scale,
    0,
    0,
    scratchCanvas.width,
    scratchCanvas.height,
  );
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
}

export function drawIntro(ctx, elapsed) {
  drawSkyGradient(ctx, [15, 20, 38], [44, 52, 76], 150);
  for (let i = 0; i < 20; i++) {
    const sx = ((i * 53 + 17) % 314) + 3;
    const sy = 24 + ((i * 29 + 7) % 52);
    const twinkle = 190 + Math.round(Math.sin(elapsed * 0.08 + i) * 55);
    fillRect(ctx, rgb(twinkle, twinkle, 235), sx, sy, 1, 1);
  }
  drawGlow(ctx, 268, 44, 24, [226, 230, 200], 75);
  drawCircle(ctx, "rgb(238, 235, 204)", 268, 44, 10);
  drawCircle(ctx, "rgb(22, 28, 48)", 273, 41, 9);
  drawCitySkyline(ctx, 36, elapsed, [22, 28, 44], [16, 21, 34], [92, 86, 60], 150);

  fillRect(ctx, "rgb(62, 64, 68)", 0, 150, 320, 30);
  drawLine(ctx, "rgb(96, 98, 96)", 0, 150, 320, 150, 2);
  for (let sx = 12; sx < 320; sx += 28) {
    drawLine(ctx, "rgb(44, 46, 50)", sx, 154, sx + 10, 154);
  }

  fillRect(ctx, "rgb(46, 50, 58)", 88, 72, 3, 78);
  fillRect(ctx, "rgb(46, 50, 58)", 88, 72, 14, 3);
  fillRect(ctx, "rgb(250, 224, 154)", 99, 75, 4, 4);
  ctx.fillStyle = "rgba(255, 226, 150, 0.095)";
  ctx.beginPath();
  ctx.moveTo(99, 79);
  ctx.lineTo(103, 79);
  ctx.lineTo(138, 150);
  ctx.lineTo(68, 150);
  ctx.closePath();
  ctx.fill();
  drawGlow(ctx, 101, 77, 14, [255, 220, 130], 100);

  if (elapsed < 80) {
    const t = easeOut(elapsed / 80);
    const ex = Math.round(84 + t * 44);
    drawExplorerSprite(ctx, ex, 130, 1, elapsed, true);
  } else if (elapsed < 330) {
    drawExplorerSprite(ctx, 128, 130, 1, elapsed, false);
  } else {
    const chase = easeOut(Math.min(1, (elapsed - 330) / 70));
    const ex = Math.round(128 + chase * 28);
    drawExplorerSprite(ctx, ex, 130, 1, elapsed, elapsed < 400, elapsed >= 380);
  }

  if (elapsed < 330) {
    const fx = 178 - Math.round(easeOut(Math.min(1, elapsed / 120)) * 8);
    drawFriend(ctx, fx, 130, elapsed, elapsed < 100);
    drawManuscript(ctx, fx - 12, 137 + Math.round(Math.sin(elapsed * 0.1)), elapsed);
    if (elapsed >= 240) {
      const swoop = easeInOut((elapsed - 240) / 90);
      const g1x = Math.round(265 - swoop * 108);
      const g1y = Math.round(25 + swoop * 95);
      const g2x = Math.round(300 - swoop * 116);
      const g2y = Math.round(35 + swoop * 88);
      drawSpirit(ctx, g1x, g1y, elapsed, true);
      drawSpirit(ctx, g2x, g2y, elapsed + 10, true);
    }
    return elapsed < 180
      ? "FRIEND: I FOUND THE LOST MANUSCRIPT."
      : "EXPLORER: HAND IT OVER... WAIT, WHAT IS THAT?!";
  }

  const t = easeInOut((elapsed - 330) / 250);
  const fx = Math.round(170 + t * 115);
  const fy = Math.round(130 - t * 118 + Math.sin(elapsed * 0.16) * 3);
  for (let p = 0; p < 7; p++) {
    const age = (elapsed + p * 9) % 36;
    const px = fx + 4 - Math.round(age * 0.8);
    const py = fy + 12 + Math.round(age * 0.55 + Math.sin(age * 0.3 + p) * 3);
    drawGlow(ctx, px, py, 4, [130, 212, 220], Math.max(0, 85 - age * 2));
  }
  drawSpirit(ctx, fx - 17, fy - 8, elapsed, true);
  drawSpirit(ctx, fx + 13, fy - 6, elapsed + 15, true);
  drawFriend(ctx, fx, fy, elapsed, false, true);
  drawManuscript(ctx, fx - 2, fy + 8, elapsed);
  if (elapsed < 350) {
    fillRect(ctx, rgb(190, 240, 250, ((350 - elapsed) * 4) / 255), 0, 0, 320, 180);
  }
  return "EXPLORER: THEY TOOK HIM! I HAVE TO FOLLOW!";
}

export function drawLeverRise(ctx, elapsed) {
  drawSkyGradient(ctx, [20, 26, 34], [36, 44, 48], 150);
  for (let x = 0; x < 320; x += 48) {
    for (let y = 24; y < 150; y += 16) {
      strokeRect(ctx, "rgb(50, 58, 60)", x, y, 46, 14, 1);
    }
  }
  for (const ax of [38, 192]) {
    fillRect(ctx, "rgb(44, 42, 54)", ax, 46, 48, 104);
    drawEllipse(ctx, "rgb(66, 62, 74)", ax, 32, 48, 30, 3);
  }
  for (const tx of [24, 108, 294]) {
    fillRect(ctx, "rgb(112, 88, 54)", tx, 78, 3, 14);
    const flicker = 2 + ((Math.floor(elapsed / 5) + tx) % 2);
    drawGlow(ctx, tx + 1, 75, 14 + flicker, [255, 168, 66], 85);
    drawCircle(ctx, "rgb(255, 204, 96)", tx + 1, 75, flicker);
  }

  fillRect(ctx, "rgb(76, 78, 74)", 0, 150, 218, 30);
  fillRect(ctx, "rgb(76, 78, 74)", 288, 150, 32, 30);
  drawLine(ctx, "rgb(124, 122, 102)", 0, 150, 218, 150, 2);
  fillRect(ctx, "rgb(186, 58, 24)", 218, 158, 70, 22);
  drawLine(ctx, "rgb(252, 190, 68)", 218, 158, 288, 158, 2);
  drawGlow(ctx, 253, 156, 34, [255, 110, 40], 75);
  for (let e = 0; e < 8; e++) {
    const ex = 224 + ((e * 19 + Math.floor(elapsed / 4)) % 58);
    const ey = 156 - ((elapsed + e * 23) % 72);
    fillRect(ctx, "rgb(255, 210, 96)", ex, ey, 2, 2);
  }

  const sway = Math.round(Math.sin(elapsed * 0.06) * 2);
  const cx = 238 + sway;
  const cy = 48;
  drawLine(ctx, "rgb(158, 154, 134)", 253, 22, cx + 15, cy);
  drawFriend(ctx, cx + 10, cy + 10, elapsed);
  strokeRect(ctx, "rgb(164, 160, 138)", cx, cy, 30, 30, 2);
  for (let bx = cx + 5; bx < cx + 30; bx += 5) {
    drawLine(ctx, "rgb(164, 160, 138)", bx, cy, bx, cy + 30);
  }

  const openT = easeInOut(Math.min(1, elapsed / 68));
  const opening = Math.round(18 * openT);
  fillRect(ctx, "rgb(10, 14, 18)", 128, 147, 36, 13);
  drawGlow(ctx, 146, 150, Math.round(16 * openT), [242, 190, 96], 80);
  fillRect(ctx, "rgb(132, 128, 106)", 128 - opening, 147, 18, 4);
  fillRect(ctx, "rgb(132, 128, 106)", 146 + opening, 147, 18, 4);
  if (elapsed > 20 && elapsed < 140) {
    for (let s = 0; s < 5; s++) {
      const age = (elapsed + s * 11) % 28;
      const sx = 132 + s * 7 + Math.round(Math.sin(age * 0.3 + s) * 3);
      const sy = 148 - age;
      drawCircle(ctx, "rgb(196, 204, 208)", sx, sy, Math.max(1, 3 - Math.floor(age / 10)));
    }
  }
  const rise = easeOut(Math.max(0, Math.min(1, (elapsed - 68) / 72)));
  const headY = Math.round(162 - rise * 36);
  if (headY < 152) {
    fillRect(ctx, "rgb(95, 96, 86)", 138, 144, 16, 6);
    drawLine(ctx, "rgb(196, 162, 92)", 146, 145, 139, headY, 3);
    drawCircle(ctx, "rgb(232, 118, 72)", 139, headY, 3);
    drawGlow(ctx, 139, headY, 10, [255, 178, 92], 90);
  }

  const pulse = 0.5 + 0.5 * Math.sin(elapsed * 0.28);
  drawCircle(ctx, rgb(Math.round(110 + 135 * pulse), 48, 44), 58, 44, 5);
  drawGlow(ctx, 58, 44, Math.round(22 + 12 * pulse), [235, 68, 60], Math.round(95 * pulse));
  return elapsed < 140
    ? "THE FLOOR OPENS... THE CAGE LEVER RISES!"
    : "ALARM! GET BACK TO THE CONTROL ROOM DOOR!";
}

export function drawEnding(ctx, elapsed) {
  if (elapsed < 260) {
    const bounce = Math.floor(elapsed / 14) % 2;
    fillRect(ctx, "rgb(35, 45, 58)", 0, 0, 320, 180);
    fillRect(ctx, "rgb(48, 58, 72)", 0, 22, 320, 14);
    for (const lx of [64, 160, 256]) {
      fillRect(ctx, "rgb(236, 222, 168)", lx - 18, 25, 36, 4);
      drawGlow(ctx, lx, 29, 26, [255, 228, 160], 42);
    }
    const sway = Math.round(Math.sin(elapsed * 0.09) * 3);
    for (const sx of [52, 108, 212, 268]) {
      drawLine(ctx, "rgb(112, 122, 134)", sx, 32, sx + sway, 46, 1);
      drawCircle(ctx, "rgb(146, 154, 164)", sx + sway, 48, 3, 1);
    }
    for (const wx of [10, 115, 220]) {
      const wy = 42 + bounce;
      strokeRect(ctx, "rgb(98, 108, 124)", wx, wy, 90, 52, 3);
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx + 3, wy + 3, 84, 46);
      ctx.clip();
      fillRect(ctx, "rgb(36, 46, 70)", wx + 3, wy + 3, 84, 46);
      for (let b = 0; b < 6; b++) {
        const bx = wx + 3 + (b * 24 - ((elapsed * 2) % 24)) - 8;
        const bh = 16 + ((b * 7 + wx) % 3) * 8;
        const top = wy + 49 - bh;
        fillRect(ctx, "rgb(20, 27, 44)", bx, top, 16, bh);
        fillRect(ctx, "rgb(224, 204, 134)", bx + 4, top + 4, 3, 4);
        fillRect(ctx, "rgb(224, 204, 134)", bx + 10, top + 10, 3, 4);
      }
      ctx.restore();
    }
    fillRect(ctx, "rgb(56, 62, 70)", 0, 142, 320, 38);
    fillRect(ctx, "rgb(92, 76, 82)", 76, 124 + bounce, 168, 18);
    fillRect(ctx, "rgb(116, 98, 102)", 76, 120 + bounce, 168, 5);
    drawExplorerSprite(ctx, 128, 114 + bounce, 1, elapsed, false, false, false);
    drawFriend(ctx, 178, 114 + bounce, elapsed);
    drawManuscript(ctx, 154, 124 + bounce, elapsed);
    return elapsed < 130
      ? "FRIEND: I THOUGHT I WOULD NEVER SEE HOME AGAIN."
      : "EXPLORER: WE GOT YOU AND THE MANUSCRIPT BACK.";
  }

  const arrival = easeOut(Math.min(1, (elapsed - 260) / 220));
  const topCol = [
    Math.round(44 + arrival * 54),
    Math.round(54 + arrival * 62),
    Math.round(92 + arrival * 58),
  ];
  const botCol = [
    Math.round(112 + arrival * 116),
    Math.round(96 + arrival * 86),
    Math.round(106 + arrival * 36),
  ];
  drawSkyGradient(ctx, topCol, botCol, 150);
  const sunY = Math.round(84 - arrival * 34);
  drawGlow(ctx, 262, sunY, 42, [255, 214, 132], 115);
  drawCircle(ctx, "rgb(252, 224, 152)", 262, sunY, 16);
  for (let b = 0; b < 3; b++) {
    const bx = 60 + b * 24 + Math.round((elapsed - 260) * 0.25);
    const by = 46 + b * 7 + Math.round(Math.sin(elapsed * 0.15 + b) * 2);
    if (bx > 0 && bx < 316) {
      drawLine(ctx, "rgb(58, 54, 68)", bx - 3, by, bx, by + 1);
      drawLine(ctx, "rgb(58, 54, 68)", bx, by + 1, bx + 3, by);
    }
  }
  drawCitySkyline(ctx, 120, elapsed, [56, 62, 82], [38, 46, 62], [234, 208, 144], 150);
  fillRect(ctx, "rgb(112, 106, 98)", 0, 150, 320, 30);
  drawLine(ctx, "rgb(162, 154, 138)", 0, 150, 320, 150, 2);
  fillRect(ctx, "rgb(36, 48, 62)", 10, 112, 84, 38);
  strokeRect(ctx, "rgb(132, 144, 146)", 10, 112, 84, 38, 2);
  drawText(ctx, "CITY STATION", 17, 120, CREAM);

  const walk = Math.round(56 * arrival);
  const walking = elapsed < 475;
  drawExplorerSprite(ctx, 112 + walk, 130, 1, elapsed, walking, elapsed >= 520, false);
  drawFriend(ctx, 136 + walk, 130, elapsed, walking);
  if (elapsed >= 480) {
    drawManuscript(ctx, 124 + walk, 126, elapsed);
    for (let s = 0; s < 10; s++) {
      const sx = ((s * 37 + Math.floor(elapsed / 2)) % 316) + 2;
      const sy = 34 + posMod(s * 23 - Math.floor(elapsed / 3), 108);
      fillRect(ctx, "rgb(255, 240, 188)", sx, sy, 1, 1);
    }
    fillRect(ctx, "rgba(12, 16, 28, 0.69)", 35, 28, 250, 18);
    strokeRect(ctx, "rgba(236, 223, 174, 0.86)", 35, 28, 250, 18, 1);
    drawText(ctx, "FRIEND RESCUED  -  MANUSCRIPT RECOVERED", 160, 33, CREAM, "center");
  }
  return elapsed < 480
    ? "ANNOUNCER: CITY STATION. WELCOME HOME."
    : elapsed < 610
      ? "FRIEND: NEXT TIME, LET'S TAKE THE SUBWAY FIRST."
      : "EXPLORER: NEXT TIME, NO GHOST PALACES.";
}

export function drawCredits(ctx, elapsed) {
  drawSkyGradient(ctx, [12, 16, 30], [28, 34, 52], 180);
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 53 + 17) % 314) + 3;
    const sy = 24 + ((i * 29 + 7) % 122);
    const twinkle = 175 + Math.round(Math.sin(elapsed * 0.08 + i) * 65);
    fillRect(ctx, rgb(twinkle, twinkle, 235), sx, sy, 1, 1);
  }

  fillRect(ctx, "rgba(10, 14, 24, 0.88)", 16, 26, 288, 118);
  strokeRect(ctx, CREAM, 16, 26, 288, 118, 1);

  drawText(ctx, "CREDITS & COPYRIGHT", 160, 33, CREAM, "center");
  drawLine(ctx, "rgb(82, 92, 112)", 46, 44, 274, 44);

  drawText(ctx, "THE LOST MANUSCRIPT", 160, 50, "rgb(255, 234, 174)", "center");
  drawText(ctx, "CODE & PIXEL ART: ORIGINAL TEAM WORK", 160, 62, "rgb(175, 198, 188)", "center");

  drawText(ctx, "MUSIC ATTRIBUTION (NEWGROUNDS)", 160, 79, CREAM, "center");
  drawText(ctx, '"PORTAL TO THE OTHER SIDE"', 160, 91, "rgb(255, 234, 174)", "center");
  drawText(ctx, "BY NANDINANUBIS FEAT. HATSUNE MIKU", 160, 102, "rgb(175, 198, 188)", "center");
  drawText(ctx, "SOURCE: NEWGROUNDS.COM AUDIO PORTAL", 160, 115, "rgb(156, 176, 182)", "center");
  drawText(ctx, "USED WITH CREDIT - NO AI-GENERATED MUSIC", 160, 127, "rgb(156, 176, 182)", "center");

  return "THANK YOU FOR PLAYING!  (ENTER: CONTINUE)";
}

export function drawStoryOverlay(ctx, scene, elapsed) {
  const length = SCENE_LENGTHS[scene];
  const progress = elapsed / length;
  let text;
  if (scene === "lever_rise") {
    text = drawLeverRise(ctx, elapsed);
  } else if (scene === "ending") {
    text = drawEnding(ctx, elapsed);
  } else if (scene === "credits") {
    text = drawCredits(ctx, elapsed);
  } else if (scene === "intro") {
    text = drawIntro(ctx, elapsed);
  } else {
    text = {
      manhole: "THE GHOSTS PULL YOU UNDER THE STREETS!",
      sewer_flight:
        elapsed < 330
          ? "YOUR FRIEND IS CARRIED INTO THE GHOST PALACE."
          : "THE PALACE DOOR SLAMS SHUT.",
      rescue_preview: "HE IS STILL ALIVE... ABOVE THE LAVA!",
      cage_drop: "THE LEVER LOWERS THE CAGE TO THE SAFE LANDING.",
      station_drop: "DROP TO THE PLATFORM! HOLD SHIFT TO SPRINT!",
      train: "YOU MADE IT! THE DOORS CLOSE BEHIND YOU.",
    }[scene];
  }

  if (scene === "intro" || scene === "ending" || scene === "lever_rise" || scene === "credits") {
    let fade = 0;
    if (elapsed < 18) fade = 1 - elapsed / 18;
    else if (elapsed > length - 18) fade = (elapsed - (length - 18)) / 18;
    if (fade > 0) {
      fillRect(ctx, rgb(6, 9, 16, Math.min(1, fade)), 0, 0, 320, 180);
    }
  }

  fillRect(ctx, "rgb(8, 11, 19)", 0, 0, 320, 20);
  drawLine(ctx, "rgb(52, 62, 78)", 0, 19, 320, 19);
  const bottom = scene === "rescue_preview" || scene === "lever_rise" ? 166 : 152;
  fillRect(ctx, "rgb(8, 11, 19)", 0, bottom, 320, 180 - bottom);
  drawLine(ctx, "rgb(68, 78, 94)", 0, bottom, 320, bottom);
  drawText(ctx, text, 160, bottom + (bottom === 166 ? 3 : 8), CREAM, "center");
  drawText(ctx, "ENTER: SKIP SCENE", 7, 6, "rgb(149, 166, 172)");
  fillRect(ctx, "rgb(42, 50, 64)", 0, 178, 320, 2);
  fillRect(ctx, "rgb(186, 178, 144)", 0, 178, Math.round(320 * progress), 2);
}
