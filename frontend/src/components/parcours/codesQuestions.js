import { creerMagasin } from '../../lib/local.js';

/*
 * Codes de suivi gardés sur le téléphone avant l'arrivée des comptes.
 * À la connexion, leurs questions sont rattachées au compte, puis les codes sont oubliés (voir lib/compte.js).
 */
export const codesLocaux = creerMagasin('dhiki_codes', []);
