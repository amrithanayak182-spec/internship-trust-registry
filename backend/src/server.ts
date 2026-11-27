import { app } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL via Prisma ORM.');

    app.listen(env.PORT, () => {
      console.log(`Backend REST API listening on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start backend server:', err);
    process.exit(1);
  }
}

bootstrap();
