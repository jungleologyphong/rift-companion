import { copyFileSync } from 'node:fs';
copyFileSync(new URL('../server/ranking.mjs',import.meta.url),new URL('../public/ranking.mjs',import.meta.url));
