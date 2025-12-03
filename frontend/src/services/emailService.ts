import axiosClient from "../api/axiosClient";

export interface SendVerificationEmailResponse {
  status: boolean;
  message: string;
}

export interface VerifyEmailResponse {
  status: boolean;
  message: string;
}

/**
 * Gửi email xác thực tài khoản
 * POST /api/email/send-verification
 */
export const sendVerificationEmail = async (
  email: string
): Promise<SendVerificationEmailResponse> => {
  try {
    const response = await axiosClient.post("/api/email/send-verification", {
      email,
    });
    const data = response.data as any;

    return {
      status: Boolean(data?.status),
      message: data?.message || "Verification email sent successfully",
    };
  } catch (error: any) {
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Không thể gửi email xác thực";

    throw new Error(errorMessage);
  }
};

/**
 * Xác thực email thông qua token
 * GET /api/email/verify/:token
 */
export const verifyEmail = async (
  token: string
): Promise<VerifyEmailResponse> => {
  try {
    const response = await axiosClient.get(`/api/email/verify/${token}`);
    const data = response.data as any;

    return {
      status: Boolean(data?.status),
      message: data?.message || "Email verified successfully",
    };
  } catch (error: any) {
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Không thể xác thực email";

    throw new Error(errorMessage);
  }
};

const emailService = {
  sendVerificationEmail,
  verifyEmail,
};

export default emailService;

