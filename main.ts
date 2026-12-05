// Driftlight Survey — the hand-in program. It copies the game and its
// screenshots into the output directory and writes the dossier that the
// gate checks, using the kit's buildDossier library unchanged.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The gate's own caps, from the kit's RULES.txt: the dossier text is capped
// at 160 KiB, at most 4 screenshots of 256 KiB each, at most 993 files and
// 48 MiB in game/, and no game path longer than 1000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: dossier refused: ${error.message}`);
  process.exitCode = 1;
}
