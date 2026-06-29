import axios from 'axios';
import { env } from '@/config/env';

export const sendWhatsAppOTP = async (phone: string, otp: string): Promise<void> => {
  const message = `*Potondoca Elite*\n\nKode OTP kamu: *${otp}*\n\nBerlaku selama ${env.OTP_EXPIRES_MINUTES} menit. Jangan bagikan kode ini kepada siapapun.`;

  await axios.post(
    'https://api.fonnte.com/send',
    { target: phone, message },
    { headers: { Authorization: env.FONNTE_API_KEY } }
  );
};
