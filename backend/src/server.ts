import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { closeEndedAttendanceSessions } from './lib/attendance-access.js';

const start = async (): Promise<void> => {
  await prisma.$connect();
  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(`Smart Campus listening on port ${env.PORT}`);
  });
  let expirySweepRunning = false;
  const expirySweep = setInterval(() => {
    if (expirySweepRunning) return;
    expirySweepRunning = true;
    void closeEndedAttendanceSessions()
      .catch((error) => console.error('Attendance expiry sweep failed', error))
      .finally(() => { expirySweepRunning = false; });
  }, 30_000);
  expirySweep.unref();
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    clearInterval(expirySweep);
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
