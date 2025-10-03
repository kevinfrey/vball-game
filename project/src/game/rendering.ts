import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLOR_BACKGROUND,
  COURT_PADDING,
  FLOOR_Y,
  HALF_WIDTH,
  NET_HEIGHT,
  NET_WIDTH,
  TEAM_COLORS,
  TEAM_DARK_COLORS,
  TEAM_NAMES,
} from './constants';
import type { GameState, Player } from './types';

const pixel = 4;

function drawGradientSky(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, '#1f2259');
  gradient.addColorStop(0.35, '#483c8a');
  gradient.addColorStop(0.7, '#1e3060');
  gradient.addColorStop(1, COLOR_BACKGROUND);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Pixel sun
  const sunRadius = 48;
  const sunX = CANVAS_WIDTH * 0.22;
  const sunY = CANVAS_HEIGHT * 0.22;
  ctx.fillStyle = '#fcd34d';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(252, 211, 77, 0.15)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius * 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrowd(ctx: CanvasRenderingContext2D) {
  const rowHeight = 26;
  const startY = FLOOR_Y - NET_HEIGHT - 120;
  const colors = ['#0f172a', '#111c3b', '#17224c'];
  for (let row = 0; row < 4; row += 1) {
    ctx.fillStyle = colors[row % colors.length];
    ctx.fillRect(0, startY + row * rowHeight, CANVAS_WIDTH, rowHeight);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
    for (let seat = 0; seat < CANVAS_WIDTH / 20; seat += 1) {
      const x = seat * 20 + (row % 2 === 0 ? 6 : 0);
      ctx.fillRect(x, startY + row * rowHeight + 6, 10, 6);
    }
  }
}

function drawPalms(ctx: CanvasRenderingContext2D) {
  const trunks = [CANVAS_WIDTH * 0.05, CANVAS_WIDTH * 0.92];
  ctx.fillStyle = '#3f2f1b';
  trunks.forEach((x) => {
    ctx.fillRect(x, FLOOR_Y - 200, 18, 200);
  });

  ctx.fillStyle = '#16a34a';
  trunks.forEach((x, index) => {
    const direction = index === 0 ? 1 : -1;
    for (let frond = 0; frond < 5; frond += 1) {
      const width = 90 - frond * 12;
      const height = 24;
      const y = FLOOR_Y - 210 - frond * 18;
      const offset = direction * frond * 20;
      ctx.beginPath();
      ctx.moveTo(x + 9, y);
      ctx.lineTo(x + 9 + direction * width * 0.6 + offset, y + height);
      ctx.lineTo(x + 9 + direction * width * 0.2 + offset, y + height * 1.4);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function drawCourt(ctx: CanvasRenderingContext2D) {
  const courtTop = FLOOR_Y - 8;
  const courtHeight = 120;
  const courtWidth = CANVAS_WIDTH - COURT_PADDING * 2;

  ctx.fillStyle = '#334155';
  ctx.fillRect(COURT_PADDING / 2, courtTop - courtHeight, CANVAS_WIDTH - COURT_PADDING, courtHeight);

  ctx.fillStyle = '#475569';
  ctx.fillRect(COURT_PADDING, courtTop - courtHeight + 12, courtWidth, courtHeight - 8);

  ctx.fillStyle = '#ffe8a3';
  ctx.fillRect(COURT_PADDING, courtTop, courtWidth, 12);

  ctx.fillStyle = '#fde68a';
  ctx.fillRect(COURT_PADDING, courtTop + 12, courtWidth, CANVAS_HEIGHT - courtTop - 12);

  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 4;
  ctx.strokeRect(COURT_PADDING, courtTop - courtHeight + 14, courtWidth, courtHeight - 6);

  ctx.beginPath();
  ctx.moveTo(HALF_WIDTH, courtTop - courtHeight + 14);
  ctx.lineTo(HALF_WIDTH, courtTop + 8);
  ctx.stroke();

  // Sand texture
  ctx.fillStyle = 'rgba(234, 179, 8, 0.18)';
  for (let x = COURT_PADDING; x < CANVAS_WIDTH - COURT_PADDING; x += 18) {
    ctx.fillRect(x, courtTop + 12, 10, 4);
  }
}

function drawNet(ctx: CanvasRenderingContext2D) {
  const netX = HALF_WIDTH - NET_WIDTH / 2;
  const netY = FLOOR_Y - NET_HEIGHT;
  const netHeight = NET_HEIGHT;

  ctx.fillStyle = '#cbd5f5';
  ctx.fillRect(netX - 18, netY, 8, netHeight + 40);
  ctx.fillRect(netX + NET_WIDTH + 10, netY, 8, netHeight + 40);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(netX - 20, netY, NET_WIDTH + 40, 10);
  ctx.fillRect(netX - 20, netY + netHeight - 6, NET_WIDTH + 40, 10);

  ctx.fillStyle = '#e2e8f0';
  for (let y = 0; y < netHeight; y += pixel * 2) {
    for (let x = -10; x < NET_WIDTH + 20; x += pixel * 2) {
      ctx.fillRect(netX + x, netY + y, pixel, pixel);
    }
  }

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(netX - 20, netY, NET_WIDTH + 40, netHeight - 2);
}

function drawPlayerSprite(ctx: CanvasRenderingContext2D, player: Player) {
  const palette = {
    jersey: TEAM_COLORS[player.team],
    accent: TEAM_DARK_COLORS[player.team],
    trim: '#e2e8f0',
    skin: '#fbf4ea',
    hair: player.team === 'home' ? '#fb923c' : '#38bdf8',
    shoes: '#0f172a',
    outline: '#020617',
  };

  const px = pixel;
  const centerX = Math.round((player.x + player.width / 2) / px) * px;
  const baseY = Math.round(player.y / px) * px;
  const facing = player.facing === -1 ? -1 : 1;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(centerX, FLOOR_Y + 6, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(centerX, baseY);
  ctx.scale(facing, 1);

  // Legs
  ctx.fillStyle = palette.trim;
  ctx.fillRect(-5 * px, player.height - 40, 2 * px, 28);
  ctx.fillRect(-1 * px, player.height - 40, 2 * px, 28);

  ctx.fillStyle = palette.shoes;
  ctx.fillRect(-5 * px, player.height - 12, 3 * px, 3 * px);
  ctx.fillRect(-1 * px, player.height - 12, 3 * px, 3 * px);

  // Shorts
  ctx.fillStyle = palette.accent;
  ctx.fillRect(-6 * px, player.height - 44, 12 * px, 8 * px);
  ctx.fillStyle = palette.trim;
  ctx.fillRect(-6 * px, player.height - 44, 12 * px, 2 * px);

  // Torso
  ctx.fillStyle = palette.jersey;
  ctx.fillRect(-7 * px, player.height - 78, 14 * px, 14 * px);
  ctx.fillStyle = palette.trim;
  ctx.fillRect(-7 * px, player.height - 78, 14 * px, 2 * px);
  ctx.fillRect(-2 * px, player.height - 74, 4 * px, 8 * px);

  // Arms
  ctx.fillStyle = palette.skin;
  ctx.fillRect(-11 * px, player.height - 74, 3 * px, 12 * px);
  ctx.fillRect(8 * px, player.height - 74, 3 * px, 12 * px);
  ctx.fillStyle = palette.trim;
  ctx.fillRect(-11 * px, player.height - 74, 3 * px, 2 * px);
  ctx.fillRect(8 * px, player.height - 74, 3 * px, 2 * px);

  // Neck
  ctx.fillStyle = palette.skin;
  ctx.fillRect(-2 * px, player.height - 88, 4 * px, 6 * px);

  // Head
  ctx.fillStyle = palette.skin;
  ctx.fillRect(-4 * px, player.height - 108, 8 * px, 10 * px);
  ctx.fillStyle = palette.hair;
  ctx.fillRect(-4 * px, player.height - 112, 8 * px, 6 * px);
  ctx.fillRect(-2 * px, player.height - 116, 4 * px, 4 * px);
  ctx.fillStyle = palette.outline;
  ctx.fillRect(0, player.height - 102, px, px);

  // Outline
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-8 * px, player.height - 116, 16 * px, 72);

  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, state: GameState) {
  const { ball } = state;
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius - 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 146, 60, 0.4)';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius - 9, 0, Math.PI * 2);
  ctx.stroke();
}

function drawScoreBanner(ctx: CanvasRenderingContext2D, state: GameState) {
  const width = 560;
  const height = 60;
  const x = (CANVAS_WIDTH - width) / 2;
  const y = 24;

  ctx.fillStyle = 'rgba(6, 11, 21, 0.88)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, width, height);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 12, y + 12, 80, height - 24);
  ctx.strokeRect(x + width - 92, y + 12, 80, height - 24);

  ctx.font = '18px "Press Start 2P", system-ui';
  ctx.fillStyle = TEAM_COLORS.home;
  ctx.fillText(`${TEAM_NAMES.home}`, x + 110, y + 36);
  ctx.fillStyle = TEAM_COLORS.away;
  ctx.fillText(`${TEAM_NAMES.away}`, x + width - 260, y + 36);

  ctx.font = '20px "Press Start 2P", system-ui';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`${state.score.home}`, x + 36, y + 40);
  ctx.fillText(`${state.score.away}`, x + width - 60, y + 40);

  ctx.font = '12px "Press Start 2P", system-ui';
  ctx.fillStyle = '#bae6fd';
  let message = 'Rally in play!';
  if (state.winningTeam) {
    message = `${TEAM_NAMES[state.winningTeam]} win! Press R to reset.`;
  } else if (!state.rallyActive) {
    if (state.servePhase === 'toss' && state.serveTeam === 'home') {
      message = 'Jump again to smash the serve!';
    } else if (state.awaitingServe && state.serveTeam === 'home') {
      message = 'Press Space to serve.';
    } else if (state.serveTeam === 'away') {
      const countdown = Math.max(0, state.rallyCountdown).toFixed(1);
      message = state.servePhase === 'toss' ? 'Visitors are mid-toss…' : `Visitors serve in ${countdown}s.`;
    } else {
      message = 'Setting the play.';
    }
  } else if (state.matchPoint) {
    message = `Match point ${TEAM_NAMES[state.matchPoint]}!`;
  }
  ctx.fillText(message, x + 140, y + 40);
}

export function drawScene(ctx: CanvasRenderingContext2D, state: GameState) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = COLOR_BACKGROUND;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawGradientSky(ctx);
  drawCrowd(ctx);
  drawPalms(ctx);
  drawCourt(ctx);
  drawNet(ctx);

  const orderedPlayers = [...state.players].sort((a, b) => a.y + a.height - (b.y + b.height));
  for (const player of orderedPlayers) {
    drawPlayerSprite(ctx, player);
  }

  drawBall(ctx, state);
  drawScoreBanner(ctx, state);
  ctx.restore();
}
