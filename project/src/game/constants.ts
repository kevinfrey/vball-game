import type { Team } from './types';

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 480;
export const FLOOR_Y = CANVAS_HEIGHT - 64;
export const NET_HEIGHT = 180;
export const NET_WIDTH = 12;
export const POINT_LIMIT = 15;

export const COURT_PADDING = 48;
export const HALF_WIDTH = CANVAS_WIDTH / 2;

export const PLAYER_WIDTH = 36;
export const PLAYER_HEIGHT = 84;
export const PLAYER_SPEED = 220;
export const PLAYER_JUMP = 760;
export const PLAYER_GRAVITY = 1700;

export const BALL_RADIUS = 14;
export const BALL_GRAVITY = 1150;
export const BALL_DRAG = 0.03;
export const BALL_MAX_SPEED_X = 520;
export const BALL_MAX_SPEED_Y = 860;

export const SERVE_DELAY = 1.1;
export const SERVE_SPEED_X = 250;
export const SERVE_SPEED_Y = 420;

export const COLOR_BACKGROUND = '#0b1120';
export const COLOR_COURT_TOP = '#0f172a';
export const COLOR_COURT_BOTTOM = '#1e293b';
export const COLOR_SAND = '#facc15';
export const COLOR_NET = '#94a3b8';
export const COLOR_LINES = '#e2e8f0';

export const TEAM_COLORS: Record<Team, string> = {
  home: '#f97316',
  away: '#38bdf8',
};

export const TEAM_DARK_COLORS: Record<Team, string> = {
  home: '#7c2d12',
  away: '#0f3f5f',
};

export const TEAM_NAMES: Record<Team, string> = {
  home: 'Seaside',
  away: 'Skyline',
};

export const HOME_BOUNDS = { minX: COURT_PADDING, maxX: HALF_WIDTH - 30 };
export const AWAY_BOUNDS = { minX: HALF_WIDTH + 30, maxX: CANVAS_WIDTH - COURT_PADDING };

export function getBounds(team: Team) {
  return team === 'home' ? HOME_BOUNDS : AWAY_BOUNDS;
}
