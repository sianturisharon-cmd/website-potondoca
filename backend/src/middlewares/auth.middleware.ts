import { Response, NextFunction } from 'express';
import { AuthRequest, Role } from '@/types';
import { verifyAccessToken } from '@/utils/jwt';
import { sendError } from '@/utils/response';

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendError(res, 'Unauthorized', 401);
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    sendError(res, 'Unauthorized', 401);
    return;
  }

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    sendError(res, 'Token tidak valid atau sudah kadaluarsa', 401);
  }
};

export const authorize = (...roles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      sendError(res, 'Akses ditolak', 403);
      return;
    }
    next();
  };
};
