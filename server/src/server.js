const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const connectDatabase = require('./config/db');
const { getJwtSecret } = require('./utils/auth');

async function startServer() {
  try {
    getJwtSecret();
    await connectDatabase();

    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`Doubt Desk API listening on port ${port}`);
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

startServer();
