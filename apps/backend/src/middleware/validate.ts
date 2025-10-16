// Minimal request validation middleware shell.
// A tiny schema descriptor: { body?: Record<key, (val) => boolean>, query?: ..., params?: ... }
export function validate(schema: {
  body?: Record<string, (val: unknown) => boolean>;
  query?: Record<string, (val: unknown) => boolean>;
  params?: Record<string, (val: unknown) => boolean>;
}): any {
  return (req: any, res: any, next: any) => {
    try {
      if (schema.body) {
        for (const [key, check] of Object.entries(schema.body)) {
          if (!check((req.body as any)?.[key])) {
            return res.status(400).json({ error: { message: `Invalid body field: ${key}` } });
          }
        }
      }
      if (schema.query) {
        for (const [key, check] of Object.entries(schema.query)) {
          if (!check((req.query as any)?.[key])) {
            return res.status(400).json({ error: { message: `Invalid query param: ${key}` } });
          }
        }
      }
      if (schema.params) {
        for (const [key, check] of Object.entries(schema.params)) {
          if (!check((req.params as any)?.[key])) {
            return res.status(400).json({ error: { message: `Invalid route param: ${key}` } });
          }
        }
      }
      next();
    } catch (e) {
      next(e);
    }
  };
}
