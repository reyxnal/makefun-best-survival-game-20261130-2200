// hud.js — wooden vale panels: health, hunger, satchel, clock, and story prompts.

import { clockLabel } from "./world.js";

export function drawHud(ctx, state) {
  drawVitalsPanel(ctx, state.player);
  drawClockPanel(ctx, state.world);
  drawSatchelPanel(ctx, state.player);
  drawCraftPanel(ctx, state);
  drawMessageBanner(ctx, state);
  drawObjective(ctx, state);
}

function woodenPanel(ctx, x, y, width, height) {
  ctx.fillStyle = "rgba(43, 30, 18, 0.88)";
  ctx.strokeStyle = "#a87f4a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.stroke();
}

function drawVitalsPanel(ctx, player) {
  woodenPanel(ctx, 16, 14, 300, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 20px Verdana, sans-serif";
  ctx.fillText("MOTHLIGHT VALE", 30, 42);
  drawBar(ctx, 30, 54, 260, 18, player.health / 100, "#e05a4e", "HEALTH " + Math.ceil(player.health));
  const hungerColor = player.hunger < 25 ? "#ff3b30" : "#f0a13d";
  drawBar(ctx, 30, 80, 260, 18, player.hunger / 100, hungerColor, "HUNGER " + Math.ceil(player.hunger));
}

function drawBar(ctx, x, y, width, height, fraction, color, label) {
  ctx.fillStyle = "#1c140c";
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (width - 4) * Math.min(1, fraction)), height - 4);
  ctx.strokeStyle = "#a87f4a";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = "#fff6dd";
  ctx.font = "bold 13px Verdana, sans-serif";
  ctx.fillText(label, x + 8, y + 14);
}

function drawClockPanel(ctx, world) {
  woodenPanel(ctx, 1024, 14, 240, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 22px Verdana, sans-serif";
  ctx.fillText("Day " + world.day + " · " + clockLabel(world), 1040, 48);
  ctx.fillStyle = "#f3e9c8";
  ctx.font = "bold 16px Verdana, sans-serif";
  ctx.fillText("Nights survived: " + world.nightsSurvived, 1040, 76);
  const rainyTonight = world.rainTonight || world.day % 3 === 0;
  ctx.fillStyle = rainyTonight ? "#a9c8ff" : "#ffe9b0";
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.fillText(rainyTonight ? "Forecast: rain tonight" : "Forecast: clear tonight", 1040, 100);
  const angle = world.timeOfDay * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = "#a87f4a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(1216, 88, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = world.timeOfDay > 0.5 ? "#cdd8ff" : "#ffcf5e";
  ctx.beginPath();
  ctx.arc(1216 + Math.cos(angle) * 12, 88 + Math.sin(angle) * 12, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSatchelPanel(ctx, player) {
  woodenPanel(ctx, 16, 600, 430, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 17px Verdana, sans-serif";
  ctx.fillText("SATCHEL (gathered)", 30, 628);
  const items = [
    ["Resin", player.satchel.resin, "#ffb13d"],
    ["Mushrooms", player.satchel.mushroom, "#e07a6a"],
    ["Fireflies", player.satchel.firefly, "#ffe97a"],
    ["Cooked snacks", player.satchel.snack, "#9ad67a"],
  ];
  items.forEach(function drawSlot(item, index) {
    const x = 30 + index * 104;
    ctx.fillStyle = "#1c140c";
    ctx.strokeStyle = "#a87f4a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, 638, 92, 52, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = item[2];
    ctx.beginPath();
    ctx.arc(x + 20, 658, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6dd";
    ctx.font = "bold 18px Verdana, sans-serif";
    ctx.fillText("×" + item[1], x + 34, 665);
    ctx.font = "bold 11px Verdana, sans-serif";
    ctx.fillText(item[0], x + 8, 684);
  });
}

function drawCraftPanel(ctx, state) {
  woodenPanel(ctx, 834, 600, 430, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 17px Verdana, sans-serif";
  ctx.fillText("CRAFT & BUILD", 848, 628);
  ctx.fillStyle = "#f3e9c8";
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.fillText("[1] Lantern — 2 resin + 1 firefly   [2] Fence — 2 resin", 848, 652);
  ctx.fillText("[4] Campfire — 3 resin   [3] Cook snack — 2 mushrooms", 848, 674);
  ctx.font = "bold 13px Verdana, sans-serif";
  ctx.fillText("[F] Eat  [Space] Shoo  [E] Gather  [G] Lure  [H] Feed moth", 848, 696);
}

function drawMessageBanner(ctx, state) {
  if (!state.message) return;
  woodenPanel(ctx, 340, 14, 600, 52);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff6dd";
  ctx.font = "bold 19px Verdana, sans-serif";
  ctx.fillText(state.message, 640, 48);
}

function drawObjective(ctx, state) {
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(20, 14, 8, 0.75)";
  ctx.beginPath();
  ctx.roundRect(390, 126, 500, 34, 8);
  ctx.fill();
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.fillText(state.objective, 640, 148);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = "rgba(10, 8, 14, 0.82)";
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 54px Verdana, sans-serif";
  ctx.fillText("The vale goes dark…", 640, 300);
  ctx.fillStyle = "#f3e9c8";
  ctx.font = "bold 24px Verdana, sans-serif";
  ctx.fillText("You survived " + state.world.nightsSurvived + " night(s). Press R to try again.", 640, 352);
}
