import './config/env';
import http from 'http';
import { createApp } from './app';
import { connectDatabase } from './config/db';
import { initSocket } from './config/socket';
import { env } from './config/env';

async function bootstrap() {
  await connectDatabase();

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.port, () => {
    console.log(`AgriConnect AI server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start AgriConnect AI server:', err);
  process.exit(1);
});
