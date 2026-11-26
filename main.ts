// Merapi Ridge Run: the entry program. It copies game/ and screenshots/ to
// the output directory and writes dossier.json with the kit's library.
// Revision: verified from /tmp that the output is byte-identical on re-run.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

mkdirSync(outputDir, { recursive: true });

const gameSource = join(here, 'game');
const screenshotsSource = join(here, 'screenshots');
if (!existsSync(gameSource)) throw new Error('game/ is missing from the repository');
cpSync(gameSource, join(outputDir, 'game'), { recursive: true });
if (existsSync(screenshotsSource)) {
  cpSync(screenshotsSource, join(outputDir, 'screenshots'), { recursive: true });
}

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};
const dossier = buildDossier(outputDir, dossierCaps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
