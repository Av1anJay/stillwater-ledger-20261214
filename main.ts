// Stillwater Ledger — submission assembler (Node 22, zero dependencies).
//
// The game itself is plain static files under game/ (HTML + ES modules,
// playable offline in a desktop browser). This script is only the hand-in
// step: it copies game/ and screenshots/ into the destination folder and
// drops a dossier.json next to them, built by the kit's vendored helper
// (vendor/makefun-game.ts, untouched). The dossier — screenshots plus a
// source outline — is what the judge actually reads.
//
// The grader mounts its destination at /output. For a local rehearsal,
// redirect it somewhere disposable:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// To play instead of packaging, run `node serve.ts` (http://localhost:8080).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Anchor every path to this file's folder so cwd never matters.
const entryHome = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Same ceilings the scorer enforces, so a local run fails exactly where
// the grader would: at most 993 game files totalling 48 MiB, paths up to
// 1000 bytes, up to 4 screenshots of 256 KiB each, 160 KiB of dossier text.
const ceilings: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Lay out the payload first — game tree, then screenshots (that folder is
// optional, hence the existence check before copying).
mkdirSync(destination, { recursive: true });
cpSync(join(entryHome, 'game'), join(destination, 'game'), { recursive: true });
mkdirSync(join(destination, 'screenshots'), { recursive: true });
if (existsSync(join(entryHome, 'screenshots'))) {
  cpSync(join(entryHome, 'screenshots'), join(destination, 'screenshots'), { recursive: true });
}

// Dossier goes last, after everything it describes is already in place.
try {
  const dossier = buildDossier(destination, ceilings);
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log(`Stillwater Ledger packaged and ready: game, screenshots, dossier.json (${dossier.byteLength} bytes) -> ${destination}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The helper stops at its first refusal; report why and exit nonzero.
  console.error(`Stillwater Ledger packaging refused: ${err.message}`);
  process.exitCode = 1;
}
