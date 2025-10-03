export type Team = 'home' | 'away';
export type Role = 'front' | 'back';

export type InputState = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  setHeld: boolean;
  setPressed: boolean;
};

export type Player = {
  id: string;
  team: Team;
  role: Role;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  onGround: boolean;
  facing: 1 | -1;
  animationTimer: number;
};

export type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  prevX: number;
  prevY: number;
  radius: number;
  lastTouchedBy: Team | null;
  contactTimer: number;
  airborneTimer: number;
};

export type ServePhase = 'idle' | 'toss' | 'strike';

export type GameScore = Record<Team, number>;

export type GameState = {
  players: Player[];
  ball: Ball;
  score: GameScore;
  rallyActive: boolean;
  serveTeam: Team;
  rallyCountdown: number;
  touches: Record<Team, number>;
  uiDirty: boolean;
  matchPoint: Team | null;
  winningTeam: Team | null;
  activePlayerId: string;
  awaitingServe: boolean;
  servePhase: ServePhase;
  serveTimer: number;
  simAccumulator: number;
};
