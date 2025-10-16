import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { appName } from '@shared/index';
import { errorHandler } from './middleware/errorHandler';
import { validate } from './middleware/validate';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: appName, timestamp: new Date().toISOString() });
});

app.post(
  '/echo',
  validate({
    body: {
      message: (v: unknown) => typeof v === 'string' && v.trim().length > 0,
    },
  }),
  (req, res) => {
    res.json({ echoed: req.body.message });
  },
);

app.use(errorHandler);

export { app };
