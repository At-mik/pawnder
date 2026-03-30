import http from 'http';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { testConnection } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import guardianRoutes from './routes/guardianRoutes.js';
import knowledgeRoutes from './routes/knowledgeRoutes.js';
import locationRoutes from './routes/locationRoutes.js';
import lostPetRoutes from './routes/lostPetRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import petRoutes from './routes/petRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import { seedPetsIfEmpty } from './seed/seedPets.js';
import configureSocket from './socket/index.js';

const app = express();
const server = http.createServer(app);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const localOrigins = ['http://localhost:5173'];
const environmentOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  : [];

const allowedOrigins = [...new Set([...localOrigins, ...environmentOrigins])];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
};

app.use(
  cors(corsOptions),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

app.get('/', (req, res) => {
  res.status(200).json({ message: 'Pawnder API running' });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/guardians', guardianRoutes);
app.use('/api/v1/pets', petRoutes);
app.use('/api/v1/location', locationRoutes);
app.use('/api/v1/matches', matchRoutes);
app.use('/api/v1/messages', messageRoutes);
app.use('/api/v1/knowledge', knowledgeRoutes);
app.use('/api/v1/services', serviceRoutes);
app.use('/api/v1/lost-alerts', lostPetRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

configureSocket(io);

const PORT = process.env.PORT || 5001;

const ensureUploadDirectories = async () => {
  await fs.mkdir(path.resolve(__dirname, 'uploads', 'pets'), { recursive: true });
};

server.on('error', (error) => {
  console.error(`Server startup error: ${error.message}`);
});

const startServer = async () => {
  try {
    await ensureUploadDirectories();
  } catch (error) {
    console.warn(`Could not prepare uploads directory: ${error.message}`);
  }

  let dbConnected = false;

  try {
    dbConnected = await testConnection({ retries: 5, delayMs: 2000 });
  } catch (error) {
    console.error(`Database check failed: ${error.message}`);
  }

  if (dbConnected && process.env.AUTO_SEED !== 'false') {
    try {
      await seedPetsIfEmpty();
    } catch (error) {
      console.warn(`Auto seed skipped: ${error.message}`);
    }
  } else if (!dbConnected) {
    console.warn('Skipping auto-seed because database is not connected.');
  }

  server.listen(PORT, () => {
    console.log('Server started');
    console.log(`Pawnder server running on port ${PORT}`);
    console.log(`Environment mode: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Allowed client origins: ${allowedOrigins.join(', ')}`);
  });
};

startServer();

export { app, server, io };
