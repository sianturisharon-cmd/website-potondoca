import { Response } from 'express';
import { AuthRequest } from '@/types';
import { reportService } from '@/services/report.service';
import { sendSuccess } from '@/utils/response';
import { asyncHandler } from '@/utils/asyncHandler';

export const reportController = {
  getDashboard: asyncHandler(async (_req: AuthRequest, res: Response) => {
    const data = await reportService.getDashboard();
    sendSuccess(res, 'Berhasil mengambil data dashboard', data);
  }),

  getSales: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { startDate, endDate, period } = req.query as Record<string, string>;
    const data = await reportService.getSales({ startDate, endDate, period });
    sendSuccess(res, 'Berhasil mengambil laporan penjualan', data);
  }),

  getSummary: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { period, startDate, endDate } = req.query as Record<string, string>;
    const data = await reportService.getSummary({ period, startDate, endDate });
    sendSuccess(res, 'Berhasil mengambil laporan penjualan', data);
  }),
};
