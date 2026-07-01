const { createApp } = require('./server');

const PORT = process.env.PORT || 3000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`Greenhouse AI audit service listening on port ${PORT}`);
});
