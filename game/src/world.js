// world.js — the vale itself: terrain, trees, gatherable things, and the day-night clock.

export const WORLD_WIDTH = 2200;
export const WORLD_HEIGHT = 1400;
export const DAY_LENGTH_SECONDS = 150;

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createWorld() {
  const random = makeSeededRandom(20261130);
  const trees = [];
  const mushrooms = [];
  const grassTufts = [];
  const stones = [];
  for (let i = 0; i < 90; i++) {
    trees.push({
      x: 80 + random() * (WORLD_WIDTH - 160),
      y: 80 + random() * (WORLD_HEIGHT - 160),
      size: 34 + random() * 30,
      resin: 1 + Math.floor(random() * 3),
      sway: random() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 46; i++) {
    mushrooms.push({
      x: 60 + random() * (WORLD_WIDTH - 120),
      y: 60 + random() * (WORLD_HEIGHT - 120),
      ready: true,
      regrowAt: 0,
    });
  }
  for (let i = 0; i < 240; i++) {
    grassTufts.push({ x: random() * WORLD_WIDTH, y: random() * WORLD_HEIGHT, lean: random() * 6 - 3 });
  }
  for (let i = 0; i < 40; i++) {
    stones.push({ x: random() * WORLD_WIDTH, y: random() * WORLD_HEIGHT, size: 6 + random() * 12 });
  }
  return {
    trees,
    mushrooms,
    grassTufts,
    stones,
    pond: { x: 1560, y: 980, radiusX: 230, radiusY: 130 },
    camp: { x: 1100, y: 700 },
    timeOfDay: 0.32,
    day: 1,
    nightsSurvived: 0,
    wasNight: false,
  };
}

export function advanceClock(world, dtSeconds) {
  world.timeOfDay += dtSeconds / DAY_LENGTH_SECONDS;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    world.day += 1;
  }
  const night = isNight(world);
  if (world.wasNight && !night) world.nightsSurvived += 1;
  world.wasNight = night;
}

export function isNight(world) {
  return world.timeOfDay > 0.62 || world.timeOfDay < 0.08;
}

export function darknessAmount(world) {
  const t = world.timeOfDay;
  if (t < 0.5) return 0;
  if (t < 0.62) return (t - 0.5) / 0.12;
  if (t < 0.94) return 1;
  return 1 - (t - 0.94) / 0.14;
}

export function clockLabel(world) {
  const t = world.timeOfDay;
  if (t < 0.08) return "Dawn";
  if (t < 0.42) return "Day";
  if (t < 0.62) return "Dusk";
  if (t < 0.94) return "Night";
  return "Deep night";
}

export function regrowMushrooms(world, nowSeconds) {
  for (const mushroom of world.mushrooms) {
    if (!mushroom.ready && nowSeconds >= mushroom.regrowAt) mushroom.ready = true;
  }
}

export function regrowResin(world, dtSeconds) {
  for (const tree of world.trees) {
    if (tree.resin < 3 && Math.random() < dtSeconds * 0.004) tree.resin += 1;
  }
}

export function nearestGatherable(world, player, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const tree of world.trees) {
    if (tree.resin <= 0) continue;
    const d = Math.hypot(tree.x - player.x, tree.y - player.y);
    if (d < bestDistance) { best = { kind: "resin", target: tree }; bestDistance = d; }
  }
  for (const mushroom of world.mushrooms) {
    if (!mushroom.ready) continue;
    const d = Math.hypot(mushroom.x - player.x, mushroom.y - player.y);
    if (d < bestDistance) { best = { kind: "mushroom", target: mushroom }; bestDistance = d; }
  }
  return best;
}

export function drawWorld(ctx, world, camera, nowSeconds) {
  ctx.fillStyle = "#3f6b3a";
  ctx.fillRect(camera.x, camera.y, 1280, 720);
  ctx.fillStyle = "#487a41";
  for (let i = 0; i < 14; i++) {
    const px = camera.x + ((i * 331) % 1400) - 60;
    const py = camera.y + ((i * 197) % 800) - 40;
    ctx.beginPath();
    ctx.ellipse(px, py, 190, 90, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPond(ctx, world.pond);
  drawCampClearing(ctx, world.camp);
  for (const stone of world.stones) {
    ctx.fillStyle = "#8d8d84";
    ctx.beginPath();
    ctx.ellipse(stone.x, stone.y, stone.size, stone.size * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#5da24e";
  ctx.lineWidth = 2;
  for (const tuft of world.grassTufts) {
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + tuft.lean, tuft.y - 9);
    ctx.moveTo(tuft.x + 3, tuft.y);
    ctx.lineTo(tuft.x + 3 + tuft.lean, tuft.y - 7);
    ctx.stroke();
  }
  for (const mushroom of world.mushrooms) {
    if (mushroom.ready) drawMushroom(ctx, mushroom);
  }
  for (const tree of world.trees) drawTree(ctx, tree, nowSeconds);
}

function drawPond(ctx, pond) {
  ctx.fillStyle = "#3d7ea6";
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.radiusX, pond.radiusY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5aa3c9";
  ctx.beginPath();
  ctx.ellipse(pond.x - 40, pond.y - 20, pond.radiusX * 0.55, pond.radiusY * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCampClearing(ctx, camp) {
  ctx.fillStyle = "#8a6f47";
  ctx.beginPath();
  ctx.ellipse(camp.x, camp.y, 150, 100, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#77603c";
  ctx.beginPath();
  ctx.ellipse(camp.x, camp.y, 110, 72, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMushroom(ctx, mushroom) {
  ctx.fillStyle = "#f2e3c2";
  ctx.fillRect(mushroom.x - 3, mushroom.y - 2, 6, 8);
  ctx.fillStyle = "#c94f43";
  ctx.beginPath();
  ctx.ellipse(mushroom.x, mushroom.y - 3, 10, 7, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(mushroom.x - 3, mushroom.y - 6, 2, 0, Math.PI * 2);
  ctx.arc(mushroom.x + 3, mushroom.y - 4, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, tree, nowSeconds) {
  const sway = Math.sin(nowSeconds * 0.8 + tree.sway) * 2;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(tree.x + 8, tree.y + tree.size * 0.55, tree.size * 0.8, tree.size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b4128";
  ctx.fillRect(tree.x - 5, tree.y + tree.size * 0.2, 10, tree.size * 0.55);
  ctx.fillStyle = "#1f5c3d";
  ctx.beginPath();
  ctx.arc(tree.x + sway, tree.y - tree.size * 0.15, tree.size * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a7a4e";
  ctx.beginPath();
  ctx.arc(tree.x - tree.size * 0.3 + sway, tree.y - tree.size * 0.35, tree.size * 0.45, 0, Math.PI * 2);
  ctx.arc(tree.x + tree.size * 0.32 + sway, tree.y - tree.size * 0.3, tree.size * 0.42, 0, Math.PI * 2);
  ctx.fill();
  if (tree.resin > 0) {
    ctx.fillStyle = "#ffb13d";
    ctx.beginPath();
    ctx.arc(tree.x + 7, tree.y + tree.size * 0.35, 5, 0, Math.PI * 2);
    ctx.arc(tree.x - 6, tree.y + tree.size * 0.45, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe3a1";
    ctx.beginPath();
    ctx.arc(tree.x + 5, tree.y + tree.size * 0.32, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
