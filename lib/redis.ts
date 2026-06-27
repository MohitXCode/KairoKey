/**
 * Upstash Redis client singleton.
 * Import `redis` wherever you need Redis access on the server.
 */
import { Redis } from "@upstash/redis";

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});
