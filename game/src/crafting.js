// crafting.js — turning gathered things into lanterns, thorn fences, and snacks.

export const RECIPES = {
  lantern: { resin: 2, firefly: 1 },
  fence: { resin: 2 },
  campfire: { resin: 3 },
  snack: { mushroom: 2 },
  bandage: { silk: 2 },
  net: { silk: 3 },
};

export const NET_RADIUS = 96;

export function canCraft(satchel, recipeName) {
  const recipe = RECIPES[recipeName];
  for (const item of Object.keys(recipe)) {
    if ((satchel[item] || 0) < recipe[item]) return false;
  }
  return true;
}

export function craftLantern(player, lanterns) {
  if (!canCraft(player.satchel, "lantern")) return "Need 2 resin + 1 firefly for a lantern";
  player.satchel.resin -= 2;
  player.satchel.firefly -= 1;
  lanterns.push({
    x: player.x + player.facingX * 46,
    y: player.y + player.facingY * 46,
    fuel: 100,
  });
  return "Lantern built! Its light pushes back the dark — and draws moths.";
}

export function craftFence(player, fences) {
  if (!canCraft(player.satchel, "fence")) return "Need 2 resin for a thorn fence";
  player.satchel.resin -= 2;
  fences.push({
    x: player.x + player.facingX * 52,
    y: player.y + player.facingY * 52,
    health: 100,
  });
  return "Thorn fence built! Moths cannot pass it.";
}

export function nearestLitCampfire(campfires, player, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const campfire of campfires) {
    if (campfire.fuel <= 0) continue;
    const distance = Math.hypot(campfire.x - player.x, campfire.y - player.y);
    if (distance < bestDistance) {
      best = campfire;
      bestDistance = distance;
    }
  }
  return best;
}

export function craftCampfire(player, campfires, camp) {
  const existing = campfires[0];
  if (existing) {
    const distance = Math.hypot(existing.x - player.x, existing.y - player.y);
    if (distance > 110) return "Your hearth waits at camp. Return there to stoke it.";
    if (player.satchel.resin < 1) return "Need 1 resin to stoke the campfire";
    player.satchel.resin -= 1;
    existing.fuel = Math.min(100, existing.fuel + 42);
    return "Campfire stoked. Its warmth keeps moths back.";
  }
  if (Math.hypot(camp.x - player.x, camp.y - player.y) > 200) {
    return "Build your campfire hearth at the camp clearing";
  }
  if (!canCraft(player.satchel, "campfire")) return "Need 3 resin for a campfire hearth";
  player.satchel.resin -= 3;
  campfires.push({ x: camp.x - 82, y: camp.y + 72, fuel: 100 });
  return "Campfire built! Cook snacks here and rest in its warmth.";
}

export function craftSnack(player, campfires) {
  if (!canCraft(player.satchel, "snack")) return "Need 2 mushrooms to cook a snack";
  if (!nearestLitCampfire(campfires, player, 110)) {
    return "Cook at your campfire: build one with 4, then stand by the fire";
  }
  player.satchel.mushroom -= 2;
  player.satchel.snack += 1;
  return "Mushrooms cooked at the fire. Press F to eat.";
}

export function craftBandage(player) {
  if (!canCraft(player.satchel, "bandage")) return "Need 2 moth silk for a bandage — shoo moths twice";
  player.satchel.silk -= 2;
  player.satchel.bandage += 1;
  return "Bandage woven from moth silk. Press B to heal.";
}

export function craftNet(player, nets) {
  if (!canCraft(player.satchel, "net")) return "Need 3 moth silk for a moth net — shoo moths for silk";
  player.satchel.silk -= 3;
  nets.push({
    x: player.x + player.facingX * 72,
    y: player.y + player.facingY * 72,
    radius: NET_RADIUS,
  });
  return "Moth net strung! Moths that touch it are trapped for a few seconds.";
}

export function useBandage(player) {
  if (player.satchel.bandage <= 0) return "No bandage. Shoo moths for silk, then craft one (5).";
  if (player.health >= 100) return "Health is full — save the bandage.";
  player.satchel.bandage -= 1;
  player.health = Math.min(100, player.health + 35);
  return "Bandage applied. Health restored.";
}

export function eatSnack(player) {
  if (player.satchel.snack <= 0) return "No cooked snack. Cook 2 mushrooms at the campfire (3).";
  player.satchel.snack -= 1;
  player.hunger = Math.min(100, player.hunger + 55);
  player.health = Math.min(100, player.health + 10);
  return "Warm and filling. Hunger eased.";
}

export function burnLanterns(lanterns, dtSeconds, night) {
  for (const lantern of lanterns) {
    if (night && lantern.fuel > 0) lantern.fuel = Math.max(0, lantern.fuel - dtSeconds * 0.55);
  }
}

export function burnCampfires(campfires, dtSeconds) {
  for (const campfire of campfires) {
    if (campfire.fuel > 0) campfire.fuel = Math.max(0, campfire.fuel - dtSeconds * 0.28);
  }
}

export function restByCampfire(player, campfires, dtSeconds) {
  const fire = nearestLitCampfire(campfires, player, 120);
  if (fire && player.hunger > 15) {
    player.health = Math.min(100, player.health + dtSeconds * 1.7);
    return true;
  }
  return false;
}

export function drawCampfire(ctx, campfire, nowSeconds) {
  ctx.save();
  ctx.translate(campfire.x, campfire.y);
  ctx.scale(1.55, 1.55);
  ctx.translate(-campfire.x, -campfire.y);
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath();
  ctx.ellipse(campfire.x, campfire.y + 16, 42, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#77776f";
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(campfire.x + Math.cos(angle) * 30, campfire.y + Math.sin(angle) * 15, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#5b3520";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(campfire.x - 22, campfire.y + 8);
  ctx.lineTo(campfire.x + 22, campfire.y - 2);
  ctx.moveTo(campfire.x - 20, campfire.y - 2);
  ctx.lineTo(campfire.x + 20, campfire.y + 8);
  ctx.stroke();
  if (campfire.fuel > 0) {
    const flicker = Math.sin(nowSeconds * 9 + campfire.x) * 3;
    ctx.fillStyle = "rgba(255, 150, 55, 0.18)";
    ctx.beginPath();
    ctx.arc(campfire.x, campfire.y - 8, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff7b33";
    ctx.beginPath();
    ctx.ellipse(campfire.x, campfire.y - 13, 17, 25 + flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffc94d";
    ctx.beginPath();
    ctx.ellipse(campfire.x + flicker * 0.4, campfire.y - 10, 9, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawLantern(ctx, lantern, nowSeconds) {
  ctx.save();
  ctx.translate(lantern.x, lantern.y);
  ctx.scale(1.6, 1.6);
  ctx.translate(-lantern.x, -lantern.y);
  ctx.fillStyle = "#4a3520";
  ctx.fillRect(lantern.x - 3, lantern.y - 6, 6, 26);
  const flicker = lantern.fuel > 0 ? 0.85 + 0.15 * Math.sin(nowSeconds * 7 + lantern.x) : 0;
  if (lantern.fuel > 0) {
    ctx.fillStyle = "rgba(255, 190, 80, " + (0.16 * flicker).toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(lantern.x, lantern.y - 14, 120, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lantern.fuel > 0 ? "#ffcf5e" : "#6b6b6b";
  ctx.fillRect(lantern.x - 8, lantern.y - 24, 16, 18);
  ctx.fillStyle = "#3a2c1c";
  ctx.fillRect(lantern.x - 10, lantern.y - 28, 20, 5);
  ctx.restore();
}

export function drawFence(ctx, fence) {
  ctx.save();
  ctx.translate(fence.x, fence.y);
  ctx.scale(1.5, 1.5);
  ctx.translate(-fence.x, -fence.y);
  ctx.strokeStyle = "#4d3820";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fence.x - 26, fence.y + 12);
  ctx.lineTo(fence.x + 26, fence.y + 12);
  ctx.stroke();
  ctx.fillStyle = "#6b4a26";
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(fence.x + i * 11 - 4, fence.y + 14);
    ctx.lineTo(fence.x + i * 11, fence.y - 16);
    ctx.lineTo(fence.x + i * 11 + 4, fence.y + 14);
    ctx.fill();
  }
  ctx.strokeStyle = "#2a7a4e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fence.x - 24, fence.y + 4);
  ctx.quadraticCurveTo(fence.x, fence.y - 8, fence.x + 24, fence.y + 4);
  ctx.stroke();
  ctx.restore();
}

export function drawNet(ctx, net) {
  // A silk web strung between two posts: rings and spokes a moth can be
  // seen caught in, large enough to read at contact-sheet size.
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(net.x, net.y + net.radius * 0.42, net.radius * 0.92, net.radius * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5b4128";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(net.x - net.radius, net.y + net.radius * 0.5);
  ctx.lineTo(net.x - net.radius, net.y - net.radius * 0.72);
  ctx.moveTo(net.x + net.radius, net.y + net.radius * 0.5);
  ctx.lineTo(net.x + net.radius, net.y - net.radius * 0.72);
  ctx.stroke();
  ctx.strokeStyle = "rgba(233, 224, 255, 0.92)";
  ctx.lineWidth = 3;
  for (let ring = 1; ring <= 3; ring++) {
    ctx.beginPath();
    ctx.ellipse(net.x, net.y - net.radius * 0.1, net.radius * ring * 0.3, net.radius * ring * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  for (let spoke = 0; spoke < 8; spoke++) {
    const angle = (spoke / 8) * Math.PI * 2;
    ctx.moveTo(net.x, net.y - net.radius * 0.1);
    ctx.lineTo(net.x + Math.cos(angle) * net.radius * 0.95, net.y - net.radius * 0.1 + Math.sin(angle) * net.radius * 0.76);
  }
  ctx.stroke();
}
