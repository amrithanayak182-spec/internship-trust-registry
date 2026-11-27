import { Router } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma';
import { authenticate, signAuthToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { loginSchema, registerSchema } from '../utils/validators';
import { env } from '../config/env';

const router = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        fullName: data.fullName,
        university: data.university || null,
        graduationYear: data.graduationYear ?? null,
        role: 'STUDENT',
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        university: true,
        graduationYear: true,
        createdAt: true,
      },
    });

    const token = signAuthToken(user);
    res.cookie('itr_token', token, COOKIE_OPTIONS);
    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const userRecord = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!userRecord || !userRecord.isActive) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isMatch = await bcrypt.compare(data.password, userRecord.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = {
      id: userRecord.id,
      email: userRecord.email,
      fullName: userRecord.fullName,
      role: userRecord.role,
      university: userRecord.university,
      graduationYear: userRecord.graduationYear,
      createdAt: userRecord.createdAt,
    };

    const token = signAuthToken(user);
    res.cookie('itr_token', token, COOKIE_OPTIONS);
    res.json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie('itr_token', { path: '/' });
  res.json({ message: 'Logged out successfully.' });
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [reportsCount, reviewsCount] = await Promise.all([
      prisma.scamReport.count({ where: { reporterId: userId } }),
      prisma.employerReview.count({ where: { authorId: userId } }),
    ]);

    res.json({
      user: req.user,
      stats: {
        submittedReportsCount: reportsCount,
        reviewsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
