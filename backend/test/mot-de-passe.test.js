import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { genererMotDePasseTemporaire, hacherMotDePasse, verifierMotDePasse } from '../src/utils/mot-de-passe.js';

describe('mot-de-passe', () => {
  it('produit le format scrypt$N$r$p$sel$hash', async () => {
    const empreinte = await hacherMotDePasse('un-mot-de-passe-solide');
    assert.match(empreinte, /^scrypt\$32768\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  });

  it('accepte le bon mot de passe et refuse un mauvais', async () => {
    const empreinte = await hacherMotDePasse('dhiki-admin-2026');
    assert.equal(await verifierMotDePasse('dhiki-admin-2026', empreinte), true);
    assert.equal(await verifierMotDePasse('dhiki-admin-2027', empreinte), false);
  });

  it('sale chaque empreinte différemment', async () => {
    assert.notEqual(await hacherMotDePasse('identique'), await hacherMotDePasse('identique'));
  });

  it('refuse les empreintes mal formées sans lever d’erreur', async () => {
    for (const empreinte of [null, '', 'bcrypt$x', 'scrypt$abc$8$1$c2Vs$aGFzaA==', 'scrypt$32768$8$1$$']) {
      assert.equal(await verifierMotDePasse('x', empreinte), false);
    }
  });

  it('génère des mots de passe temporaires robustes et distincts', () => {
    const a = genererMotDePasseTemporaire();
    assert.match(a, /^[A-Za-z0-9]{5}(-[A-Za-z0-9]{5}){3}$/);
    assert.notEqual(a, genererMotDePasseTemporaire());
  });
});
