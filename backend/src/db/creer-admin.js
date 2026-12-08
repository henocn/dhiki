import { parseArgs } from 'node:util';
import { z } from 'zod';
import { ROLES } from '../config/permissions.js';
import { genererMotDePasseTemporaire, hacherMotDePasse } from '../utils/mot-de-passe.js';
import { pool } from './pool.js';

const argsSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  nom: z.string().trim().min(2).max(80),
  role: z.enum(ROLES).optional().transform((v) => v ?? 'admin'),
  titre: z.string().trim().max(80).optional(),
});

// Crée un compte du back-office et affiche une seule fois son mot de passe temporaire.
async function creerAdmin() {
  const { values } = parseArgs({
    options: { email: { type: 'string' }, nom: { type: 'string' }, role: { type: 'string' }, titre: { type: 'string' } },
  });
  const resultat = argsSchema.safeParse(values);
  if (!resultat.success) {
    throw new Error(
      'Usage : npm run admin:creer -- --email a@b.c --nom "Nom" [--role admin|editeur|moderateur|professionnel] [--titre "Titre"]\n' +
        resultat.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`).join('\n'),
    );
  }
  const { email, nom, role, titre } = resultat.data;
  const motDePasse = genererMotDePasseTemporaire();

  try {
    await pool.query(
      `INSERT INTO utilisateurs_backoffice (email, nom_affiche, titre_professionnel, role, mot_de_passe_hash, mot_de_passe_a_changer)
       VALUES ($1, $2, $3, $4, $5, true)`,
      [email, nom, titre || null, role, await hacherMotDePasse(motDePasse)],
    );
  } catch (error) {
    if (error.code === '23505') throw new Error(`Un compte existe déjà pour ${email}.`);
    throw error;
  }

  console.log(`Compte créé : ${email} (${role})`);
  console.log(`Mot de passe temporaire (affiché une seule fois, à changer à la première connexion) : ${motDePasse}`);
}

creerAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
