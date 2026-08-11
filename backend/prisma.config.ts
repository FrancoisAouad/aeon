import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'src/lib/prisma/schema.prisma',
  datasource: {
    url: env('DB_URL'),
  },
});
