// Stadion Senja — the screenshot scenes behind ?shot=start|play|end. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (chase the ball, carry it toward the
// far goal, shoot once inside range), so the frame is what a short match
// really looks like and the same seed always gives the same frame.
import { PITCH, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 32;
const MATCH_LIMIT_SECONDS = 170;
const SHOOT_DISTANCE = 400;

/** The autopilot's control for one step: where the human player runs and when it shoots. */
function autopilotControl(state) {
  const ball = state.ball;
  const controlled = state.players.find((p) => p.id === state.controlledId);
  const control = { mx: 0, my: 0, sprint: false, shoot: false, pass: false, shootAt: null, mouseX: 0, mouseY: 0, mouseInside: false };
  if (!controlled) return control;
  const awayGoalX = PITCH.x + PITCH.width;
  const centreY = PITCH.y + PITCH.height / 2;
  if (ball.owner && ball.owner.team === 'home' && ball.owner.role === 'GK') {
    // Our keeper has it: spread upfield to receive the clearance instead of
    // crowding the box, where a pass would come straight back.
    control.mx = PITCH.x + PITCH.width * 0.7 - controlled.x;
    control.my = centreY - controlled.y;
    const length = Math.hypot(control.mx, control.my) || 1;
    control.mx /= length;
    control.my /= length;
    return control;
  }
  if (ball.owner === controlled) {
    const distanceToGoal = Math.hypot(awayGoalX - controlled.x, centreY - controlled.y);
    if (distanceToGoal < SHOOT_DISTANCE) {
      control.shoot = true;
      control.shootAt = { x: awayGoalX, y: centreY + (controlled.y > centreY ? -60 : 60) };
      return control;
    }
    // Pressed by a defender: lay it off to a team-mate upfield instead of
    // dribbling into the tackle.
    let nearestOpponent = null;
    let nearestDistance = Infinity;
    for (const player of state.players) {
      if (player.team === 'home') continue;
      const distance = Math.hypot(player.x - controlled.x, player.y - controlled.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestOpponent = player;
      }
    }
    if (nearestOpponent && nearestDistance < 30) {
      control.pass = true;
      control.mouseX = awayGoalX;
      control.mouseY = centreY;
      control.mouseInside = true;
      return control;
    }
    control.mx = awayGoalX - controlled.x;
    control.my = centreY - controlled.y;
    // Sprint only while there is stamina to spend: burning it all on the
    // run up leaves nothing to beat the last defender with.
    control.sprint = controlled.stamina > 25;
  } else {
    control.mx = ball.x - controlled.x;
    control.my = ball.y - controlled.y;
    // Only chase at full pace when the ball is close; otherwise save the legs.
    control.sprint = Math.hypot(ball.x - controlled.x, ball.y - controlled.y) < 150;
  }
  const length = Math.hypot(control.mx, control.my) || 1;
  control.mx /= length;
  control.my /= length;
  return control;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best goal difference
 * to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilotControl(world.state));
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? MATCH_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    world.step(STEP, autopilotControl(world.state));
    if (world.state.phase === 'over') break;
  }
  const over = world.state.phase === 'over';
  const difference = world.state.scoreHome - world.state.scoreAway;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.max(0, difference) };
}
