// Ported from Movix (tests/subtitleCustomFont.test.ts @ 9eb5b80) — https://github.com/movixstream/MovixOpenSource
// Licence CC BY-NC 4.0, non-commercial use only. See lib/movix/NOTICE.md.
// @ts-nocheck
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCustomFontDisplayName,
  isAcceptedFontFileName,
} from '../lib/movix/subtitleCustomFont.ts';

test('accepte seulement les fichiers de police', () => {
  for (const name of ['Police.otf', 'police.TTF', 'a.woff', 'b.woff2']) {
    assert.equal(isAcceptedFontFileName(name), true, name);
  }
  for (const name of ['image.png', 'police', 'police.otf.exe', 'sous-titres.srt']) {
    assert.equal(isAcceptedFontFileName(name), false, name);
  }
});

test('affiche le nom du fichier sans extension', () => {
  assert.equal(getCustomFontDisplayName('Comic_Neue-Bold.otf'), 'Comic Neue Bold');
  assert.equal(getCustomFontDisplayName('.otf'), '.otf');
});
