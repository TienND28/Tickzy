export function createVerificationTemplate(verifyLink: string) {
  return `
  <html>
  <body style="font-family: Arial, sans-serif; padding: 20px;">
    <h2>Confirm your email address</h2>
    <p>Thank you for signing up! Please verify your email by clicking the button below:</p>
    <a href="${verifyLink}"
       style="background: linear-gradient(to right, #36D1DC, #5B86E5); color: white; 
              padding: 12px 24px; border-radius: 8px; text-decoration: none;">
      Verify Email
    </a>
    <p>If you did not create an account, you can safely ignore this email.</p>
    <p>Link expires in 24 hours.</p>
  </body>
  </html>
  `;
}
