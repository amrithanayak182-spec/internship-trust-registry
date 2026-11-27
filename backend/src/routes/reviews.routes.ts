import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { recalculateEmployerTrust } from '../utils/trustScore';
import { createReviewSchema } from '../utils/validators';

const router = Router();

router.get('/my', authenticate, async (req, res, next) => {
  try {
    const reviews = await prisma.employerReview.findMany({
      where: { authorId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        employer: {
          select: {
            id: true,
            name: true,
            slug: true,
            industry: true,
            verificationStatus: true,
            trustScore: true,
          },
        },
      },
    });
    res.json({ items: reviews });
  } catch (err) {
    next(err);
  }
});

router.post('/employers/:employerId', authenticate, async (req, res, next) => {
  try {
    const employerId = String(req.params.employerId);
    const data = createReviewSchema.parse(req.body);

    const employer = await prisma.employer.findUnique({ where: { id: employerId } });
    if (!employer) {
      throw new AppError('Employer not found.', 404);
    }

    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.employerReview.upsert({
        where: {
          employerId_authorId: {
            employerId,
            authorId: req.user!.id,
          },
        },
        update: {
          ...data,
          moderationStatus: 'APPROVED',
        },
        create: {
          ...data,
          employerId,
          authorId: req.user!.id,
          moderationStatus: 'APPROVED',
        },
        include: {
          author: {
            select: { id: true, fullName: true, university: true, graduationYear: true },
          },
        },
      });

      const updatedEmployer = await recalculateEmployerTrust(employerId, tx);
      return { review, employer: updatedEmployer };
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const review = await prisma.employerReview.findUnique({ where: { id } });
    if (!review) {
      throw new AppError('Review not found.', 404);
    }
    if (review.authorId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new AppError('Not authorized to delete this review.', 403);
    }

    await prisma.$transaction(async (tx) => {
      await tx.employerReview.delete({ where: { id } });
      await recalculateEmployerTrust(review.employerId, tx);
    });

    res.json({ message: 'Review deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
