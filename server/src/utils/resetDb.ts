import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/user.model.js';
import { Service } from '../models/service.model.js';
import { HealthCheck } from '../models/healthCheck.model.js';
import { Incident } from '../models/incident.model.js';
import { Alert } from '../models/alert.model.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { seedDatabase } from './seed.js';

async function resetDatabase() {
  await connectDB();

  await Promise.all([
    Service.deleteMany({}),
    HealthCheck.deleteMany({}),
    Incident.deleteMany({}),
    Alert.deleteMany({}),
    ActivityLog.deleteMany({}),
    User.deleteMany({}),
  ]);

  await seedDatabase();

  const [users, services, healthChecks, incidents, alerts, activityLogs] = await Promise.all([
    User.countDocuments(),
    Service.countDocuments(),
    HealthCheck.countDocuments(),
    Incident.countDocuments(),
    Alert.countDocuments(),
    ActivityLog.countDocuments(),
  ]);

  console.log('[DB Reset] Complete:', {
    users,
    services,
    healthChecks,
    incidents,
    alerts,
    activityLogs,
  });

  await disconnectDB();
}

resetDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[DB Reset] Failed:', err);
    process.exit(1);
  });
