import { zodToJsonSchema } from 'zod-to-json-schema';
import type { ZodTypeAny } from 'zod';

/**
 * Converts a Zod schema into a plain JSON Schema object compatible with
 * Fastify's route `schema` option, stripping the `$schema` metadata field
 * that Fastify/AJV does not expect.
 */
export function toJsonSchema(schema: ZodTypeAny) {
  const { $schema, ...rest } = zodToJsonSchema(schema, {
    target: 'openApi3',
  }) as Record<string, unknown>;

  return rest;
}
