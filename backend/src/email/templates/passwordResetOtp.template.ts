export function createPasswordResetOtpTemplate(
  otp: string,
  name: string,
  expiresInMinutes: number
) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2>Reset your password</h2>
      <p>Hello ${name},</p>
      <p>We received a request to reset your password. Use the OTP code below:</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; margin: 24px 0;">
        ${otp}
      </div>
      <p>This code will expire in ${expiresInMinutes} minutes. If you did not request a reset, you can ignore this email.</p>
      <p>Thank you,<br/>EventHub Team</p>
    </div>
  `;
}




