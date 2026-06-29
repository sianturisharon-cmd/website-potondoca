import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import http from 'http';
import path from 'path';
import { env } from '@/config/env';
import routes from '@/routes/index';
import { errorHandler, notFound } from '@/middlewares/error.middleware';
import { createWsServer } from '@/websocket/index';

const app = express();
const server = http.createServer(app);

createWsServer(server);

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(morgan(env.NODE_ENV === 'development' ? 'dev' : 'combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/uploads', express.static(path.join(process.cwd(), 'public/uploads')));

app.get('/health', (_req, res) => {
  res.json({ success: true, message: 'Server berjalan normal' });
});

app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

server.listen(env.PORT, () => {
  console.log(`Server running on port ${env.PORT} [${env.NODE_ENV}]`);
});

export default app;
