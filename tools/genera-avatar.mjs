// Rigenera gli avatar illustrati in img/avatar (stili DiceBear con licenza libera, vedi img/avatar/CREDITI.md).
import { createAvatar } from '@dicebear/core';
import * as c from '@dicebear/collection';
import fs from 'fs';
import { fileURLToPath } from 'url';
const out = fileURLToPath(new URL('../img/avatar', import.meta.url));
const STILI = [
  ['bottts', 'Robot', 18], ['funEmoji', 'Faccine', 18], ['adventurer', 'Avventurieri', 18], ['bigSmile', 'Sorrisi', 18],
  ['toonHead', 'Cartoon', 12], ['pixelArt', 'Pixel', 18], ['lorelei', 'Ritratti', 12], ['notionists', 'Schizzi', 12],
  ['openPeeps', 'Persone', 12], ['croodles', 'Scarabocchi', 12]
];
const kebab = s => s.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
const idx = []; let tot = 0;
for (const [st, nome, n] of STILI) {
  const ids = [];
  for (let i = 1; i <= n; i++) {
    const id = `${kebab(st)}-${i}`;
    const svg = createAvatar(c[st], { seed: `pingpong-${st}-${i}`, size: 96 }).toString();
    fs.writeFileSync(`${out}/${id}.svg`, svg); tot += svg.length; ids.push(id);
  }
  const m = c[st].meta;
  idx.push({ gruppo: nome, ids, licenza: m.license.name, autore: m.creator, titolo: m.title, fonte: m.source || m.homepage || '' });
}
// l'elenco dei gruppi va copiato in js/comune.js (GRUPPI_IMG)
console.log(JSON.stringify(idx.map(g => [g.gruppo, g.ids])));
console.log('file', idx.reduce((a, g) => a + g.ids.length, 0), 'KB', Math.round(tot / 1024));
