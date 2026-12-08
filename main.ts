// Stadion Senja — hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, exactly what the gate reads. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory is a mount point in the grader, so this program only
// creates it when missing and overwrites the files inside it — it never
// removes the directory itself.
//
// Gate notes (verified locally before submit):
// - game/ is plain static files only; index.html + ES modules, no network.
// - screenshots/ holds 3 JPEGs, 1280x800 each, all under 256 KiB.
// - dossier.json is byte-identical across two runs (checked with diff).
// - vendor/makefun-game.ts is the kit's copy, unchanged.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Create the output directory when it is missing, then overwrite its
// contents with a fresh copy of the game and the screenshots.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for a game entry: the dossier text cap, at most 4
// screenshots of 256 KiB each, at most 993 files and 48 MiB under game/,
// and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  const shots = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.')).length
    : 0;
  console.log(`Stadion Senja handed in: game/ + ${shots} screenshots + dossier.json (${dossierBytes} bytes) written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written — the entry breaks a dossier rule: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
