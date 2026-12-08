import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { aPermission, PERMISSION_PAR_ENTITE, PERMISSIONS, permissionsDuRole, ROLES } from '../src/config/permissions.js';

describe('permissions', () => {
  it('donne toutes les permissions à l’admin', () => {
    assert.deepEqual(new Set(permissionsDuRole('admin')), new Set(Object.values(PERMISSIONS)));
  });

  it('respecte la matrice des rôles', () => {
    assert.deepEqual(permissionsDuRole('editeur').sort(), ['articles', 'rubriques', 'temoignages']);
    assert.deepEqual(permissionsDuRole('moderateur').sort(), ['questions_publiques', 'temoignages']);
    assert.deepEqual(permissionsDuRole('professionnel').sort(), ['questions_confidentielles', 'questions_publiques', 'urgences']);
  });

  it('réserve les données sensibles aux bons rôles', () => {
    assert.equal(aPermission('moderateur', PERMISSIONS.QUESTIONS_CONFIDENTIELLES), false);
    assert.equal(aPermission('editeur', PERMISSIONS.URGENCES), false);
    assert.equal(aPermission('professionnel', PERMISSIONS.UTILISATEURS), false);
    assert.equal(aPermission('professionnel', PERMISSIONS.QUESTIONS_CONFIDENTIELLES), true);
  });

  it('ne donne rien à un rôle inconnu', () => {
    assert.deepEqual(permissionsDuRole('pirate'), []);
    assert.equal(aPermission(undefined, PERMISSIONS.ARTICLES), false);
  });

  it('couvre chaque rôle et rattache chaque entité d’audit à une permission existante', () => {
    for (const role of ROLES) assert.ok(permissionsDuRole(role).length > 0);
    for (const permission of Object.values(PERMISSION_PAR_ENTITE)) assert.ok(Object.values(PERMISSIONS).includes(permission));
  });
});
