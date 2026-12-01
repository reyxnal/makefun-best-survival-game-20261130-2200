// main.js — Mothlight Vale game loop: input, camera, night danger, and screenshot poses.

import {
  WORLD_WIDTH, WORLD_HEIGHT, createWorld, advanceClock, isNight, rainActive,
  darknessAmount, regrowMushrooms, regrowResin, nearestGatherable, drawWorld,
} from "./world.js";
import { createPlayer, movePlayer, drainHunger, hurtPlayer, drawPlayer } from "./player.js";
import {
  createFireflies, updateFireflies, nearestFirefly, drawFirefly,
  createEmberMothCompanion, updateEmberMothCompanion, drawEmberMothCompanion,
  spawnShadowMoth, updateShadowMoths, shooNearestMoth, drawShadowMoth,
} from "./creatures.js";
import {
  craftLantern, craftFence, craftCampfire, craftSnack, eatSnack,
  craftBandage, useBandage, craftNet,
  burnLanterns, burnCampfires, restByCampfire, drawLantern, drawFence, drawCampfire, drawNet,
} from "./crafting.js";
import { drawHud, drawGameOver } from "./hud.js";
import { playPickupSound, playCraftSound, playBiteSound, playShooSound, playCompanionWarningSound, playEatSound, playDawnSound } from "./audio.js";

const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 720;
const GATHER_DISTANCE = 64;

function createGameState() {
  const world = createWorld();
  const player = createPlayer(world.camp);
  return {
    world,
    player,
    companion: createEmberMothCompanion(player),
    companionWasAlert: false,
    fireflies: createFireflies(26),
    moths: [],
    lanterns: [],
    fences: [],
    campfires: [],
    nets: [],
    particles: [],
    pops: [],
    biteFlash: 0,
    lure: null,
    trail: [],
    trailTimer: 0,
    boonChoice: false,
    message: "Gather before dark!",
    messageUntil: 6,
    elapsed: 0,
    mothSpawnTimer: 0,
    announcedNightDay: 0,
    dawnChimedForDay: 0,
    poseMode: false,
  };
}

let state = createGameState();
const input = { left: false, right: false, up: false, down: false };
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

function setMessage(text, seconds) {
  state.message = text;
  state.messageUntil = state.elapsed + (seconds || 4);
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 120,
      vy: -30 - Math.random() * 70,
      life: 0.7,
      color,
    });
  }
}

function updateParticles(dtSeconds) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dtSeconds;
    particle.y += particle.vy * dtSeconds;
    particle.life -= dtSeconds;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function spawnPop(x, y, text, color) {
  state.pops.push({ x, y, text, color, life: 1.1 });
}

function updatePops(dtSeconds) {
  for (const pop of state.pops) {
    pop.y -= dtSeconds * 34;
    pop.life -= dtSeconds;
  }
  state.pops = state.pops.filter((pop) => pop.life > 0);
}

function gatherNearest() {
  const player = state.player;
  const fly = nearestFirefly(state.fireflies, player, GATHER_DISTANCE);
  if (fly) {
    fly.caught = true;
    player.satchel.firefly += 1;
    spawnParticles(fly.x, fly.y, "#ffe97a", 8);
    spawnPop(fly.x, fly.y - 18, "+1 Firefly", "#ffe97a");
    playPickupSound();
    setMessage("Firefly caught! (" + player.satchel.firefly + " in satchel)");
    return;
  }
  const found = nearestGatherable(state.world, player, GATHER_DISTANCE);
  if (!found) {
    setMessage("Nothing to gather here. Find amber resin, mushrooms, or fireflies.");
    return;
  }
  if (found.kind === "resin") {
    found.target.resin -= 1;
    player.satchel.resin += 1;
    spawnParticles(found.target.x, found.target.y, "#ffb13d", 8);
    spawnPop(found.target.x, found.target.y - 20, "+1 Resin", "#ffb13d");
    setMessage("Resin gathered! (" + player.satchel.resin + " resin)");
  } else {
    found.target.ready = false;
    found.target.regrowAt = state.elapsed + 35;
    player.satchel.mushroom += 1;
    spawnParticles(found.target.x, found.target.y, "#e07a6a", 8);
    spawnPop(found.target.x, found.target.y - 20, "+1 Mushroom", "#ff9d8a");
    setMessage("Mushroom gathered! (" + player.satchel.mushroom + " mushrooms)");
  }
  playPickupSound();
}

function throwFireflyLure() {
  const player = state.player;
  if (player.satchel.firefly < 1) {
    setMessage("No firefly for a lure. Catch one first (E).");
    return;
  }
  player.satchel.firefly -= 1;
  state.lure = {
    x: player.x + player.facingX * 260,
    y: player.y + player.facingY * 260,
    until: state.elapsed + 5,
  };
  spawnPop(state.lure.x, state.lure.y - 16, "LURE!", "#ffe97a");
  playPickupSound();
  setMessage("Firefly lure thrown — moths chase its light instead!");
}

function takeDawnBoon(choice) {
  const player = state.player;
  state.boonChoice = false;
  if (choice === 1) {
    player.satchel.resin += 2;
    spawnPop(player.x, player.y - 30, "+2 Resin", "#ffb13d");
    setMessage("Dawn boon: +2 resin. Build before dark!");
  } else {
    player.hunger = 100;
    player.health = Math.min(100, player.health + 15);
    spawnPop(player.x, player.y - 30, "Hunger restored", "#9ad67a");
    setMessage("Dawn boon: hunger restored. Gather while you are strong!");
  }
  playDawnSound();
}

function feedCompanion() {
  const player = state.player;
  if (player.satchel.snack < 1) {
    setMessage("No snack to share. Cook mushrooms at the campfire (3).");
    return;
  }
  player.satchel.snack -= 1;
  state.companion.fed = true;
  spawnPop(state.companion.x, state.companion.y - 30, "♥ fed!", "#ffb3d9");
  playEatSound();
  setMessage("Your ember-moth glows brighter — it warns you from farther tonight.");
}

function tryShoo() {
  if (state.player.shooCooldown > 0) return;
  state.player.shooCooldown = 0.45;
  const moth = shooNearestMoth(state.moths, state.player);
  if (!moth) return;
  playShooSound();
  if (moth.health <= 0) {
    // A moth shooed away for good drops silk: threat becomes medicine.
    state.player.satchel.silk += 1;
    spawnParticles(moth.x, moth.y, "#d9c8ff", 10);
    spawnPop(moth.x, moth.y - 20, "+1 Moth silk", "#d9c8ff");
    setMessage("Moth silk! Craft a bandage (5).");
  } else {
    setMessage("Shoo! The moth recoils.");
  }
}

function updateGame(dtSeconds) {
  if (state.poseMode) return;
  state.elapsed += dtSeconds;
  const world = state.world;
  const player = state.player;
  if (!player.alive) return;
  advanceClock(world, dtSeconds);
  regrowMushrooms(world, state.elapsed, state.fireflies, dtSeconds);
  regrowResin(world, dtSeconds);
  movePlayer(player, input, dtSeconds, WORLD_WIDTH, WORLD_HEIGHT);
  drainHunger(player, dtSeconds);
  updateFireflies(state.fireflies, state.elapsed);
  const night = isNight(world);
  // At night the keeper's steps leave a fading light trail. Shadow moths
  // follow it, so where you walk is a decision; fences break the trail.
  state.trailTimer -= dtSeconds;
  const moving = input.left || input.right || input.up || input.down;
  if (night && moving && state.trailTimer <= 0) {
    state.trail.push({ x: player.x, y: player.y, life: 4 });
    state.trailTimer = 0.14;
  }
  for (const point of state.trail) point.life -= dtSeconds;
  state.trail = state.trail.filter(function keepTrailPoint(point) {
    if (point.life <= 0) return false;
    for (const fence of state.fences) {
      if (Math.hypot(fence.x - point.x, fence.y - point.y) < 38) return false;
    }
    return true;
  });
  burnLanterns(state.lanterns, dtSeconds, night);
  burnCampfires(state.campfires, dtSeconds);
  restByCampfire(player, state.campfires, dtSeconds);
  if (night) {
    if (state.announcedNightDay !== world.day) {
      state.announcedNightDay = world.day;
      if (rainActive(world)) {
        setMessage("Rain — lanterns dim tonight", 5);
      } else {
        setMessage("Night " + world.day + " — moths hunt faster", 5);
      }
    }
    state.mothSpawnTimer -= dtSeconds;
    // Later nights bring visibly more moths, arriving sooner.
    const wanted = Math.min(3 + world.day * 2, 14);
    if (state.mothSpawnTimer <= 0 && state.moths.length < wanted) {
      state.moths.push(spawnShadowMoth(world, player));
      state.mothSpawnTimer = Math.max(1.1, 3.8 - world.day * 0.45);
    }
  } else if (state.moths.length > 0) {
    state.moths = [];
    if (state.dawnChimedForDay !== world.day) {
      state.dawnChimedForDay = world.day;
      state.companion.fed = false;
      state.boonChoice = true;
      playDawnSound();
      setMessage("Dawn boon! Press 1: +2 resin, or 2: restore hunger.", 9);
    }
  }
  if (state.lure && state.elapsed > state.lure.until) state.lure = null;
  state.moths = updateShadowMoths(state.moths, player, state.lanterns, state.fences, state.campfires, dtSeconds, function onBite() {
    hurtPlayer(player, 7);
    state.biteFlash = 0.35;
    playBiteSound();
    spawnParticles(player.x, player.y, "#ff5147", 6);
    setMessage("A shadow moth bites! Shoo it (Space) or hide behind a fence.");
  }, state.lure, state.trail, state.nets);
  state.fences = state.fences.filter((fence) => fence.health > 0);
  updateEmberMothCompanion(state.companion, player, state.moths, dtSeconds);
  if (state.companion.alert && !state.companionWasAlert) {
    playCompanionWarningSound();
    setMessage("Your ember-moth flutters — shadow moths are near!");
  }
  state.companionWasAlert = state.companion.alert;
  updateParticles(dtSeconds);
  updatePops(dtSeconds);
  state.biteFlash = Math.max(0, state.biteFlash - dtSeconds);
  if (state.elapsed > state.messageUntil) state.message = "";
}

function cameraForPlayer(player) {
  return {
    x: Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, player.x - VIEW_WIDTH / 2)),
    y: Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, player.y - VIEW_HEIGHT / 2)),
  };
}

const shadeCanvas = document.createElement("canvas");
shadeCanvas.width = VIEW_WIDTH;
shadeCanvas.height = VIEW_HEIGHT;
const shadeCtx = shadeCanvas.getContext("2d");

function drawNightShade(camera) {
  const darkness = darknessAmount(state.world);
  if (darkness <= 0) return;
  shadeCtx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  shadeCtx.globalCompositeOperation = "source-over";
  shadeCtx.fillStyle = "rgba(8, 12, 38, " + (0.58 * darkness).toFixed(3) + ")";
  shadeCtx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  shadeCtx.globalCompositeOperation = "destination-out";
  const lights = [{ x: state.player.x, y: state.player.y, radius: 165 }];
  lights.push({ x: state.companion.x, y: state.companion.y, radius: 58 });
  for (const lantern of state.lanterns) {
    // Rain drowns lantern light: its radius more than halves, so resin is
    // better spent on campfire warmth and fences on a rainy night.
    if (lantern.fuel > 0) lights.push({ x: lantern.x, y: lantern.y - 14, radius: rainActive(state.world) ? 105 : 240 });
  }
  for (const campfire of state.campfires) {
    if (campfire.fuel > 0) lights.push({ x: campfire.x, y: campfire.y - 10, radius: 215 });
  }
  for (const fly of state.fireflies) {
    if (!fly.caught) lights.push({ x: fly.x, y: fly.y, radius: 42 });
  }
  for (const light of lights) {
    const gradient = shadeCtx.createRadialGradient(light.x - camera.x, light.y - camera.y, 8, light.x - camera.x, light.y - camera.y, light.radius);
    gradient.addColorStop(0, "rgba(0,0,0,0.95)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    shadeCtx.fillStyle = gradient;
    shadeCtx.beginPath();
    shadeCtx.arc(light.x - camera.x, light.y - camera.y, light.radius, 0, Math.PI * 2);
    shadeCtx.fill();
  }
  ctx.drawImage(shadeCanvas, 0, 0);
}

function drawGatherPrompt(camera) {
  const fly = nearestFirefly(state.fireflies, state.player, GATHER_DISTANCE);
  const found = fly ? { kind: "firefly" } : nearestGatherable(state.world, state.player, GATHER_DISTANCE);
  if (!found) return;
  const label = found.kind === "firefly" ? "Press E: catch firefly" : found.kind === "resin" ? "Press E: gather resin" : "Press E: gather mushroom";
  ctx.fillStyle = "rgba(20,14,8,0.85)";
  ctx.beginPath();
  ctx.roundRect(state.player.x - camera.x - 110, state.player.y - camera.y - 74, 220, 30, 8);
  ctx.fill();
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, state.player.x - camera.x, state.player.y - camera.y - 54);
}

function drawRain() {
  if (!rainActive(state.world)) return;
  ctx.strokeStyle = "rgba(170, 205, 255, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const x = (i * 97 + state.elapsed * 260) % (VIEW_WIDTH + 80) - 40;
    const y = (i * 61 + state.elapsed * 640) % (VIEW_HEIGHT + 60) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
}

function drawBiteFlash() {
  if (state.biteFlash <= 0) return;
  const alpha = Math.min(0.55, state.biteFlash * 1.4);
  const gradient = ctx.createRadialGradient(640, 360, 240, 640, 360, 720);
  gradient.addColorStop(0, "rgba(255,40,30,0)");
  gradient.addColorStop(1, "rgba(255,40,30," + alpha.toFixed(3) + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function drawMothArrows(camera) {
  for (const moth of state.moths) {
    const sx = moth.x - camera.x;
    const sy = moth.y - camera.y;
    if (sx >= 24 && sx <= VIEW_WIDTH - 24 && sy >= 24 && sy <= VIEW_HEIGHT - 24) continue;
    const ax = Math.max(30, Math.min(VIEW_WIDTH - 30, sx));
    const ay = Math.max(30, Math.min(VIEW_HEIGHT - 30, sy));
    const angle = Math.atan2(sy - ay, sx - ax);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = "#ff5147";
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawPops() {
  for (const pop of state.pops) {
    const scale = 1 + Math.max(0, pop.life - 0.7) * 0.9;
    ctx.save();
    ctx.translate(pop.x, pop.y);
    ctx.scale(scale, scale);
    ctx.fillStyle = pop.color;
    ctx.strokeStyle = "rgba(20,14,8,0.8)";
    ctx.lineWidth = 3;
    ctx.font = "bold 17px Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText(pop.text, 0, 0);
    ctx.fillText(pop.text, 0, 0);
    ctx.restore();
  }
}

function drawTrail() {
  for (const point of state.trail) {
    const alpha = Math.min(0.8, point.life * 0.24);
    ctx.fillStyle = "rgba(255, 214, 110, " + alpha.toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(point.x, point.y, 9 + point.life * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 246, 200, " + alpha.toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLure() {
  if (!state.lure) return;
  const pulse = 0.7 + 0.3 * Math.sin(state.elapsed * 8);
  ctx.fillStyle = "rgba(255, 233, 122, " + (0.3 * pulse).toFixed(3) + ")";
  ctx.beginPath();
  ctx.arc(state.lure.x, state.lure.y, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe97a";
  ctx.beginPath();
  ctx.arc(state.lure.x, state.lure.y, 6, 0, Math.PI * 2);
  ctx.fill();
}

function renderGame() {
  const camera = cameraForPlayer(state.player);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawWorld(ctx, state.world, camera, state.elapsed);
  for (const net of state.nets) drawNet(ctx, net);
  for (const fence of state.fences) drawFence(ctx, fence);
  for (const campfire of state.campfires) drawCampfire(ctx, campfire, state.elapsed);
  for (const lantern of state.lanterns) drawLantern(ctx, lantern, state.elapsed);
  for (const fly of state.fireflies) if (!fly.caught) drawFirefly(ctx, fly, state.elapsed);
  drawTrail();
  drawPlayer(ctx, state.player, state.elapsed);
  drawEmberMothCompanion(ctx, state.companion);
  for (const moth of state.moths) drawShadowMoth(ctx, moth);
  drawLure();
  for (const particle of state.particles) {
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPops();
  ctx.restore();
  drawNightShade(camera);
  drawRain();
  drawBiteFlash();
  drawMothArrows(camera);
  if (!state.poseMode) drawGatherPrompt(camera);
  drawHud(ctx, state);
  if (!state.player.alive) drawGameOver(ctx, state);
}

function applyScreenshotPose(poseName) {
  state = createGameState();
  state.poseMode = true;
  state.elapsed = 40;
  const player = state.player;
  const world = state.world;
  const camp = world.camp;
  player.health = 86;
  player.hunger = 64;
  player.satchel = { resin: 4, mushroom: 3, firefly: 2, snack: 1, silk: 3, bandage: 1 };
  function placeCompanion(x, y, alert, fed) {
    state.companion = {
      x, y,
      wingPhase: 1.2,
      alert: !!alert,
      fed: !!fed,
      nearestMothDistance: alert ? 160 : Infinity,
    };
  }
  function campStructures() {
    state.lanterns = [{ x: camp.x + 100, y: camp.y - 58, fuel: 82 }];
    state.campfires = [{ x: camp.x - 100, y: camp.y + 62, fuel: 88 }];
    state.fences = [
      { x: camp.x - 185, y: camp.y + 15, health: 90 },
      { x: camp.x + 190, y: camp.y - 45, health: 90 },
      { x: camp.x + 190, y: camp.y + 100, health: 90 },
      { x: camp.x - 25, y: camp.y + 170, health: 90 },
      { x: camp.x - 190, y: camp.y + 115, health: 90 },
    ];
  }
  function mothAt(x, y, wingPhase, trappedFor) {
    return { x, y, wingPhase, health: 2, biteCooldown: 0, trappedFor: trappedFor || 0, netCooldown: 0, speed: 100 };
  }
  if (poseName === "shot-cover") {
    // Night at camp: a bite lands as the keeper shoos a moth off, while
    // another moth hangs trapped in the silk net by the fence line.
    world.timeOfDay = 0.78;
    world.day = 2;
    world.nightsSurvived = 1;
    player.x = camp.x - 30;
    player.y = camp.y - 10;
    player.health = 72;
    player.hunger = 55;
    campStructures();
    state.nets = [{ x: camp.x + 255, y: camp.y - 40, radius: 96 }];
    state.moths = [
      mothAt(camp.x + 255, camp.y - 48, 1, 2.4),
      mothAt(player.x + 102, player.y - 58, 4, 0),
      mothAt(camp.x - 248, camp.y + 5, 3, 0),
      mothAt(camp.x + 35, camp.y + 232, 2, 0),
    ];
    state.moths[1].health = 1;
    state.biteFlash = 0.32;
    state.particles = [
      { x: player.x + 84, y: player.y - 48, vx: 40, vy: -30, life: 0.6, color: "#ffe97a" },
      { x: player.x + 110, y: player.y - 64, vx: 60, vy: -50, life: 0.6, color: "#ffffff" },
      { x: player.x + 70, y: player.y - 30, vx: 20, vy: -60, life: 0.6, color: "#ff5147" },
    ];
    state.pops = [{ x: player.x + 104, y: player.y - 88, text: "SHOO!", color: "#ffe97a", life: 0.95 }];
    placeCompanion(player.x - 52, player.y - 52, true, true);
    state.message = "Hold the fence line!";
  } else if (poseName === "shot-day") {
    // Morning in the northwest forest, far from camp: resin gathering
    // among resin pines and mushroom patches, pickup pop mid-flight.
    world.timeOfDay = 0.3;
    world.day = 3;
    world.nightsSurvived = 2;
    player.x = 350;
    player.y = 400;
    player.satchel = { resin: 3, mushroom: 3, firefly: 2, snack: 1, silk: 2, bandage: 1 };
    state.lanterns = [];
    state.campfires = [];
    state.fences = [];
    state.nets = [];
    state.moths = [];
    state.particles = [
      { x: 365, y: 382, vx: 30, vy: -40, life: 0.6, color: "#ffb13d" },
      { x: 352, y: 374, vx: -20, vy: -55, life: 0.6, color: "#ffe3a1" },
      { x: 378, y: 388, vx: 50, vy: -25, life: 0.6, color: "#ffb13d" },
    ];
    state.pops = [{ x: 365, y: 338, text: "+1 Resin", color: "#ffb13d", life: 0.95 }];
    placeCompanion(player.x - 46, player.y - 44, false, false);
    state.message = "Gather resin before dark.";
  } else if (poseName === "shot-night") {
    // Dusk at the pond on the vale's east side: exploration away from
    // camp, a lantern on the shore, and the net holding a moth fast.
    world.timeOfDay = 0.57;
    world.day = 4;
    world.nightsSurvived = 3;
    player.x = 1760;
    player.y = 1000;
    player.health = 64;
    player.hunger = 42;
    state.lanterns = [{ x: 1680, y: 928, fuel: 76 }];
    state.campfires = [];
    state.fences = [];
    state.nets = [{ x: 1620, y: 1085, radius: 96 }];
    state.moths = [
      mothAt(1620, 1077, 2, 2.6),
      mothAt(1495, 895, 4, 0),
      mothAt(1855, 815, 0, 0),
    ];
    state.trail = [
      { x: 1728, y: 1024, life: 3.4 },
      { x: 1696, y: 1046, life: 2.9 },
      { x: 1664, y: 1062, life: 2.4 },
    ];
    state.pops = [{ x: 1620, y: 990, text: "TRAPPED!", color: "#d9c8ff", life: 0.9 }];
    placeCompanion(player.x - 50, player.y - 50, true, false);
    state.message = "Dusk at the pond — net set.";
  } else if (poseName === "shot-dawn") {
    // Dawn at camp's southeast fence line: rebuilding after the night,
    // a fresh fence just placed and the dawn boon waiting.
    world.timeOfDay = 0.05;
    world.day = 4;
    world.nightsSurvived = 3;
    player.x = camp.x + 105;
    player.y = camp.y + 195;
    player.health = 74;
    player.hunger = 88;
    player.satchel = { resin: 5, mushroom: 4, firefly: 3, snack: 2, silk: 3, bandage: 1 };
    campStructures();
    state.fences.push({ x: camp.x + 175, y: camp.y + 205, health: 100 });
    state.nets = [{ x: camp.x + 255, y: camp.y - 40, radius: 96 }];
    state.moths = [];
    state.particles = [
      { x: camp.x + 175, y: camp.y + 188, vx: 25, vy: -45, life: 0.6, color: "#ffe3a1" },
      { x: camp.x + 162, y: camp.y + 196, vx: -30, vy: -35, life: 0.6, color: "#9ad67a" },
    ];
    state.pops = [{ x: camp.x + 175, y: camp.y + 158, text: "Fence built!", color: "#ffe3a1", life: 0.9 }];
    state.boonChoice = true;
    placeCompanion(player.x - 48, player.y - 46, false, false);
    state.message = "Dawn boon: press 1 or 2.";
  }
}

const poseName = window.location.hash.replace("#", "");
if (poseName.indexOf("shot-") === 0) applyScreenshotPose(poseName);

window.addEventListener("keydown", function onKeyDown(event) {
  const key = event.key.toLowerCase();
  if (key === "a" || key === "arrowleft") input.left = true;
  if (key === "d" || key === "arrowright") input.right = true;
  if (key === "w" || key === "arrowup") input.up = true;
  if (key === "s" || key === "arrowdown") input.down = true;
  if (state.boonChoice && (key === "1" || key === "2")) {
    takeDawnBoon(key === "1" ? 1 : 2);
    return;
  }
  if (state.poseMode) return;
  if (key === "e") gatherNearest();
  if (key === "1") { setMessage(craftLantern(state.player, state.lanterns)); playCraftSound(); }
  if (key === "2") { setMessage(craftFence(state.player, state.fences)); playCraftSound(); }
  if (key === "4") { setMessage(craftCampfire(state.player, state.campfires, state.world.camp)); playCraftSound(); }
  if (key === "3") { setMessage(craftSnack(state.player, state.campfires)); playCraftSound(); }
  if (key === "5") { setMessage(craftBandage(state.player)); playCraftSound(); }
  if (key === "6") { setMessage(craftNet(state.player, state.nets)); playCraftSound(); }
  if (key === "b") { setMessage(useBandage(state.player)); playEatSound(); }
  if (key === "f") { setMessage(eatSnack(state.player)); playEatSound(); }
  if (key === "g") throwFireflyLure();
  if (key === "h") feedCompanion();
  if (key === " ") { event.preventDefault(); tryShoo(); }
  if (key === "r" && !state.player.alive) state = createGameState();
});

window.addEventListener("keyup", function onKeyUp(event) {
  const key = event.key.toLowerCase();
  if (key === "a" || key === "arrowleft") input.left = false;
  if (key === "d" || key === "arrowright") input.right = false;
  if (key === "w" || key === "arrowup") input.up = false;
  if (key === "s" || key === "arrowdown") input.down = false;
});

canvas.addEventListener("click", function onCanvasClick() {
  if (!state.poseMode) gatherNearest();
});

let lastTimestamp = performance.now();
function gameLoop(timestamp) {
  const dtSeconds = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  updateGame(dtSeconds);
  renderGame();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
