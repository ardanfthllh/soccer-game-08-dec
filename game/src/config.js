// Stadion Senja — the constants that shape the match: the pitch, the teams,
// the clock and the physics. One place for every number the other modules
// share, so a tweak here changes the whole game the same way.
export const STEP = 1 / 60;
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The pitch sits inside the stands: a border of crowd on every side.
export const PITCH = { x: 96, y: 132, width: 1088, height: 536 };
export const GOAL_MOUTH = 168;
export const GOAL_DEPTH = 30;
export const CROSSBAR_HEIGHT = 52;

// A full match lasts 90 real seconds; the clock shows one minute per second.
export const MATCH_SECONDS = 90;
export const HALF_SECONDS = 45;

export const TEAM_HOME = {
  id: 'home',
  name: 'Merah Senja',
  short: 'SENJA',
  jersey: '#e63946',
  shorts: '#ffffff',
  skin: '#f2c89b',
};
export const TEAM_AWAY = {
  id: 'away',
  name: 'Biru Pantai',
  short: 'PANTAI',
  jersey: '#2a7f9e',
  shorts: '#ffffff',
  skin: '#8d5a3b',
};

export const PLAYER_RADIUS = 14;
export const BALL_RADIUS = 9;
export const PLAYER_BASE_SPEED = 235;
export const PLAYER_SPRINT_SPEED = 315;
export const DRIBBLE_SPEED = 215;
export const GOALKEEPER_SPEED = 230;

// Stamina: sprinting spends it, standing still or walking earns it back.
export const STAMINA_MAX = 100;
export const STAMINA_SPRINT_DRAIN = 26;
export const STAMINA_RECOVER = 13;
export const STAMINA_EXHAUSTED = 18;

// The ball: ground friction, air drag and how hard a lofted shot rises.
export const BALL_FRICTION = 0.62;
export const BALL_AIR_DRAG = 0.12;
export const BALL_GRAVITY = 980;
export const BALL_BOUNCE = 0.42;
export const SHOT_SPEED = 820;
export const SHOT_LOFT = 260;
export const PASS_SPEED = 520;
export const KICKOFF_PAUSE = 1.1;
export const GOAL_CELEBRATION = 2.6;
export const THROWIN_PAUSE = 0.9;

// How close a player must be to own the ball, and how long a press takes it.
export const CONTROL_RADIUS = 24;
export const TACKLE_RADIUS = 20;
export const TACKLE_TIME = 0.6;
export const SHOOT_RANGE = 350;
export const GOALKEEPER_CATCH_RADIUS = 20;

export const BEST_KEY = 'stadion-senja-best-difference';
