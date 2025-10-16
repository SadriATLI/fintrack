// Basic error handler shell; extend with structured errors later
export function errorHandler(err: unknown, _req: any, res: any, _next: any) {
  const message = err instanceof Error ? err.message : 'Internal Server Error';
  const status = 500;
  res.status(status).json({ error: { message } });
}
