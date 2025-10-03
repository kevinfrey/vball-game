import {
  AWAY_BOUNDS,
  BALL_DRAG,
  BALL_GRAVITY,
  BALL_MAX_SPEED_X,
  BALL_MAX_SPEED_Y,
  BALL_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COURT_PADDING,
  FLOOR_Y,
  HALF_WIDTH,
  HOME_BOUNDS,
  NET_HEIGHT,
  NET_WIDTH,
  PLAYER_GRAVITY,
  PLAYER_HEIGHT,
  PLAYER_JUMP,
  PLAYER_SPEED,
  PLAYER_WIDTH,
  POINT_LIMIT,
  SERVE_DELAY,
  SERVE_SPEED_X,
  SERVE_SPEED_Y,
  TEAM_NAMES,
  getBounds,
} from './constants';
import { postUpdateInput } from './input';
import type { Ball, GameState, InputState, Player, Role, Team } from './types';

const FIXED_STEP = 1 / 120;
const MAX_ACCUMULATOR = 0.2;
const MAX_SUB_STEPS = 10;

function otherTeam(team: Team): Team {
  return team === 'home' ? 'away' : 'home';
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function createPlayer(team: Team, role: Role, index: number): Player {
  const bounds = team === 'home' ? HOME_BOUNDS : AWAY_BOUNDS;
  const spacing = (bounds.maxX - bounds.minX) / 3;
  const baseX = bounds.minX + spacing * (role === 'front' ? 1.15 : 0.4 + index * 0.25);
  return {
    id: `${team}-${role}-${index}`,
    team,
    role,
    x: baseX,
    y: FLOOR_Y - PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    onGround: true,
    facing: team === 'home' ? 1 : -1,
    animationTimer: 0,
  };
}

function createBall(): Ball {
  return {
    x: HALF_WIDTH,
    y: FLOOR_Y - NET_HEIGHT - 32,
    vx: 0,
    vy: 0,
    prevX: HALF_WIDTH,
    prevY: FLOOR_Y - NET_HEIGHT - 32,
    radius: BALL_RADIUS,
    lastTouchedBy: null,
    contactTimer: 0,
    airborneTimer: 0,
  };
}

export function createInitialState(): GameState {
  const players: Player[] = [
    createPlayer('home', 'front', 0),
    createPlayer('home', 'back', 1),
    createPlayer('away', 'front', 0),
    createPlayer('away', 'back', 1),
  ];

  const ball = createBall();

  return {
    players,
    ball,
    score: { home: 0, away: 0 },
    rallyActive: false,
    serveTeam: 'home',
    rallyCountdown: SERVE_DELAY,
    touches: { home: 0, away: 0 },
    uiDirty: true,
    matchPoint: null,
    winningTeam: null,
    activePlayerId: 'home-front-0',
    awaitingServe: true,
    servePhase: 'idle',
    serveTimer: 0,
    simAccumulator: 0,
  };
}

function positionBallForServe(state: GameState) {
  const { ball, players, serveTeam } = state;
  const server = players.find((player) => player.team === serveTeam && player.role === 'back');
  if (!server) return;

  const offsetX = serveTeam === 'home' ? server.width * 0.75 : -server.width * 0.75;
  ball.x = server.x + server.width / 2 + offsetX;
  ball.y = server.y - 36;
  ball.prevX = ball.x;
  ball.prevY = ball.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.lastTouchedBy = serveTeam;
  ball.contactTimer = 0;
  ball.airborneTimer = 0;
}

function getServer(state: GameState, team: Team) {
  return state.players.find((player) => player.team === team && player.role === 'back');
}

function launchServe(state: GameState, overrides: { vx?: number; vy?: number } = {}) {
  const { ball, serveTeam, touches } = state;
  const direction = serveTeam === 'home' ? 1 : -1;
  ball.vx = overrides.vx ?? direction * (SERVE_SPEED_X + Math.random() * 60);
  ball.vy = overrides.vy ?? -SERVE_SPEED_Y * 1.05;
  ball.prevX = ball.x;
  ball.prevY = ball.y;
  ball.contactTimer = 0.2;
  ball.airborneTimer = 0;
  ball.lastTouchedBy = serveTeam;
  touches.home = serveTeam === 'home' ? 1 : 0;
  touches.away = serveTeam === 'away' ? 1 : 0;
  state.awaitingServe = false;
  state.servePhase = 'strike';
  state.serveTimer = 0;
  state.rallyActive = true;
}

function beginServeToss(state: GameState) {
  const server = getServer(state, state.serveTeam);
  if (!server) return false;
  const { ball } = state;
  const direction = state.serveTeam === 'home' ? 1 : -1;
  ball.x = server.x + server.width / 2 + direction * 28;
  ball.y = server.y - 42;
  ball.prevX = ball.x;
  ball.prevY = ball.y;
  ball.vx = 0;
  ball.vy = -520;
  ball.contactTimer = 0.1;
  ball.airborneTimer = 0;
  ball.lastTouchedBy = state.serveTeam;
  state.servePhase = 'toss';
  state.serveTimer = 0;
  state.awaitingServe = true;
  return true;
}

function applyHumanInput(player: Player, inputs: InputState) {
  const horizontal = (inputs.right ? 1 : 0) - (inputs.left ? 1 : 0);
  const targetSpeed = horizontal * PLAYER_SPEED;
  const accel = 1600;
  if (player.vx < targetSpeed) {
    player.vx = Math.min(player.vx + accel * FIXED_STEP, targetSpeed);
  } else if (player.vx > targetSpeed) {
    player.vx = Math.max(player.vx - accel * FIXED_STEP, targetSpeed);
  }

  if (inputs.jumpPressed && player.onGround) {
    player.vy = -PLAYER_JUMP;
    player.onGround = false;
  }
}

function predictBallLanding(ball: Ball): number {
  if (ball.vy <= 0) return ball.x;
  const timeToFloor = (FLOOR_Y - ball.y) / ball.vy;
  return ball.x + ball.vx * timeToFloor;
}

function applyAI(player: Player, state: GameState) {
  const { ball } = state;
  const bounds = getBounds(player.team);
  const targetX = clamp(predictBallLanding(ball), bounds.minX + player.width / 2, bounds.maxX - player.width / 2);
  const center = player.x + player.width / 2;
  const desiredDir = targetX > center ? 1 : -1;
  const distance = Math.abs(targetX - center);

  if (distance > 18) {
    player.vx = desiredDir * PLAYER_SPEED * (player.role === 'back' ? 0.55 : 0.8);
  } else {
    player.vx *= 0.7;
  }

  const ballOnSide = player.team === 'home' ? ball.x < HALF_WIDTH : ball.x > HALF_WIDTH;
  const isBallDescending = ball.vy > 50;
  const closeEnough = Math.abs(ball.x - center) < 70;
  const highBall = ball.y < FLOOR_Y - 110;
  if (ballOnSide && isBallDescending && closeEnough && highBall && player.onGround) {
    player.vy = -PLAYER_JUMP * (player.role === 'front' ? 0.95 : 0.75);
    player.onGround = false;
  }
}

function updatePlayerPhysics(player: Player) {
  player.vy += PLAYER_GRAVITY * FIXED_STEP;
  player.x += player.vx * FIXED_STEP;
  player.y += player.vy * FIXED_STEP;

  const bounds = getBounds(player.team);
  const minX = bounds.minX;
  const maxX = bounds.maxX - player.width;
  if (player.x < minX) {
    player.x = minX;
    player.vx = 0;
  }
  if (player.x > maxX) {
    player.x = maxX;
    player.vx = 0;
  }

  if (player.y + player.height >= FLOOR_Y) {
    player.y = FLOOR_Y - player.height;
    player.vy = 0;
    player.onGround = true;
  } else {
    player.onGround = false;
  }

  player.animationTimer += Math.abs(player.vx) * FIXED_STEP;
  player.facing = player.vx > 8 ? 1 : player.vx < -8 ? -1 : player.facing;
}

function updateBallPhysics(ball: Ball) {
  ball.prevX = ball.x;
  ball.prevY = ball.y;
  ball.vy += BALL_GRAVITY * FIXED_STEP;
  ball.x += ball.vx * FIXED_STEP;
  ball.y += ball.vy * FIXED_STEP;

  ball.vx *= 1 - BALL_DRAG;
  ball.vy *= 1 - BALL_DRAG * 0.5;

  ball.vx = clamp(ball.vx, -BALL_MAX_SPEED_X, BALL_MAX_SPEED_X);
  ball.vy = clamp(ball.vy, -BALL_MAX_SPEED_Y, BALL_MAX_SPEED_Y);

  const netLeft = HALF_WIDTH - NET_WIDTH / 2;
  const netRight = HALF_WIDTH + NET_WIDTH / 2;
  const netTop = FLOOR_Y - NET_HEIGHT;
  const topTape = netTop + 14;

  if (ball.y + ball.radius > netTop && ball.y < topTape && ball.x > netLeft - 26 && ball.x < netRight + 26) {
    ball.y = netTop - ball.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
    ball.vx *= 0.7;
  }

  if (ball.x + ball.radius > netLeft && ball.x < HALF_WIDTH && ball.y + ball.radius > netTop) {
    ball.x = netLeft - ball.radius - 1;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  } else if (ball.x - ball.radius < netRight && ball.x > HALF_WIDTH && ball.y + ball.radius > netTop) {
    ball.x = netRight + ball.radius + 1;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }

  if (ball.x - ball.radius < COURT_PADDING / 2) {
    ball.x = COURT_PADDING / 2 + ball.radius;
    ball.vx *= -0.75;
  } else if (ball.x + ball.radius > CANVAS_WIDTH - COURT_PADDING / 2) {
    ball.x = CANVAS_WIDTH - COURT_PADDING / 2 - ball.radius;
    ball.vx *= -0.75;
  }

  if (ball.y - ball.radius < 40) {
    ball.y = 40 + ball.radius;
    ball.vy *= -0.6;
  }

  ball.contactTimer = Math.max(0, ball.contactTimer - FIXED_STEP);
  ball.airborneTimer += FIXED_STEP;
}

type Rect = { x: number; y: number; width: number; height: number };

function circleRectCollision(ball: Ball, rect: Rect) {
  const closestX = clamp(ball.x, rect.x, rect.x + rect.width);
  const closestY = clamp(ball.y, rect.y, rect.y + rect.height);
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  return dx * dx + dy * dy <= ball.radius * ball.radius;
}

function applyContactResponse(ball: Ball, player: Player, inputs: InputState, isHuman: boolean) {
  const centerX = player.x + player.width / 2;
  const offsetX = clamp(ball.x - centerX, -player.width / 2, player.width / 2);
  const upward = player.vy < 0 ? 0.15 : 0;

  const baseVertical = isHuman && inputs.jumpHeld ? 880 : 620;
  const baseHorizontal = isHuman && inputs.jumpHeld ? 320 : 220;

  const aim = isHuman && inputs.setPressed ? 0.6 : 0.35;
  const direction = player.team === 'home' ? 1 : -1;

  ball.vy = -(baseVertical + Math.abs(player.vy) * 0.3) * (inputs.up ? 1.1 : 1) + upward * 120;
  ball.vx = direction * (baseHorizontal + Math.abs(offsetX) * 2.3);
  ball.vx += offsetX * 3;
  ball.vx = clamp(ball.vx, -BALL_MAX_SPEED_X, BALL_MAX_SPEED_X);
  ball.vy = clamp(ball.vy, -BALL_MAX_SPEED_Y, BALL_MAX_SPEED_Y);

  ball.lastTouchedBy = player.team;
  ball.contactTimer = 0.2;
  ball.airborneTimer = 0;

  const touches = stateCache.touches;
  if (touches[player.team] >= 2 && isHuman && inputs.setPressed) {
    ball.vy *= aim;
    ball.vx *= 0.55;
  }
}

const stateCache = {
  touches: { home: 0, away: 0 } as Record<Team, number>,
};

function processBallPlayerCollisions(state: GameState, inputs: InputState) {
  const { ball, players, touches } = state;
  stateCache.touches = touches;

  for (const player of players) {
    const isHuman = player.id === state.activePlayerId && player.team === 'home';
    if (ball.contactTimer > 0 && ball.lastTouchedBy === player.team) continue;
    const upperHitbox = {
      x: player.x + player.width * 0.1,
      y: player.y,
      width: player.width * 0.8,
      height: player.height * 0.55,
    };
    const collides = circleRectCollision(ball, upperHitbox);
    if (!collides) continue;

    ball.y = upperHitbox.y - ball.radius - 2;
    ball.x += player.facing * 4;

    if (touches[player.team] >= 3 && ball.lastTouchedBy === player.team) {
      awardPoint(state, otherTeam(player.team));
      return;
    }

    const wasSameTeam = ball.lastTouchedBy === player.team;
    if (!wasSameTeam) {
      touches[player.team] = 0;
      touches[otherTeam(player.team)] = 0;
    }
    touches[player.team] += 1;

    applyContactResponse(ball, player, inputs, isHuman);
    return;
  }
}

function awardPoint(state: GameState, team: Team) {
  state.score[team] += 1;
  state.uiDirty = true;
  state.matchPoint = state.score[team] === POINT_LIMIT - 1 ? team : null;
  if (state.score[team] >= POINT_LIMIT) {
    state.winningTeam = team;
  }
  state.rallyActive = false;
  state.serveTeam = team;
  state.awaitingServe = !state.winningTeam && team === 'home';
  state.servePhase = 'idle';
  state.serveTimer = 0;
  state.rallyCountdown = SERVE_DELAY;
  state.touches.home = 0;
  state.touches.away = 0;
  positionBallForServe(state);
}

function checkBallGround(state: GameState) {
  const { ball } = state;
  if (ball.y + ball.radius >= FLOOR_Y - 2) {
    const pointTo: Team = ball.x < HALF_WIDTH ? 'away' : 'home';
    awardPoint(state, pointTo);
  }
  if (ball.y > CANVAS_HEIGHT + 120) {
    const team: Team = ball.x < HALF_WIDTH ? 'away' : 'home';
    awardPoint(state, team);
  }
}

function simulateStep(state: GameState, inputs: InputState) {
  if (state.winningTeam) {
    state.rallyActive = false;
    return;
  }

  let serveConsumedJump = false;

  if (!state.rallyActive) {
    const ball = state.ball;
    if (state.servePhase === 'toss') {
      state.serveTimer += FIXED_STEP;
      updateBallPhysics(ball);

      if (state.serveTeam === 'home') {
        const server = getServer(state, 'home');
        if (server && inputs.jumpPressed && ball.vy > 40) {
          ball.x = server.x + server.width / 2 + 18;
          ball.y = Math.min(ball.y, server.y - 56);
          launchServe(state, { vx: SERVE_SPEED_X + 140, vy: -SERVE_SPEED_Y * 1.12 });
          serveConsumedJump = true;
        }
      } else if (state.serveTimer > 0.32 && ball.vy > 40) {
        launchServe(state, { vx: -(SERVE_SPEED_X + 120 + Math.random() * 80), vy: -SERVE_SPEED_Y * 0.98 });
      }

      if (!state.rallyActive && ball.y + ball.radius >= FLOOR_Y - 2) {
        awardPoint(state, otherTeam(state.serveTeam));
        postUpdateInput(inputs);
        return;
      }
    } else {
      positionBallForServe(state);
      if (state.serveTeam === 'home') {
        state.awaitingServe = !state.winningTeam;
        state.serveTimer = 0;
        if (inputs.jumpPressed) {
          if (beginServeToss(state)) {
            serveConsumedJump = true;
          }
        }
      } else {
        state.awaitingServe = false;
        state.serveTimer += FIXED_STEP;
        state.rallyCountdown = Math.max(0, state.rallyCountdown - FIXED_STEP);
        if (state.serveTimer >= 0.45 && state.servePhase === 'idle') {
          beginServeToss(state);
        }
      }
    }
  }

  if (serveConsumedJump) {
    inputs.jumpPressed = false;
  }

  for (const player of state.players) {
    const isHuman = player.team === 'home' && player.id === state.activePlayerId;
    if (isHuman) {
      applyHumanInput(player, inputs);
    } else {
      applyAI(player, state);
    }
    updatePlayerPhysics(player);
  }

  if (state.rallyActive) {
    updateBallPhysics(state.ball);
    processBallPlayerCollisions(state, inputs);
    checkBallGround(state);
  }

  postUpdateInput(inputs);
}

export function updateState(state: GameState, inputs: InputState, deltaTime: number) {
  state.simAccumulator = clamp(state.simAccumulator + Math.min(deltaTime, MAX_ACCUMULATOR), 0, MAX_ACCUMULATOR);
  if (inputs.setPressed) {
    state.activePlayerId = state.activePlayerId === 'home-front-0' ? 'home-back-1' : 'home-front-0';
    state.uiDirty = true;
  }
  let steps = 0;
  while (state.simAccumulator >= FIXED_STEP && steps < MAX_SUB_STEPS) {
    simulateStep(state, inputs);
    state.simAccumulator -= FIXED_STEP;
    steps += 1;
  }
  inputs.setPressed = false;
}

export function resetState(state: GameState) {
  const fresh = createInitialState();
  Object.assign(state, fresh);
}

export function describeScore(state: GameState) {
  const { score } = state;
  return `${TEAM_NAMES.home} ${score.home} - ${TEAM_NAMES.away} ${score.away}`;
}
