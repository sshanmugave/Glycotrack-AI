const app = require('./app');
const { config, validateEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { ensureDemoData } = require('./utils/seedDemo');

async function startServer() {
  try {
    validateEnv();
    await connectDB(config.mongodbUri);

    if (config.demoMode && config.demoSeedOnStart) {
      const demoSummary = await ensureDemoData({ connect: false });
      console.log(
        `Demo mode active (${demoSummary.adminEmail}, ${demoSummary.doctorEmail}, ${demoSummary.patientEmail}).`
      );
    }

    const server = app.listen(config.port, () => {
      console.log(`GlycoTrack AI Server running on http://localhost:${config.port}`);
      console.log(`Health check: http://localhost:${config.port}/api/health`);
    });

    const shutdown = async () => {
      await disconnectDB();
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error(`Startup failed: ${err.message}`);
    process.exit(1);
  }
}

startServer();
