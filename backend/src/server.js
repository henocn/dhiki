import { createApp } from './app.js';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { demarrerPurgePeriodique } from './jobs/purge.js';

// Avertit si aucune alerte d'urgence ne peut partir (bruyamment en production, en une ligne ailleurs).
function verifierCanauxAlerte() {
  const email = Boolean(env.SMTP_HOST && env.ALERTE_EMAIL);
  if (email || env.ALERTE_WEBHOOK_URL) return;
  if (env.NODE_ENV !== 'production') {
    console.warn('[alertes] Aucun canal configuré (SMTP_HOST + ALERTE_EMAIL ou ALERTE_WEBHOOK_URL) : les demandes d’urgence seront seulement enregistrées.');
    return;
  }
  console.warn(
    [
      '',
      '!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!',
      '!! ATTENTION : aucune alerte d’urgence ne sera envoyée à l’équipe.',
      '!! Configurer SMTP_HOST + ALERTE_EMAIL et/ou ALERTE_WEBHOOK_URL dans backend/.env.',
      '!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!',
      '',
    ].join('\n'),
  );
}

verifierCanauxAlerte();

const server = createApp().listen(env.PORT, () => {
  console.log(`API Dhiki démarrée sur http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

const arreterPurge = demarrerPurgePeriodique();

// Arrête proprement la purge, le serveur HTTP puis le pool PostgreSQL.
function shutdown(signal) {
  console.log(`${signal} reçu, arrêt en cours…`);
  arreterPurge();
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
