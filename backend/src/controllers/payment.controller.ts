import { asyncHandler } from '@/utils/asyncHandler';
import { sendSuccess } from '@/utils/response';
import { paymentService } from '@/services/payment.service';

export const paymentController = {
  getSnapToken: asyncHandler(async (req, res) => {
    const orderId = req.params['id'] as string;
    const userId = req.user!.userId;
    const result = await paymentService.createSnapToken(orderId, userId);
    sendSuccess(res, 'Snap token berhasil dibuat', result);
  }),

  checkStatus: asyncHandler(async (req, res) => {
    const orderId = req.params['id'] as string;
    const userId = req.user!.userId;
    const result = await paymentService.checkStatus(orderId, userId);
    sendSuccess(res, 'Status pembayaran', result);
  }),

  syncStatus: asyncHandler(async (req, res) => {
    const orderId = req.params['id'] as string;
    const result = await paymentService.syncStatus(orderId);
    sendSuccess(res, 'Status pembayaran disinkronkan', result);
  }),

  getQrisInfo: asyncHandler(async (req, res) => {
    const orderId = req.params['id'] as string;
    const userId = req.user!.userId;
    const role = req.user!.role;
    const result = await paymentService.getQrisInfo(orderId, userId, role);
    sendSuccess(res, 'QRIS info berhasil diambil', result);
  }),

  webhook: asyncHandler(async (req, res) => {
    await paymentService.handleWebhook(req.body as Record<string, string>);
    res.status(200).json({ status: 'ok' });
  }),
};
