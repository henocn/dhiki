import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import adminRoutes from './routes/admin/index.js';
import assistantRoutes from './routes/assistant.routes.js';
import compteRoutes from './routes/compte.routes.js';
import contenusRoutes from './routes/contenus.routes.js';
import questionsRoutes from './routes/questions.routes.js';
import santeRoutes from './routes/sante.routes.js';
import temoignagesRoutes from './routes/temoignages.routes.js';
import urgenceRoutes from './routes/urgence.routes.js';

const allowedOrigins = new Set([env.FRONTEND_ORIGIN, env.BACKOFFICE_ORIGIN, env.ADMIN_ORIGIN].filter(Boolean));
const jsonPublic = express.json({ limit: '20kb' });
const jsonAdmin = express.json({ limit: '300kb' });
const jsonEspace = express.json({ limit: '1mb' });

// Construit l'application Express avec la sécurité de base et les routes publiques.
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
      credentials: true,
    }),
  );
  // Corps JSON limité à 20 ko pour le public, 300 ko pour le back-office (articles en HTML), 1 Mo pour Mon espace (écrits).
  app.use((req, res, next) => (req.path.startsWith('/api/admin/') ? jsonAdmin : req.path.startsWith('/api/compte/donnees/') ? jsonEspace : jsonPublic)(req, res, next));

  if (env.NODE_ENV === 'development') {
    // Journalise méthode, chemin (sans query string) et statut, jamais le corps des requêtes.
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => console.log(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - start}ms`));
      next();
    });
  }

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      // Large : au Togo, beaucoup de jeunes partagent la même IP publique (CGNAT des opérateurs mobiles).
      // Les envois (questions, urgences, assistant, connexion) ont leurs propres limites, plus strictes.
      limit: 1500,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      skip: (req) => req.path.startsWith('/admin/'),
    }),
  );

  app.use('/api/sante', santeRoutes);
  app.use('/api', contenusRoutes);
  app.use('/api/questions', questionsRoutes);
  app.use('/api/temoignages', temoignagesRoutes);
  app.use('/api/urgence', urgenceRoutes);
  app.use('/api/assistant', assistantRoutes);
  app.use('/api/compte', compteRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
