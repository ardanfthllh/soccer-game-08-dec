// Stadion Senja — the match itself: players, the ball, the clock, goals and
// the other team's brain. A fixed-step world: main.js calls step() with
// 1/60 s and the control of the human player, and step() returns which
// events happened (a goal, full time, a kick) so the shell can play sounds.
import {
  BALL_AIR_DRAG, BALL_BOUNCE, BALL_FRICTION, BALL_GRAVITY, BALL_RADIUS,
  CANVAS_HEIGHT, CONTROL_RADIUS, CROSSBAR_HEIGHT, DRIBBLE_SPEED,
  GOALKEEPER_CATCH_RADIUS, GOALKEEPER_SPEED, GOAL_CELEBRATION, GOAL_DEPTH,
  GOAL_MOUTH, KICKOFF_PAUSE, MATCH_SECONDS, PASS_SPEED, PITCH, PLAYER_BASE_SPEED,
  PLAYER_RADIUS, PLAYER_SPRINT_SPEED, SHOOT_RANGE, SHOT_LOFT, SHOT_SPEED,
  STAMINA_EXHAUSTED, STAMINA_MAX, STAMINA_RECOVER, STAMINA_SPRINT_DRAIN,
  STEP, TACKLE_RADIUS, TACKLE_TIME, TEAM_AWAY, TEAM_HOME,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_OVER = 4;
export const EVENT_KICK = 8;
export const EVENT_WHISTLE = 16;
export const EVENT_CHEER = 32;

const ROLES = ['GK', 'DF', 'DF', 'MF', 'FW'];
const CONFETTI_COLORS = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffffff'];

/** Where each shirt lines up at kick-off, mirrored for the team that attacks left. */
function formationSpot(team, roleIndex) {
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  const spots = [
    { x: PITCH.x + 46, y: cy },
    { x: PITCH.x + 300, y: cy - 165 },
    { x: PITCH.x + 300, y: cy + 165 },
    { x: PITCH.x + 440, y: cy + 40 },
    { x: PITCH.x + 700, y: cy - 70 },
  ];
  const spot = spots[roleIndex];
  if (team === 'home') return { x: spot.x, y: spot.y };
  return { x: PITCH.x + PITCH.width - (spot.x - PITCH.x), y: spot.y };
}

function makePlayer(team, roleIndex, number) {
  const spot = formationSpot(team, roleIndex);
  return {
    id: `${team}-${roleIndex}`,
    team,
    role: ROLES[roleIndex],
    number,
    x: spot.x,
    y: spot.y,
    homeX: spot.x,
    homeY: spot.y,
    vx: 0,
    vy: 0,
    fx: team === 'home' ? 1 : -1,
    fy: 0,
    stamina: STAMINA_MAX,
    sprinting: false,
    pressTime: 0,
    diveX: 0,
    diveY: 0,
  };
}

export function createWorld(random) {
  const state = {
    players: [],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: null, passTarget: null, noPickupPlayer: null, noPickupTime: 0, kickedBy: null, kickGrace: 0, passGrace: 0 },
    scoreHome: 0,
    scoreAway: 0,
    clock: 0,
    half: 1,
    halfShown: false,
    phase: 'kickoff',
    phaseTime: 0,
    banner: '',
    bannerTime: 0,
    goalScorer: null,
    confetti: [],
    crowdExcite: 0,
    controlledId: 'home-4',
    goalFlash: 0,
    keeperHold: 0,
    controlTimer: 0,
  };

  function resetPositions(kickoffTeam) {
    state.players = [];
    for (let i = 0; i < 5; i += 1) {
      state.players.push(makePlayer('home', i, i + 1));
      state.players.push(makePlayer('away', i, i + 1));
    }
    const cx = PITCH.x + PITCH.width / 2;
    const cy = PITCH.y + PITCH.height / 2;
    state.ball.x = cx;
    state.ball.y = cy;
    state.ball.z = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.owner = null;
    state.ball.passTarget = null;
    const kicker = state.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
    // The kick-off taker stands on the centre spot, ball at their feet.
    kicker.x = cx;
    kicker.y = cy;
    state.ball.owner = kicker;
    state.ball.lastTouch = kickoffTeam;
    state.controlledId = 'home-4';
    state.confetti = [];
  }

  function reset() {
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.clock = 0;
    state.half = 1;
    state.halfShown = false;
    state.phase = 'kickoff';
    state.phaseTime = 0;
    state.banner = 'Stadion Senja';
    state.bannerTime = 1.6;
    state.goalScorer = null;
    state.crowdExcite = 0.4;
    state.goalFlash = 0;
    resetPositions('home');
  }

  function goalCentreX(team) {
    return team === 'home' ? PITCH.x + PITCH.width : PITCH.x;
  }

  function centreY() {
    return PITCH.y + PITCH.height / 2;
  }

  function clampPlayer(player) {
    const minX = PITCH.x + PLAYER_RADIUS;
    const maxX = PITCH.x + PITCH.width - PLAYER_RADIUS;
    const minY = PITCH.y + PLAYER_RADIUS;
    const maxY = PITCH.y + PITCH.height - PLAYER_RADIUS;
    player.x = Math.min(maxX, Math.max(minX, player.x));
    player.y = Math.min(maxY, Math.max(minY, player.y));
  }

  function movePlayer(player, dx, dy, dt, speed) {
    const length = Math.hypot(dx, dy);
    if (length < 0.001) {
      player.vx = 0;
      player.vy = 0;
      return;
    }
    const nx = dx / length;
    const ny = dy / length;
    player.fx = nx;
    player.fy = ny;
    player.x += nx * speed * dt;
    player.y += ny * speed * dt;
    clampPlayer(player);
  }

  function speedOf(player) {
    let speed = PLAYER_BASE_SPEED;
    if (player.sprinting && player.stamina > 0) speed = PLAYER_SPRINT_SPEED;
    if (state.ball.owner === player) speed = Math.min(speed, DRIBBLE_SPEED);
    if (player.stamina < STAMINA_EXHAUSTED) speed *= 0.72;
    return speed;
  }

  function drainStamina(player, dt) {
    if (player.sprinting && (player.vx !== 0 || player.vy !== 0)) {
      player.stamina = Math.max(0, player.stamina - STAMINA_SPRINT_DRAIN * dt);
    } else {
      player.stamina = Math.min(STAMINA_MAX, player.stamina + STAMINA_RECOVER * dt);
    }
  }

  function nearestTeammate(player, excludeIds) {
    let best = null;
    let bestDistance = Infinity;
    for (const other of state.players) {
      if (other.team !== player.team || other === player || excludeIds.includes(other.id)) continue;
      const distance = Math.hypot(other.x - player.x, other.y - player.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = other;
      }
    }
    return best;
  }

  function nearestOpponentToBall(team) {
    let best = null;
    let bestDistance = Infinity;
    for (const player of state.players) {
      if (player.team !== team || player.role === 'GK') continue;
      const distance = Math.hypot(player.x - state.ball.x, player.y - state.ball.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = player;
      }
    }
    return best;
  }

  function pickControlled() {
    const chaser = nearestOpponentToBall('home');
    if (chaser) state.controlledId = chaser.id;
  }

  function shootBall(shooter, targetX, targetY, power) {
    const dx = targetX - state.ball.x;
    const dy = targetY - state.ball.y;
    const length = Math.hypot(dx, dy) || 1;
    // A small angular error, the same at any distance: a shot from close in
    // used to swing wildly because the error was divided by the distance.
    const wobble = (random.next() - 0.5) * 0.09;
    const angle = Math.atan2(dy, dx) + wobble;
    const speed = SHOT_SPEED * power;
    state.ball.vx = Math.cos(angle) * speed;
    state.ball.vy = Math.sin(angle) * speed;
    state.ball.vz = SHOT_LOFT * (0.6 + random.next() * 0.7);
    state.ball.owner = null;
    state.ball.passTarget = null;
    state.ball.lastTouch = shooter.team;
    // The shooter cannot snatch their own kick straight back while the ball
    // is still at their feet.
    state.ball.kickedBy = shooter;
    state.ball.kickGrace = 0.35;
    if (Math.abs(targetX - goalCentreX(shooter.team === 'home' ? 'away' : 'home')) < 90) {
      state.crowdExcite = Math.max(state.crowdExcite, 0.55);
    }
  }

  function passBall(passer, aimX, aimY) {
    let best = null;
    let bestScore = -Infinity;
    for (const mate of state.players) {
      if (mate.team !== passer.team || mate === passer) continue;
      const dx = mate.x - passer.x;
      const dy = mate.y - passer.y;
      const distance = Math.hypot(dx, dy) || 1;
      const ax = aimX - passer.x;
      const ay = aimY - passer.y;
      const aimLength = Math.hypot(ax, ay) || 1;
      const alignment = (dx * ax + dy * ay) / (distance * aimLength);
      const forward = passer.team === 'home' ? dx : -dx;
      const score = alignment * 2 + forward / 400 - distance / 900;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return false;
    const dx = best.x - state.ball.x;
    const dy = best.y - state.ball.y;
    const distance = Math.hypot(dx, dy) || 1;
    const lead = 0.22;
    const tx = best.x + best.fx * 30 + best.vx * lead;
    const ty = best.y + best.fy * 30 + best.vy * lead;
    const tdx = tx - state.ball.x;
    const tdy = ty - state.ball.y;
    const tLength = Math.hypot(tdx, tdy) || 1;
    state.ball.vx = (tdx / tLength) * PASS_SPEED;
    state.ball.vy = (tdy / tLength) * PASS_SPEED;
    state.ball.vz = 70;
    state.ball.owner = null;
    state.ball.passTarget = best;
    state.ball.lastTouch = passer.team;
    state.ball.kickedBy = passer;
    state.ball.kickGrace = 0.35;
    // For a moment only the intended receiver can take the pass, so a
    // team-mate (or the keeper) crowded next to the passer cannot steal a
    // ball that was meant to travel upfield.
    state.ball.passGrace = 0.2;
    return true;
  }

  function spawnConfetti(x, y) {
    for (let i = 0; i < 130; i += 1) {
      state.confetti.push({
        x: x + random.range(-30, 30),
        y: y + random.range(-60, 60),
        vx: random.range(-160, 160),
        vy: random.range(-260, -40),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: random.range(3, 7),
        life: random.range(1.2, 2.2),
      });
    }
  }

  function celebrateGoal(scoringTeam) {
    if (scoringTeam === 'home') state.scoreHome += 1;
    else state.scoreAway += 1;
    state.goalScorer = scoringTeam;
    state.banner = scoringTeam === 'home' ? 'GOOOL! Merah Senja!' : 'GOOOL! Biru Pantai!';
    state.bannerTime = GOAL_CELEBRATION;
    state.phase = 'goal';
    state.phaseTime = 0;
    state.crowdExcite = 1;
    state.goalFlash = 1;
    const gx = scoringTeam === 'home' ? PITCH.x + PITCH.width : PITCH.x;
    spawnConfetti(gx, centreY());
  }

  function restartAfterGoal() {
    const conceding = state.goalScorer === 'home' ? 'away' : 'home';
    resetPositions(conceding);
    state.phase = 'kickoff';
    state.phaseTime = 0;
    state.banner = state.scoreHome === state.scoreAway ? 'Skor imbang lagi!' : '';
    state.bannerTime = state.banner ? 1.2 : 0;
  }

  function throwIn(team, x, y) {
    const taker = nearestTeammate(
      { team, x, y },
      [],
    );
    state.ball.x = Math.min(PITCH.x + PITCH.width - 20, Math.max(PITCH.x + 20, x));
    state.ball.y = Math.min(PITCH.y + PITCH.height - 16, Math.max(PITCH.y + 16, y));
    state.ball.z = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.owner = taker;
    state.ball.passTarget = null;
    state.ball.lastTouch = team;
    state.phase = 'kickoff';
    state.phaseTime = 0;
    state.banner = '';
    if (team === 'home') pickControlled();
  }

  function goalKick(team) {
    const keeper = state.players.find((p) => p.team === team && p.role === 'GK');
    state.ball.x = keeper.x + (team === 'home' ? 30 : -30);
    state.ball.y = keeper.y;
    state.ball.z = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.owner = keeper;
    state.ball.passTarget = null;
    state.ball.lastTouch = team;
    state.phase = 'kickoff';
    state.phaseTime = 0;
    state.banner = '';
  }

  function checkBallOut() {
    const ball = state.ball;
    const cy = centreY();
    // Over the goal line inside the mouth and under the bar: a goal. The
    // ball's centre must cross the line, so a ball parked beside the post
    // never counts.
    if (ball.x < PITCH.x && Math.abs(ball.y - cy) < GOAL_MOUTH / 2 && ball.z < CROSSBAR_HEIGHT) {
      celebrateGoal('away');
      return EVENT_GOAL_AWAY | EVENT_CHEER;
    }
    if (ball.x > PITCH.x + PITCH.width && Math.abs(ball.y - cy) < GOAL_MOUTH / 2 && ball.z < CROSSBAR_HEIGHT) {
      celebrateGoal('home');
      return EVENT_GOAL_HOME | EVENT_CHEER;
    }
    // Over the goal line outside the mouth: a goal kick for the defending team.
    if (ball.x < PITCH.x - GOAL_DEPTH || ball.x > PITCH.x + PITCH.width + GOAL_DEPTH) {
      goalKick(ball.x < PITCH.x ? 'home' : 'away');
      return EVENT_NONE;
    }
    // Over a touchline: a throw-in for the team that did not touch it last.
    if (ball.y < PITCH.y || ball.y > PITCH.y + PITCH.height) {
      const team = ball.lastTouch === 'home' ? 'away' : 'home';
      throwIn(team, ball.x, ball.y);
      return EVENT_NONE;
    }
    return EVENT_NONE;
  }

  function stepBall(dt) {
    const ball = state.ball;
    if (ball.owner) {
      const owner = ball.owner;
      ball.x = owner.x + owner.fx * (PLAYER_RADIUS + BALL_RADIUS + 3);
      ball.y = owner.y + owner.fy * (PLAYER_RADIUS + BALL_RADIUS + 3);
      ball.z = 0;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      return EVENT_NONE;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    ball.vz -= BALL_GRAVITY * dt;
    const drag = ball.z > 1 ? BALL_AIR_DRAG : BALL_FRICTION;
    const slow = Math.max(0, 1 - drag * dt * 3);
    ball.vx *= slow;
    ball.vy *= slow;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 90) ball.vz = -ball.vz * BALL_BOUNCE;
      else ball.vz = 0;
    }
    if (Math.hypot(ball.vx, ball.vy) < 12 && ball.z === 0) {
      ball.vx = 0;
      ball.vy = 0;
    }
    return checkBallOut();
  }

  function tryPickup() {
    const ball = state.ball;
    if (ball.owner) return;
    if (ball.noPickupTime > 0) ball.noPickupTime -= STEP;
    if (ball.kickGrace > 0) ball.kickGrace -= STEP;
    if (ball.passGrace > 0) ball.passGrace -= STEP;
    const speed = Math.hypot(ball.vx, ball.vy);
    for (const player of state.players) {
      if (ball.noPickupTime > 0 && player === ball.noPickupPlayer) continue;
      if (ball.kickGrace > 0 && player === ball.kickedBy) continue;
      // While a pass is fresh, only its intended receiver can take it.
      if (ball.passGrace > 0 && ball.passTarget && player !== ball.passTarget) continue;
      // A keeper never collects a team-mate's pass that was meant for
      // someone else: that is what kept the ball bouncing around the box.
      if (player.role === 'GK' && ball.passTarget && ball.passTarget !== player && ball.lastTouch === player.team) continue;
      // A pass in flight is the receiver's to meet: anyone else must be
      // right on its line to cut it out.
      const isPass = ball.passTarget !== null && speed > 300;
      const interceptRange = isPass && ball.passTarget !== player ? 14 : CONTROL_RADIUS;
      const distance = Math.hypot(player.x - ball.x, player.y - ball.y);
      const isKeeper = player.role === 'GK';
      const catchRange = isKeeper ? GOALKEEPER_CATCH_RADIUS : interceptRange;
      if (distance < catchRange && (speed < 560 || (isKeeper && speed < 950))) {
        ball.owner = player;
        ball.passTarget = null;
        ball.passGrace = 0;
        ball.lastTouch = player.team;
        ball.kickedBy = null;
        ball.kickGrace = 0;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        if (player.team === 'home' && player.role !== 'GK') state.controlledId = player.id;
        return;
      }
    }
  }

  function applyTackle(dt) {
    const ball = state.ball;
    if (!ball.owner) return;
    const owner = ball.owner;
    for (const player of state.players) {
      if (player.team === owner.team) continue;
      const distance = Math.hypot(player.x - owner.x, player.y - owner.y);
      if (player.role === 'GK') {
        // A keeper smothers the ball at an attacker's feet instead of
        // watching them walk it in.
        if (distance < 30) {
          owner.pressTime = 0;
          ball.owner = player;
          ball.passTarget = null;
          ball.lastTouch = player.team;
          ball.kickedBy = null;
          ball.kickGrace = 0;
          ball.vx = 0;
          ball.vy = 0;
          ball.vz = 0;
        }
        continue;
      }
      if (distance < TACKLE_RADIUS) {
        owner.pressTime += dt;
        if (owner.pressTime > TACKLE_TIME) {
          owner.pressTime = 0;
          ball.owner = null;
          ball.passTarget = null;
          ball.vx = (player.x - owner.x) * 6 + random.range(-60, 60);
          ball.vy = (player.y - owner.y) * 6 + random.range(-60, 60);
          ball.vz = 50;
          ball.lastTouch = player.team;
          // Only the tackled player is kept off the loose ball for a moment:
          // blocking their whole team also kept the keeper from saving the
          // shot that followed the tackle.
          ball.noPickupPlayer = owner;
          ball.noPickupTime = 0.45;
        }
        return;
      }
    }
    owner.pressTime = Math.max(0, owner.pressTime - dt * 2);
  }

  // A goalkeeper who has held the ball a moment punts it upfield to a
  // team-mate, so play never stalls on a keeper who will not move.
  function keeperDistribute(dt) {
    const ball = state.ball;
    if (!ball.owner || ball.owner.role !== 'GK') {
      state.keeperHold = 0;
      return EVENT_NONE;
    }
    state.keeperHold += dt;
    if (state.keeperHold < 0.8) return EVENT_NONE;
    state.keeperHold = 0;
    const keeper = ball.owner;
    // Clear it upfield to the most advanced team-mate, not the nearest one:
    // the nearest is often the player who chased the ball into the box, and
    // the punt would come straight back.
    let mate = null;
    let bestAdvance = -Infinity;
    for (const other of state.players) {
      if (other.team !== keeper.team || other === keeper) continue;
      const advance = keeper.team === 'home' ? other.x : -other.x;
      if (advance > bestAdvance) {
        bestAdvance = advance;
        mate = other;
      }
    }
    if (!mate) return EVENT_NONE;
    const dx = mate.x - ball.x;
    const dy = mate.y - ball.y;
    const length = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / length) * PASS_SPEED;
    ball.vy = (dy / length) * PASS_SPEED;
    ball.vz = 170;
    ball.owner = null;
    ball.passTarget = mate;
    ball.lastTouch = keeper.team;
    ball.kickedBy = keeper;
    ball.kickGrace = 0.35;
    ball.passGrace = 0.2;
    return EVENT_KICK;
  }

  function goalkeeperBrain(keeper, dt) {
    const ball = state.ball;
    const cy = centreY();
    const ownGoalX = keeper.team === 'home' ? PITCH.x : PITCH.x + PITCH.width;
    const lineX = keeper.team === 'home' ? ownGoalX + 26 : ownGoalX - 26;
    let targetX = lineX;
    let targetY = Math.min(cy + GOAL_MOUTH / 2 - 10, Math.max(cy - GOAL_MOUTH / 2 + 10, ball.y));
    const ballComing = ball.owner === null && Math.hypot(ball.vx, ball.vy) > 300;
    const towardsGoal = keeper.team === 'home' ? ball.vx < 0 : ball.vx > 0;
    if (ballComing && towardsGoal && Math.abs(ball.x - ownGoalX) < 200) {
      // A shot is flying in: hold the line and dive across to where the ball
      // will cross it, instead of rushing out to meet it. The dive is a
      // guess, so a well-placed shot sometimes beats the keeper.
      const timeToGoal = Math.abs(ball.x - ownGoalX) / Math.max(Math.abs(ball.vx), 1);
      const predictedY = ball.y + ball.vy * timeToGoal;
      const guessError = (random.next() - 0.5) * 70;
      targetX = lineX;
      targetY = Math.min(cy + GOAL_MOUTH / 2 - 6, Math.max(cy - GOAL_MOUTH / 2 + 6, predictedY + guessError));
    } else if (ball.owner === keeper) {
      targetX = lineX;
      targetY = cy;
    } else {
      // Otherwise the keeper only shades toward the ball's line, so a shot
      // placed in a corner still beats them.
      targetY = cy + (ball.y - cy) * 0.35;
    }
    const dx = targetX - keeper.x;
    const dy = targetY - keeper.y;
    movePlayer(keeper, dx, dy, dt, GOALKEEPER_SPEED);
  }

  function outfieldBrain(player, dt) {
    const ball = state.ball;
    const isAway = player.team === 'away';
    const attackGoalX = isAway ? PITCH.x : PITCH.x + PITCH.width;
    const ownGoalX = isAway ? PITCH.x + PITCH.width : PITCH.x;
    const cy = centreY();

    if (ball.owner === player) {
      // Carry it toward goal, shoot once inside range, aiming at a corner.
      const distanceToGoal = Math.hypot(attackGoalX - player.x, cy - player.y);
      if (distanceToGoal < SHOOT_RANGE && random.next() < 0.09) {
        const corner = (random.next() < 0.5 ? -1 : 1) * random.range(55, 75);
        shootBall(player, attackGoalX, cy + corner, 0.9 + random.next() * 0.2);
        return;
      }
      // Pressed hard by a defender: lay it off to a team-mate instead of
      // running into the tackle.
      const presser = nearestOpponentToBall(player.team === 'home' ? 'away' : 'home');
      const pressure = presser ? Math.hypot(presser.x - player.x, presser.y - player.y) : Infinity;
      if (pressure < 45 && random.next() < 0.02) {
        passBall(player, attackGoalX, cy);
        return;
      }
      const jitter = random.range(-0.25, 0.25);
      movePlayer(player, attackGoalX - player.x, cy - player.y + jitter * 200, dt, speedOf(player));
      return;
    }

    if (ball.owner && ball.owner.team === player.team) {
      // A pass is coming to this player: meet the ball instead of holding a
      // support spot, so passes connect instead of rolling past.
      if (ball.passTarget === player) {
        movePlayer(player, ball.x - player.x, ball.y - player.y, dt, speedOf(player));
        return;
      }
      // Support: drift to a spot ahead of the carrier, spread across the pitch.
      const carrier = ball.owner;
      const ahead = isAway ? -160 : 160;
      const lane = (player.number % 2 === 0 ? -1 : 1) * 130;
      const tx = Math.min(PITCH.x + PITCH.width - 60, Math.max(PITCH.x + 60, carrier.x + ahead));
      const ty = Math.min(PITCH.y + PITCH.height - 60, Math.max(PITCH.y + 60, carrier.y + lane));
      movePlayer(player, tx - player.x, ty - player.y, dt, speedOf(player) * 0.8);
      return;
    }

    if (ball.owner && ball.owner.team !== player.team) {
      // Defend: the nearest outfield player presses the carrier, the rest
      // drop between the ball and their own goal. The presser chases the
      // carrier's feet, not the ball ahead of them, so it can actually reach
      // tackling range.
      const chaser = nearestOpponentToBall(player.team);
      if (chaser === player) {
        // The presser runs a little harder than a normal run, so a dribbler
        // cannot simply outpace the nearest defender.
        movePlayer(player, ball.owner.x - player.x, ball.owner.y - player.y, dt, speedOf(player) * 1.12);
      } else {
        const tx = (ball.x + ownGoalX) / 2 + (player.homeX - (PITCH.x + PITCH.width / 2)) * 0.3;
        const ty = (ball.y + cy) / 2 + (player.homeY - cy) * 0.3;
        movePlayer(player, tx - player.x, ty - player.y, dt, speedOf(player) * 0.75);
      }
      return;
    }

    // Loose ball: the nearest outfield player chases it, the rest hold shape.
    const chaser = nearestOpponentToBall(player.team);
    if (chaser === player) {
      movePlayer(player, ball.x - player.x, ball.y - player.y, dt, speedOf(player) * 1.12);
    } else {
      movePlayer(player, player.homeX - player.x, player.homeY - player.y, dt, speedOf(player) * 0.6);
    }
  }

  function stepConfetti(dt) {
    for (const piece of state.confetti) {
      piece.vy += 320 * dt;
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.life -= dt;
    }
    state.confetti = state.confetti.filter((piece) => piece.life > 0 && piece.y < CANVAS_HEIGHT + 20);
  }

  function humanControl(player, control, dt) {
    player.sprinting = control.sprint && player.stamina > 0;
    movePlayer(player, control.mx, control.my, dt, speedOf(player));
    if (state.ball.owner !== player) return EVENT_NONE;
    if (control.pass) {
      const aimX = control.mouseInside ? control.mouseX : player.x + player.fx * 200;
      const aimY = control.mouseInside ? control.mouseY : player.y + player.fy * 200;
      if (passBall(player, aimX, aimY)) return EVENT_KICK;
      return EVENT_NONE;
    }
    if (control.shoot) {
      let targetX;
      let targetY;
      if (control.shootAt) {
        targetX = control.shootAt.x;
        targetY = control.shootAt.y;
      } else {
        targetX = goalCentreX(player.team === 'home' ? 'away' : 'home');
        targetY = centreY() + random.range(-46, 46);
      }
      shootBall(player, targetX, targetY, 1);
      return EVENT_KICK;
    }
    return EVENT_NONE;
  }

  function step(dt, control) {
    let events = EVENT_NONE;
    state.goalFlash = Math.max(0, state.goalFlash - dt * 0.8);
    state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.22);
    if (state.bannerTime > 0) state.bannerTime -= dt;
    stepConfetti(dt);

    if (state.phase === 'over') return EVENT_NONE;

    if (state.phase === 'goal') {
      state.phaseTime += dt;
      if (state.phaseTime >= GOAL_CELEBRATION) restartAfterGoal();
      return EVENT_NONE;
    }

    if (state.phase === 'kickoff') {
      state.phaseTime += dt;
      if (state.phaseTime >= KICKOFF_PAUSE) {
        state.phase = 'play';
        state.phaseTime = 0;
      }
      return EVENT_NONE;
    }

    // Play: the clock runs, half-time flips the banner at 45 seconds.
    state.clock += dt;
    if (state.clock >= MATCH_SECONDS) {
      state.clock = MATCH_SECONDS;
      state.phase = 'over';
      state.banner = '';
      return EVENT_OVER | EVENT_WHISTLE;
    }
    if (state.clock >= MATCH_SECONDS / 2 && state.half === 1) {
      state.half = 2;
      if (!state.halfShown) {
        state.halfShown = true;
        state.banner = 'Babak kedua — 45 menit lagi!';
        state.bannerTime = 1.8;
      }
    }

    const controlled = state.players.find((p) => p.id === state.controlledId);
    // While the other team has the ball (or it is loose), hand control to
    // the home outfield player nearest the ball every so often, so the human
    // is always the one who can actually reach it.
    state.controlTimer += dt;
    if (state.controlTimer > 0.75 && (!state.ball.owner || state.ball.owner.team === 'away')) {
      state.controlTimer = 0;
      pickControlled();
    }
    for (const player of state.players) {
      player.sprinting = false;
      if (player.role === 'GK') goalkeeperBrain(player, dt);
      else if (player === controlled) events |= humanControl(player, control, dt);
      else outfieldBrain(player, dt);
      drainStamina(player, dt);
    }

    events |= stepBall(dt);
    events |= keeperDistribute(dt);
    tryPickup();
    applyTackle(dt);
    return events;
  }

  reset();

  return {
    state,
    reset,
    step,
    pickControlled,
    clockText() {
      const minutes = Math.floor(state.clock);
      const seconds = Math.floor((state.clock - minutes) * 60);
      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    },
  };
}
