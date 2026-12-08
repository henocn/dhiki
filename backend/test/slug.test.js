import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { motifRecherche, sansAccents, slugifier, slugUnique } from '../src/utils/slug.js';

describe('slug', () => {
  it('retire accents, ligatures et ponctuation', () => {
    assert.equal(slugifier('Gérer l’anxiété à l’école !'), 'gerer-l-anxiete-a-l-ecole');
    assert.equal(slugifier('  Cœur & Sœurs — Ça va ?  '), 'coeur-soeurs-ca-va');
  });

  it('renvoie un slug de secours si le titre ne contient aucun caractère utile', () => {
    assert.equal(slugifier('!!! ???'), 'article');
  });

  it('limite la longueur en coupant sur un tiret', () => {
    const slug = slugifier('mot '.repeat(40));
    assert.ok(slug.length <= 80);
    assert.ok(!slug.endsWith('-'));
  });

  it('ajoute un suffixe numérique pour rester unique', () => {
    assert.equal(slugUnique('sommeil', []), 'sommeil');
    assert.equal(slugUnique('sommeil', ['sommeil']), 'sommeil-2');
    assert.equal(slugUnique('sommeil', ['sommeil', 'sommeil-2', 'sommeil-3']), 'sommeil-4');
  });

  it('prépare un motif de recherche sans accents et sans jokers actifs', () => {
    assert.equal(sansAccents('ÉTÉ Œuvre'), 'ete oeuvre');
    assert.equal(motifRecherche('Stress 100%_'), '%stress 100\\%\\_%');
  });
});
