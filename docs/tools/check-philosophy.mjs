// A software snapshot and the approved writing can be revised independently.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const { sha256 } = JSON.parse(readFileSync('tools/manuscripts.json', 'utf8'));
for (const lang of ['zh', 'en']) {
  const file = lang === 'zh' ? 'docs/zh/philosophy.md' : 'docs/philosophy.md';
  assert.equal(
    createHash('sha256').update(readFileSync(file)).digest('hex'),
    sha256[lang + '/philosophy'],
    file +
      ' differs from the approved manuscript. Review the text independently of the software release.',
  );
}
