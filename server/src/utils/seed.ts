import bcrypt from 'bcryptjs';
import { User } from '../models/user.model.js';
import { env } from '../config/env.js';

export async function seedDatabase(): Promise<void> {
  const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 10);

  // Remove any non-admin or extra user accounts so ONLY the single Admin exists
  await User.deleteMany({ email: { $ne: adminEmail } });

  await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $set: {
        name: env.ADMIN_NAME,
        email: adminEmail,
        passwordHash,
        role: 'admin',
        title: 'Admin',
        isOnline: true,
      },
    },
    { upsert: true, new: true }
  );

  console.log(`[Seed] Single Admin initialized (${env.ADMIN_NAME} <${adminEmail}>)`);
}
