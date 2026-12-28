import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/appError.js';
import { env } from '../config/env.js';
import type { UserRole } from '../types/express.js';

function signToken(user: { id: string; email: string; name: string; role: UserRole }): string {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export async function loginUser(input: { email: string; password: string }) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const allowedEmail = env.ADMIN_EMAIL.trim().toLowerCase();

  if (normalizedEmail !== allowedEmail) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const user = await User.findOne({ email: normalizedEmail, role: 'admin' });
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  user.isOnline = true;
  await user.save();

  const token = signToken({
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
  });

  return { user: user.toJSON(), token };
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return user.toJSON();
}

export async function updateCurrentUser(
  userId: string,
  updates: { name?: string; title?: string }
) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return user.toJSON();
}
