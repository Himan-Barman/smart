import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

const start = async (): Promise<void> => {
  await prisma.$connect();
  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(`Smart Campus listening on port ${env.PORT}`);
  });
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    server.close(() => { void prisma.$disconnect().finally(() => process.exit(0)); });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
};
void start().catch(() => {
  console.error('Startup failed. Check database connectivity and production configuration.');
  process.exitCode = 1;
});
