// Stadion Senja — everything the eye sees: the stands and their crowd, the
// striped pitch with its markings, the two goals, the players and the ball,
// the scoreboard, the stamina bar and the title, pause and full-time
// screens. Pure canvas 2D, no images, so the game needs no asset files.
import {
  BALL_RADIUS, CANVAS_HEIGHT, CANVAS_WIDTH, GOAL_DEPTH, GOAL_MOUTH, PITCH,
  PLAYER_RADIUS, STAMINA_MAX, TEAM_AWAY, TEAM_HOME,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CROWD_COLORS = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8edeb', '#ff9f1c', '#8338ec', '#90be6d'];
const STAND_TOP = 78;
const STAND_BOTTOM = 700;

function hashNoise(index, salt) {
  let value = (index * 2654435761 + salt * 40503) >>> 0;
  value ^= value >>> 13;
  value = Math.imul(value, 0x5bd1e995);
  value ^= value >>> 15;
  return (value >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  // The crowd is fixed for the life of the page: each spectator keeps a seat,
  // a colour and a jump phase, so the stands look alive without flickering.
  const crowd = [];
  for (let i = 0; i < 900; i += 1) {
    const band = i % 4;
    let x;
    let y;
    if (band === 0) {
      x = 20 + hashNoise(i, 1) * (CANVAS_WIDTH - 40);
      y = 8 + hashNoise(i, 2) * (STAND_TOP - 16);
    } else if (band === 1) {
      x = 20 + hashNoise(i, 3) * (CANVAS_WIDTH - 40);
      y = STAND_BOTTOM + 12 + hashNoise(i, 4) * 62;
    } else if (band === 2) {
      x = 8 + hashNoise(i, 5) * 62;
      y = STAND_TOP + hashNoise(i, 6) * (STAND_BOTTOM - STAND_TOP);
    } else {
      x = CANVAS_WIDTH - 70 + hashNoise(i, 7) * 62;
      y = STAND_TOP + hashNoise(i, 8) * (STAND_BOTTOM - STAND_TOP);
    }
    crowd.push({
      x,
      y,
      color: CROWD_COLORS[Math.floor(hashNoise(i, 9) * CROWD_COLORS.length)],
      phase: hashNoise(i, 10) * Math.PI * 2,
      size: 3 + hashNoise(i, 11) * 2.5,
    });
  }

  function drawStands(state, time) {
    ctx.fillStyle = '#101828';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    // Floodlight glow at the corners.
    const glow = ctx.createRadialGradient(90, 40, 10, 90, 40, 260);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 340, 260);
    const glowRight = ctx.createRadialGradient(CANVAS_WIDTH - 90, 40, 10, CANVAS_WIDTH - 90, 40, 260);
    glowRight.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
    glowRight.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glowRight;
    ctx.fillRect(CANVAS_WIDTH - 340, 0, 340, 260);
    // The crowd: dots that jump when the excitement is high.
    const excitement = state.crowdExcite;
    for (const person of crowd) {
      const jump = excitement > 0.05 ? Math.abs(Math.sin(time * 7 + person.phase)) * excitement * 9 : 0;
      ctx.fillStyle = person.color;
      ctx.beginPath();
      ctx.arc(person.x, person.y - jump, person.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPitch() {
    // Mowing stripes.
    const stripes = 11;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3e';
      ctx.fillRect(PITCH.x + (PITCH.width / stripes) * i, PITCH.y, PITCH.width / stripes + 1, PITCH.height);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    const cx = PITCH.x + PITCH.width / 2;
    const cy = PITCH.y + PITCH.height / 2;
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(cx, PITCH.y);
    ctx.lineTo(cx, PITCH.y + PITCH.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes, spots and arcs, both ends.
    for (const side of [0, 1]) {
      const left = side === 0;
      const edge = left ? PITCH.x : PITCH.x + PITCH.width;
      const dir = left ? 1 : -1;
      ctx.strokeRect(left ? PITCH.x : PITCH.x + PITCH.width - 150, cy - 190, 150, 380);
      ctx.strokeRect(left ? PITCH.x : PITCH.x + PITCH.width - 62, cy - 110, 62, 220);
      ctx.beginPath();
      ctx.arc(edge + dir * 150, cy, 78, left ? -Math.PI / 3 : Math.PI - Math.PI / 3, left ? Math.PI / 3 : Math.PI + Math.PI / 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(edge + dir * 104, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Corner arcs.
    for (const [cornerX, cornerY, start] of [
      [PITCH.x, PITCH.y, 0],
      [PITCH.x + PITCH.width, PITCH.y, Math.PI / 2],
      [PITCH.x + PITCH.width, PITCH.y + PITCH.height, Math.PI],
      [PITCH.x, PITCH.y + PITCH.height, -Math.PI / 2],
    ]) {
      ctx.beginPath();
      ctx.arc(cornerX, cornerY, 14, start, start + Math.PI / 2);
      ctx.stroke();
    }
  }

  function drawGoals() {
    const cy = PITCH.y + PITCH.height / 2;
    for (const side of [0, 1]) {
      const left = side === 0;
      const mouthX = left ? PITCH.x : PITCH.x + PITCH.width;
      const netX = left ? mouthX - GOAL_DEPTH : mouthX;
      // Net: a pale mesh behind the mouth.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(netX, cy - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i += 1) {
        const x = netX + (GOAL_DEPTH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(x, cy - GOAL_MOUTH / 2);
        ctx.lineTo(x, cy + GOAL_MOUTH / 2);
        ctx.stroke();
      }
      for (let i = 0; i <= 6; i += 1) {
        const y = cy - GOAL_MOUTH / 2 + (GOAL_MOUTH / 6) * i;
        ctx.beginPath();
        ctx.moveTo(netX, y);
        ctx.lineTo(netX + GOAL_DEPTH, y);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(mouthX, cy - GOAL_MOUTH / 2);
      ctx.lineTo(mouthX, cy + GOAL_MOUTH / 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mouthX, cy - GOAL_MOUTH / 2, 5, 0, Math.PI * 2);
      ctx.arc(mouthX, cy + GOAL_MOUTH / 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawShadow(x, y, radius, height) {
    const scale = Math.max(0.35, 1 - height / 260);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.28 * scale})`;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * scale, radius * 0.45 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(player, isControlled, hasBall) {
    const team = player.team === 'home' ? TEAM_HOME : TEAM_AWAY;
    drawShadow(player.x, player.y + PLAYER_RADIUS * 0.8, PLAYER_RADIUS, 0);
    if (isControlled) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 7, 0, Math.PI * 2);
      ctx.stroke();
      // Stamina bar above the controlled player.
      const barWidth = 44;
      const ratio = player.stamina / STAMINA_MAX;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(player.x - barWidth / 2, player.y - PLAYER_RADIUS - 16, barWidth, 6);
      ctx.fillStyle = ratio > 0.35 ? '#06d6a0' : '#ef476f';
      ctx.fillRect(player.x - barWidth / 2, player.y - PLAYER_RADIUS - 16, barWidth * ratio, 6);
    }
    // Body: jersey circle, shorts band and head.
    ctx.fillStyle = team.jersey;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.shorts;
    ctx.fillRect(player.x - PLAYER_RADIUS, player.y + 2, PLAYER_RADIUS * 2, 6);
    ctx.fillStyle = team.skin;
    ctx.beginPath();
    ctx.arc(player.x + player.fx * 3, player.y - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    // Facing tick and shirt number.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(player.x + player.fx * (PLAYER_RADIUS + 6), player.y + player.fy * (PLAYER_RADIUS + 6));
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y + 1);
    if (hasBall) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(player.x, player.y - PLAYER_RADIUS - 22, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBall(ball, time) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 380) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ball.x - (ball.vx / speed) * 26, ball.y - ball.z - (ball.vy / speed) * 26);
      ctx.lineTo(ball.x - ball.z * 0, ball.y - ball.z);
      ctx.stroke();
    }
    drawShadow(ball.x, ball.y + BALL_RADIUS * 0.7, BALL_RADIUS + 2, ball.z);
    const y = ball.y - ball.z;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Black patches, spinning slowly with the roll.
    const spin = time * 2 + ball.x * 0.01;
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(spin) * 4, y + Math.sin(spin) * 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x - Math.cos(spin + 1.2) * 4, y - Math.sin(spin + 1.2) * 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawConfetti(state) {
    for (const piece of state.confetti) {
      ctx.globalAlpha = Math.max(0, Math.min(1, piece.life));
      ctx.fillStyle = piece.color;
      ctx.fillRect(piece.x, piece.y, piece.size, piece.size * 0.6);
    }
    ctx.globalAlpha = 1;
  }

  function drawScoreboard(state, clockText) {
    const boardWidth = 560;
    const boardX = (CANVAS_WIDTH - boardWidth) / 2;
    ctx.fillStyle = 'rgba(10, 16, 28, 0.92)';
    ctx.fillRect(boardX, 10, boardWidth, 58);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.strokeRect(boardX, 10, boardWidth, 58);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = TEAM_HOME.jersey;
    ctx.fillRect(boardX + 10, 20, 16, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(TEAM_HOME.short, boardX + 36, 40);
    ctx.fillStyle = TEAM_AWAY.jersey;
    ctx.fillRect(boardX + boardWidth - 26, 20, 16, 38);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(TEAM_AWAY.short, boardX + boardWidth - 36, 40);
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`${state.scoreHome}  :  ${state.scoreAway}`, CANVAS_WIDTH / 2, 38);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`${clockText}   ·   BABAK ${state.half}`, CANVAS_WIDTH / 2, 60);
  }

  function drawHud(state) {
    ctx.fillStyle = 'rgba(10, 16, 28, 0.85)';
    ctx.fillRect(16, CANVAS_HEIGHT - 46, 620, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WASD / Panah: gerak   ·   Shift: sprint   ·   Spasi: tembak   ·   X: oper   ·   Klik: tembak ke arah klik   ·   P: jeda', 28, CANVAS_HEIGHT - 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('Stadion Senja · 5 lawan 5 · 90 detik', CANVAS_WIDTH - 20, CANVAS_HEIGHT - 30);
  }

  function drawBanner(state) {
    if (!state.banner || state.bannerTime <= 0) return;
    const alpha = Math.min(1, state.bannerTime * 2);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.strokeText(state.banner, CANVAS_WIDTH / 2, 300);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(state.banner, CANVAS_WIDTH / 2, 300);
    ctx.globalAlpha = 1;
  }

  function dimScreen() {
    ctx.fillStyle = 'rgba(6, 10, 20, 0.72)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  function drawTitle(state, best) {
    dimScreen();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText('STADION SENJA', CANVAS_WIDTH / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillText('Sepak bola 5 lawan 5 — 90 detik, satu babak, tanpa ampun.', CANVAS_WIDTH / 2, 315);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#cdd5e1';
    ctx.fillText('Kamu mengendalikan pemain berlingkar kuning — yang paling dekat dengan bola.', CANVAS_WIDTH / 2, 360);
    ctx.fillText('Oper dengan X, tembak dengan Spasi atau klik ke arah gawang.', CANVAS_WIDTH / 2, 392);
    ctx.fillText('Sprint menguras stamina: habis, larimu melambat.', CANVAS_WIDTH / 2, 424);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Tekan SPASI atau KLIK untuk mulai', CANVAS_WIDTH / 2, 500);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px system-ui, sans-serif';
    const bestLine = best > 0 ? `Selisih gol terbaikmu: +${best}` : 'Belum ada kemenangan — cetak gol sebanyak-banyaknya!';
    ctx.fillText(bestLine, CANVAS_WIDTH / 2, 552);
    ctx.fillStyle = '#8b98ab';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Merah Senja (kamu) vs Biru Pantai  ·  dibuat orisinal untuk make.fun', CANVAS_WIDTH / 2, 600);
  }

  function drawPaused() {
    dimScreen();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('JEDA', CANVAS_WIDTH / 2, 330);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#cdd5e1';
    ctx.fillText('Tekan P atau Spasi untuk lanjut main.', CANVAS_WIDTH / 2, 390);
  }

  function drawOver(state, best) {
    dimScreen();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const home = state.scoreHome;
    const away = state.scoreAway;
    const result = home > away ? 'MENANG!' : home < away ? 'KALAH' : 'IMBANG';
    const resultColor = home > away ? '#06d6a0' : home < away ? '#ef476f' : '#ffd166';
    ctx.fillStyle = resultColor;
    ctx.font = 'bold 68px system-ui, sans-serif';
    ctx.fillText(`FULL TIME — ${result}`, CANVAS_WIDTH / 2, 240);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(`${TEAM_HOME.name}  ${home} : ${away}  ${TEAM_AWAY.name}`, CANVAS_WIDTH / 2, 330);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#cdd5e1';
    const summary = home > away
      ? `Selisih +${home - away} — penonton bersorak untuk Merah Senja!`
      : home < away
        ? `Selisih ${home - away} — Biru Pantai lebih tajam hari ini.`
        : 'Tanpa pemenang — dua tim sama kuat di Stadion Senja.';
    ctx.fillText(summary, CANVAS_WIDTH / 2, 392);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Tekan SPASI atau KLIK untuk main lagi', CANVAS_WIDTH / 2, 480);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Selisih gol terbaikmu: ${best > 0 ? `+${best}` : 'belum ada kemenangan'}`, CANVAS_WIDTH / 2, 532);
  }

  function draw(state, screen, best, clockText, time) {
    drawStands(state, time);
    drawPitch();
    drawGoals();
    // Players behind the ball read better; the ball is drawn last.
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const player of sorted) {
      drawPlayer(player, player.id === state.controlledId && screen === SCREEN_PLAY, state.ball.owner === player);
    }
    drawBall(state.ball, time);
    drawConfetti(state);
    if (state.goalFlash > 0) {
      ctx.fillStyle = `rgba(255, 209, 102, ${state.goalFlash * 0.12})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
    drawScoreboard(state, clockText);
    if (screen === SCREEN_PLAY) {
      drawHud(state);
      drawBanner(state);
    } else if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state);
      drawPaused();
    } else if (screen === SCREEN_OVER) {
      drawOver(state, best);
    }
  }

  return { draw };
}
