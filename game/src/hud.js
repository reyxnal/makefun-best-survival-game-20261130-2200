// hud.js — wooden vale panels: health, hunger, satchel, clock, and story prompts.

import { clockLabel } from "./world.js";

export function drawHud(ctx, state) {
  drawVitalsPanel(ctx, state.player);
  drawClockPanel(ctx, state.world);
  drawSatchelPanel(ctx, state.player);
  drawCraftPanel(ctx, state);
  drawMessageBanner(ctx, state);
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
  woodenPanel(ctx, 14, 12, 276, 88);
  ctx.textAlign = "left";
  drawBar(ctx, 26, 24, 252, 26, player.health / 100, "#e05a4e", "HEALTH " + Math.ceil(player.health));
  const hungerColor = player.hunger < 25 ? "#ff3b30" : "#f0a13d";
  drawBar(ctx, 26, 58, 252, 26, player.hunger / 100, hungerColor, "HUNGER " + Math.ceil(player.hunger));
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
  ctx.font = "bold 16px Verdana, sans-serif";
  ctx.fillText(label, x + 10, y + 19);
}

function drawClockPanel(ctx, world) {
  woodenPanel(ctx, 1056, 12, 210, 88);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 21px Verdana, sans-serif";
  ctx.fillText("Day " + world.day + " · " + clockLabel(world), 1070, 44);
  const rainyTonight = world.rainTonight || world.day % 3 === 0;
  ctx.fillStyle = rainyTonight ? "#a9c8ff" : "#ffe9b0";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.fillText(rainyTonight ? "Rain tonight" : "Clear tonight", 1070, 72);
  ctx.fillStyle = "#f3e9c8";
  ctx.font = "bold 13px Verdana, sans-serif";
  ctx.fillText("Nights survived: " + world.nightsSurvived, 1070, 92);
}

function drawSatchelPanel(ctx, player) {
  woodenPanel(ctx, 14, 626, 478, 82);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.fillText("SATCHEL", 26, 646);
  const items = [
    ["Resin", player.satchel.resin, "#ffb13d"],
    ["Shrooms", player.satchel.mushroom, "#e07a6a"],
    ["Fireflies", player.satchel.firefly, "#ffe97a"],
    ["Snacks", player.satchel.snack, "#9ad67a"],
    ["Silk", player.satchel.silk, "#d9c8ff"],
    ["Bandage", player.satchel.bandage, "#ffffff"],
  ];
  items.forEach(function drawSlot(item, index) {
    const x = 26 + index * 77;
    ctx.fillStyle = "#1c140c";
    ctx.strokeStyle = "#a87f4a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, 652, 69, 46, 8);
    ctx.fill();
    ctx.stroke();
    drawSatchelIcon(ctx, index, x + 16, 668, item[2]);
    ctx.fillStyle = "#fff6dd";
    ctx.font = "bold 18px Verdana, sans-serif";
    ctx.fillText("×" + item[1], x + 30, 676);
    ctx.font = "bold 10px Verdana, sans-serif";
    ctx.fillText(item[0], x + 7, 692);
  });
}

function drawSatchelIcon(ctx, index, x, y, color) {
  ctx.fillStyle = color;
  if (index === 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 6, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 2, y, 4, 6);
  } else if (index === 4) {
    ctx.fillRect(x - 7, y - 6, 14, 12);
    ctx.strokeStyle = "#8f7fc0";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 2);
    ctx.lineTo(x + 7, y - 2);
    ctx.moveTo(x - 7, y + 2);
    ctx.lineTo(x + 7, y + 2);
    ctx.stroke();
  } else if (index === 5) {
    ctx.fillRect(x - 8, y - 8, 16, 16);
    ctx.fillStyle = "#e05a4e";
    ctx.fillRect(x - 2, y - 6, 4, 12);
    ctx.fillRect(x - 6, y - 2, 12, 4);
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCraftPanel(ctx, state) {
  woodenPanel(ctx, 788, 626, 478, 82);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.fillText("CRAFT & BUILD", 800, 646);
  ctx.fillStyle = "#f3e9c8";
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.fillText("[1] Lantern   [2] Fence   [4] Campfire", 800, 668);
  ctx.fillText("[3] Cook  [5] Bandage 2 silk  [6] Net 3 silk  [B] Heal", 800, 688);
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.fillText("[E] Gather  [Space] Shoo  [F] Eat  [G] Lure  [H] Feed", 800, 704);
}

function drawMessageBanner(ctx, state) {
  if (!state.message) return;
  woodenPanel(ctx, 400, 12, 480, 46);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff6dd";
  ctx.font = "bold 20px Verdana, sans-serif";
  ctx.fillText(state.message, 640, 43);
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
