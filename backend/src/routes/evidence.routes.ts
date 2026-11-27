import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import { resolvedUploadDir } from '../config/env';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Serve uploaded evidence files securely to authorized users (report owner or admin)
// or for publicly verified incidents
router.get('/:storedFileName', authenticate, async (req, res, next) => {
  try {
    const safeName = path.basename(String(req.params.storedFileName));
    const evidence = await prisma.reportEvidence.findFirst({
      where: { storedFileName: safeName },
      include: {
        report: {
          select: { reporterId: true, status: true },
        },
      },
    });

    if (!evidence) {
      throw new AppError('Evidence file not found.', 404);
    }

    const isOwner = evidence.report.reporterId === req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';
    if (!isOwner && !isAdmin) {
      throw new AppError('Access to raw evidence files is restricted to the reporter and moderators.', 403);
    }

    const filePath = path.join(resolvedUploadDir, safeName);
    if (!fs.existsSync(filePath)) {
      throw new AppError('Evidence file missing from storage.', 404);
    }

    res.setHeader('Content-Type', evidence.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(evidence.originalFileName)}"`
    );
    res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});

export default router;
