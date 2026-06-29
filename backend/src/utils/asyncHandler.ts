import { Response, NextFunction } from 'express';
import { AuthRequest } from '@/types';

type AsyncFn = (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;

export const asyncHandler = (fn: AsyncFn) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
