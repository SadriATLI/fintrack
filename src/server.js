const config = require('./config');
const app = require('./app');

const port = config.port;

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Fintrack API ${port} portunda dinleniyor`);
});
