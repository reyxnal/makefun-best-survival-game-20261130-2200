// main.js — Mothlight Vale game loop: input, camera, night danger, and screenshot poses.

import {
  WORLD_WIDTH, WORLD_HEIGHT, createWorld, advanceClock, isNight,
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
  burnLanterns, burnCampfires, restByCampfire, drawLantern, drawFence, drawCampfire,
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
    particles: [],
    message: "Gather resin, build a campfire, and cook before dark!",
    messageUntil: 6,
    objective: "Goal: survive the nights. Your ember-moth warns of moths.",
    elapsed: 0,
    mothSpawnTimer: 0,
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

function gatherNearest() {
  const player = state.player;
  const fly = nearestFirefly(state.fireflies, player, GATHER_DISTANCE);
  if (fly) {
    fly.caught = true;
    player.satchel.firefly += 1;
    spawnParticles(fly.x, fly.y, "#ffe97a", 8);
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
    setMessage("Resin gathered! (" + player.satchel.resin + " resin)");
  } else {
    found.target.ready = false;
    found.target.regrowAt = state.elapsed + 35;
    player.satchel.mushroom += 1;
    spawnParticles(found.target.x, found.target.y, "#e07a6a", 8);
    setMessage("Mushroom gathered! (" + player.satchel.mushroom + " mushrooms)");
  }
  playPickupSound();
}

function tryShoo() {
  if (state.player.shooCooldown > 0) return;
  state.player.shooCooldown = 0.45;
  if (shooNearestMoth(state.moths, state.player)) {
    playShooSound();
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
  regrowMushrooms(world, state.elapsed);
  regrowResin(world, dtSeconds);
  movePlayer(player, input, dtSeconds, WORLD_WIDTH, WORLD_HEIGHT);
  drainHunger(player, dtSeconds);
  updateFireflies(state.fireflies, state.elapsed);
  const night = isNight(world);
  burnLanterns(state.lanterns, dtSeconds, night);
  burnCampfires(state.campfires, dtSeconds);
  restByCampfire(player, state.campfires, dtSeconds);
  if (night) {
    state.mothSpawnTimer -= dtSeconds;
    const wanted = Math.min(3 + world.day, 9);
    if (state.mothSpawnTimer <= 0 && state.moths.length < wanted) {
      state.moths.push(spawnShadowMoth(world, player));
      state.mothSpawnTimer = 3.5;
    }
  } else if (state.moths.length > 0) {
    state.moths = [];
    if (state.dawnChimedForDay !== world.day) {
      state.dawnChimedForDay = world.day;
      playDawnSound();
      setMessage("Dawn! Night " + world.nightsSurvived + " survived. Gather and rebuild.", 5);
    }
  }
  state.moths = updateShadowMoths(state.moths, player, state.lanterns, state.fences, state.campfires, dtSeconds, function onBite() {
    hurtPlayer(player, 7);
    playBiteSound();
    spawnParticles(player.x, player.y, "#ff5147", 6);
    setMessage("A shadow moth bites! Shoo it (Space) or hide behind a fence.");
  });
  state.fences = state.fences.filter((fence) => fence.health > 0);
  updateEmberMothCompanion(state.companion, player, state.moths, dtSeconds);
  if (state.companion.alert && !state.companionWasAlert) {
    playCompanionWarningSound();
    setMessage("Your ember-moth flutters — shadow moths are near!");
  }
  state.companionWasAlert = state.companion.alert;
  updateParticles(dtSeconds);
  if (state.elapsed > state.messageUntil) state.message = "";
  if (player.hunger < 25 && player.alive) {
    state.objective = "You are hungry! Cook mushrooms at the campfire (3), eat with F.";
  } else if (night) {
    state.objective = "Night: moths hunt light. Fences and campfire warmth hold them.";
  } else {
    state.objective = "Goal: survive the nights. Your ember-moth warns of moths.";
  }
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
    if (lantern.fuel > 0) lights.push({ x: lantern.x, y: lantern.y - 14, radius: 240 });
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

function renderGame() {
  const camera = cameraForPlayer(state.player);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawWorld(ctx, state.world, camera, state.elapsed);
  for (const fence of state.fences) drawFence(ctx, fence);
  for (const campfire of state.campfires) drawCampfire(ctx, campfire, state.elapsed);
  for (const lantern of state.lanterns) drawLantern(ctx, lantern, state.elapsed);
  for (const fly of state.fireflies) if (!fly.caught) drawFirefly(ctx, fly, state.elapsed);
  drawPlayer(ctx, state.player, state.elapsed);
  drawEmberMothCompanion(ctx, state.companion);
  for (const moth of state.moths) drawShadowMoth(ctx, moth);
  for (const particle of state.particles) {
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawNightShade(camera);
  drawGatherPrompt(camera);
  drawHud(ctx, state);
  if (!state.player.alive) drawGameOver(ctx, state);
}

function applyScreenshotPose(poseName) {
  state = createGameState();
  state.poseMode = true;
  state.elapsed = 40;
  const player = state.player;
  const world = state.world;
  player.x = world.camp.x;
  player.y = world.camp.y;
  player.health = 86;
  player.hunger = 64;
  player.satchel = { resin: 4, mushroom: 3, firefly: 2, snack: 1 };
  state.lanterns = [{ x: world.camp.x + 90, y: world.camp.y - 40, fuel: 82 }];
  state.campfires = [{ x: world.camp.x - 82, y: world.camp.y + 72, fuel: 88 }];
  state.companion = {
    x: world.camp.x - 44,
    y: world.camp.y - 42,
    wingPhase: 1.2,
    alert: false,
    nearestMothDistance: Infinity,
  };
  state.fences = [
    { x: world.camp.x + 150, y: world.camp.y + 30, health: 90 },
    { x: world.camp.x + 150, y: world.camp.y + 95, health: 90 },
    { x: world.camp.x - 155, y: world.camp.y + 2, health: 90 },
  ];
  if (poseName === "shot-cover") {
    world.timeOfDay = 0.66;
    world.day = 2;
    world.nightsSurvived = 1;
    state.moths = [
      { x: world.camp.x + 215, y: world.camp.y - 60, wingPhase: 1, health: 2, biteCooldown: 0, speed: 80 },
      { x: world.camp.x - 210, y: world.camp.y - 110, wingPhase: 3, health: 2, biteCooldown: 0, speed: 80 },
    ];
    state.companion.alert = true;
    state.companion.nearestMothDistance = 180;
    state.message = "Night 2: ember-moth warning — hearth warm, fence holds!";
    state.objective = "Cook at the fire. Lanterns draw moths — warmth and fences hold.";
  } else if (poseName === "shot-day") {
    world.timeOfDay = 0.3;
    world.day = 1;
    player.satchel = { resin: 3, mushroom: 2, firefly: 1, snack: 1 };
    state.message = "Gather, cook at the campfire, and build before dark!";
    state.objective = "Goal: survive the nights. Your ember-moth warns of moths.";
  } else if (poseName === "shot-night") {
    world.timeOfDay = 0.78;
    world.day = 3;
    world.nightsSurvived = 2;
    player.health = 58;
    player.hunger = 31;
    state.moths = [
      { x: world.camp.x + 120, y: world.camp.y - 90, wingPhase: 2, health: 2, biteCooldown: 0, speed: 90 },
      { x: world.camp.x - 90, y: world.camp.y - 150, wingPhase: 4, health: 2, biteCooldown: 0, speed: 90 },
      { x: world.camp.x + 240, y: world.camp.y + 60, wingPhase: 0, health: 2, biteCooldown: 0, speed: 90 },
    ];
    state.companion.alert = true;
    state.companion.nearestMothDistance = 120;
    state.message = "Moths bite! Your ember-moth warned you — stay by the fire.";
    state.objective = "Night: moths hunt light. Fences and campfire warmth hold them.";
  } else if (poseName === "shot-dawn") {
    world.timeOfDay = 0.1;
    world.day = 4;
    world.nightsSurvived = 3;
    player.health = 74;
    player.hunger = 88;
    player.satchel = { resin: 5, mushroom: 4, firefly: 3, snack: 2 };
    state.message = "Dawn! Night 3 survived. Cook, eat, gather, rebuild.";
    state.objective = "Each night the moths come faster. Spend resin wisely.";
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
  if (state.poseMode) return;
  if (key === "e") gatherNearest();
  if (key === "1") { setMessage(craftLantern(state.player, state.lanterns)); playCraftSound(); }
  if (key === "2") { setMessage(craftFence(state.player, state.fences)); playCraftSound(); }
  if (key === "4") { setMessage(craftCampfire(state.player, state.campfires, state.world.camp)); playCraftSound(); }
  if (key === "3") { setMessage(craftSnack(state.player, state.campfires)); playCraftSound(); }
  if (key === "f") { setMessage(eatSnack(state.player)); playEatSound(); }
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
