const express = require('express');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth');
const financeRoutes = require('./routes/finance');
const authMiddleware = require('./middleware/auth');
const tenantContextMiddleware = require('./middleware/tenant');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/finance', authMiddleware, tenantContextMiddleware, financeRoutes);

app.use(errorHandler);

module.exports = app;
