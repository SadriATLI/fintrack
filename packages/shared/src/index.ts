export type HealthResponse = {
  status: 'ok';
  timestamp: string;
};

export const appName = 'FinTrack';

export const isNonEmptyString = (val: unknown): val is string => typeof val === 'string' && val.trim().length > 0;
