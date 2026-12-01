// creatures.js — fireflies that light the dark and shadow moths that hunt the light.

import { makeSeededRandom } from "./world.js";

export function createFireflies(count) {
  const random = makeSeededRandom(777);
  const flies = [];
  for (let i = 0; i < count; i++) {
    flies.push({
      x: 120 + random() * 1960,
      y: 120 + random() * 1160,
      phase: random() * Math.PI * 2,
      caught: false,
    });
  }
  return flies;
}

export function updateFireflies(flies, nowSeconds) {
  for (const fly of flies) {
    if (fly.caught) continue;
    fly.x += Math.sin(nowSeconds * 0.7 + fly.phase) * 0.35;
    fly.y += Math.cos(nowSeconds * 0.9 + fly.phase * 1.7) * 0.3;
  }
}

export function nearestFirefly(flies, player, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const fly of flies) {
    if (fly.caught) continue;
    const d = Math.hypot(fly.x - player.x, fly.y - player.y);
    if (d < bestDistance) { best = fly; bestDistance = d; }
  }
  return best;
}

export function drawFirefly(ctx, fly, nowSeconds) {
  const glow = 0.65 + 0.35 * Math.sin(nowSeconds * 3 + fly.phase);
  ctx.fillStyle = "rgba(255, 230, 130, " + (0.25 * glow).toFixed(3) + ")";
  ctx.beginPath();
  ctx.arc(fly.x, fly.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe97a";
  ctx.beginPath();
  ctx.arc(fly.x, fly.y, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

export function createEmberMothCompanion(player) {
  return {
    x: player.x - 42,
    y: player.y - 34,
    wingPhase: 0,
    alert: false,
    fed: false,
    nearestMothDistance: Infinity,
  };
}

export function updateEmberMothCompanion(companion, player, moths, dtSeconds) {
  let nearestDistance = Infinity;
  for (const moth of moths) {
    nearestDistance = Math.min(nearestDistance, Math.hypot(moth.x - player.x, moth.y - player.y));
  }
  companion.nearestMothDistance = nearestDistance;
  // A companion fed a snack glows brighter and warns from much farther away.
  companion.alert = nearestDistance < (companion.fed ? 480 : 300);
  companion.wingPhase += dtSeconds * (companion.alert ? 30 : 12);
  const flutterRadius = companion.alert ? 30 : 12;
  const targetX = player.x - player.facingX * 42 + Math.sin(companion.wingPhase * 0.35) * flutterRadius;
  const targetY = player.y - 38 + Math.cos(companion.wingPhase * 0.5) * (companion.alert ? 16 : 7);
  const followRate = Math.min(1, dtSeconds * (companion.alert ? 7 : 4));
  companion.x += (targetX - companion.x) * followRate;
  companion.y += (targetY - companion.y) * followRate;
}

export function drawEmberMothCompanion(ctx, companion) {
  const flap = Math.sin(companion.wingPhase) * 0.55;
  ctx.fillStyle = "rgba(255, 170, 70, 0.22)";
  ctx.beginPath();
  ctx.arc(companion.x, companion.y, companion.alert ? 34 : 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff9d45";
  ctx.beginPath();
  ctx.ellipse(companion.x - 13, companion.y - 3 - flap * 5, 15, 8, -0.45 - flap * 0.25, 0, Math.PI * 2);
  ctx.ellipse(companion.x + 13, companion.y - 3 - flap * 5, 15, 8, 0.45 + flap * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a3b16";
  ctx.beginPath();
  ctx.ellipse(companion.x, companion.y, 6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe2a8";
  ctx.beginPath();
  ctx.arc(companion.x - 2.5, companion.y - 7, 1.8, 0, Math.PI * 2);
  ctx.arc(companion.x + 2.5, companion.y - 7, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = companion.alert ? "#ffd166" : "#ffcf9e";
  ctx.font = "bold 10px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(companion.alert ? "EMBER-MOTH !" : "EMBER-MOTH", companion.x, companion.y - 24);
}

export function spawnShadowMoth(world, player) {
  const angle = Math.random() * Math.PI * 2;
  const distance = 560 + Math.random() * 160;
  return {
    x: Math.max(30, Math.min(2170, player.x + Math.cos(angle) * distance)),
    y: Math.max(30, Math.min(1370, player.y + Math.sin(angle) * distance)),
    wingPhase: Math.random() * Math.PI * 2,
    health: 2,
    biteCooldown: 0,
    speed: 74 + world.day * 6,
  };
}

export function updateShadowMoths(moths, player, lanterns, fences, campfires, dtSeconds, onBite, lure, trail) {
  for (const moth of moths) {
    moth.wingPhase += dtSeconds * 14;
    moth.biteCooldown = Math.max(0, moth.biteCooldown - dtSeconds);
    let targetX = player.x;
    let targetY = player.y;
    let brightest = 0;
    for (const lantern of lanterns) {
      if (lantern.fuel <= 0) continue;
      const d = Math.hypot(lantern.x - moth.x, lantern.y - moth.y);
      if (d < 620 && lantern.fuel > brightest) {
        brightest = lantern.fuel;
        targetX = lantern.x;
        targetY = lantern.y;
      }
    }
    if (lure) {
      // A thrown firefly lure outshines everything for a few seconds.
      targetX = lure.x;
      targetY = lure.y;
    } else if (trail && trail.length > 0) {
      // Otherwise moths follow the keeper's fading light trail: the
      // nearest glowing step pulls them along the path walked.
      let bestTrailDistance = 520;
      for (const point of trail) {
        const d = Math.hypot(point.x - moth.x, point.y - moth.y);
        if (d < bestTrailDistance) {
          bestTrailDistance = d;
          targetX = point.x;
          targetY = point.y;
        }
      }
    }
    const dx = targetX - moth.x;
    const dy = targetY - moth.y;
    const length = Math.hypot(dx, dy) || 1;
    let nextX = moth.x + (dx / length) * moth.speed * dtSeconds;
    let nextY = moth.y + (dy / length) * moth.speed * dtSeconds;
    for (const fence of fences) {
      if (Math.hypot(fence.x - nextX, fence.y - nextY) < 34) {
        nextX = moth.x;
        nextY = moth.y;
        fence.health -= dtSeconds * 4;
      }
    }
    for (const campfire of campfires) {
      if (campfire.fuel <= 0) continue;
      const warmthDistance = Math.hypot(campfire.x - nextX, campfire.y - nextY);
      if (warmthDistance < 104) {
        const pushX = (moth.x - campfire.x) / (warmthDistance || 1);
        const pushY = (moth.y - campfire.y) / (warmthDistance || 1);
        nextX = moth.x + pushX * moth.speed * dtSeconds * 0.45;
        nextY = moth.y + pushY * moth.speed * dtSeconds * 0.45;
      }
    }
    moth.x = nextX;
    moth.y = nextY;
    const playerDistance = Math.hypot(player.x - moth.x, player.y - moth.y);
    if (playerDistance < 30 && moth.biteCooldown <= 0) {
      moth.biteCooldown = 1.1;
      onBite(moth);
    }
  }
  return moths.filter((moth) => moth.health > 0);
}

export function shooNearestMoth(moths, player) {
  let best = null;
  let bestDistance = 120;
  for (const moth of moths) {
    const d = Math.hypot(moth.x - player.x, moth.y - player.y);
    if (d < bestDistance) { best = moth; bestDistance = d; }
  }
  if (best) {
    best.health -= 1;
    best.x += (best.x - player.x) * 0.6;
    best.y += (best.y - player.y) * 0.6;
    return true;
  }
  return false;
}

export function drawShadowMoth(ctx, moth) {
  const flap = Math.sin(moth.wingPhase) * 0.5;
  // Render 20% larger so the threat reads clearly at contact-sheet size.
  ctx.save();
  ctx.translate(moth.x, moth.y);
  ctx.scale(1.2, 1.2);
  ctx.translate(-moth.x, -moth.y);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(moth.x, moth.y + 16, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#241d33";
  ctx.beginPath();
  ctx.ellipse(moth.x - 22, moth.y - 6 - flap * 8, 24, 12, -0.5 - flap * 0.3, 0, Math.PI * 2);
  ctx.ellipse(moth.x + 22, moth.y - 6 - flap * 8, 24, 12, 0.5 + flap * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5a4a7d";
  ctx.beginPath();
  ctx.ellipse(moth.x, moth.y, 12, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff5147";
  ctx.beginPath();
  ctx.arc(moth.x - 4.5, moth.y - 11, 3.2, 0, Math.PI * 2);
  ctx.arc(moth.x + 4.5, moth.y - 11, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffb3ad";
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SHADOW MOTH", moth.x, moth.y - 34);
  ctx.restore();
}
