// player.js — the little vale-keeper: movement, hunger, health, and the satchel.

export const PLAYER_SPEED = 210;
export const PLAYER_RADIUS = 16;

export function createPlayer(camp) {
  return {
    x: camp.x,
    y: camp.y,
    facingX: 1,
    facingY: 0,
    walkCycle: 0,
    health: 100,
    hunger: 82,
    hurtFlash: 0,
    shooCooldown: 0,
    satchel: { resin: 0, mushroom: 0, firefly: 0, snack: 0 },
    alive: true,
  };
}

export function movePlayer(player, input, dtSeconds, worldWidth, worldHeight) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (dx !== 0 || dy !== 0) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
    player.facingX = dx;
    player.facingY = dy;
    player.x += dx * PLAYER_SPEED * dtSeconds;
    player.y += dy * PLAYER_SPEED * dtSeconds;
    player.walkCycle += dtSeconds * 9;
  }
  player.x = Math.max(PLAYER_RADIUS, Math.min(worldWidth - PLAYER_RADIUS, player.x));
  player.y = Math.max(PLAYER_RADIUS, Math.min(worldHeight - PLAYER_RADIUS, player.y));
}

export function drainHunger(player, dtSeconds) {
  player.hunger = Math.max(0, player.hunger - dtSeconds * 0.55);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - dtSeconds * 2.2);
  } else if (player.hunger > 55 && player.health < 100) {
    player.health = Math.min(100, player.health + dtSeconds * 1.1);
  }
  if (player.health <= 0) player.alive = false;
  player.hurtFlash = Math.max(0, player.hurtFlash - dtSeconds * 3);
  player.shooCooldown = Math.max(0, player.shooCooldown - dtSeconds);
}

export function hurtPlayer(player, amount) {
  player.health = Math.max(0, player.health - amount);
  player.hurtFlash = 1;
  if (player.health <= 0) player.alive = false;
}

export function drawPlayer(ctx, player, nowSeconds) {
  const bob = Math.sin(player.walkCycle) * 2;
  const x = player.x;
  const y = player.y + bob * 0.4;
  // Render 20% larger so the keeper reads clearly at contact-sheet size.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.2, 1.2);
  ctx.translate(-x, -y);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(x, y + 20, 17, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.hurtFlash > 0.4 ? "#e05a4e" : "#3f6d8e";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2c98a";
  ctx.beginPath();
  ctx.arc(x, y - 14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a4a21";
  ctx.beginPath();
  ctx.arc(x, y - 18, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c9403a";
  ctx.fillRect(x - 9, y - 7, 18, 5);
  ctx.fillStyle = "#2b2b2b";
  ctx.beginPath();
  ctx.arc(x + player.facingX * 4 - 3, y - 14 + player.facingY * 2, 1.7, 0, Math.PI * 2);
  ctx.arc(x + player.facingX * 4 + 3, y - 14 + player.facingY * 2, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8a6a35";
  ctx.fillRect(x + 10, y + 2, 9, 11);
  ctx.strokeStyle = "#5b4128";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 10, y + 2, 9, 11);
  ctx.fillStyle = "#ffd97a";
  ctx.font = "bold 11px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("YOU", x, y - 34);
  ctx.restore();
}
