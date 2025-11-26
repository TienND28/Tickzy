import { EmailService } from "../../services/email.service";
import type { Request, Response } from "express";
import { AuthService } from "../../services/auth.service";
import { PasswordResetService } from "../../services/passwordReset.service";
import { SessionService } from "../../services/session.service";
import { LoginDto, RegisterDto } from "../../dtos/auth.dto";
import { SendOtpDto, VerifyOtpDto, ResetPasswordDto } from "../../dtos/passwordReset.dto";
import { validateInput } from "../../utils/validation/validateInput";
import { ENV } from "../../configs/env";
import { SessionService } from "../../services/session.service";

/** ────────────────────────────────
 *  Login Controller
 *  ──────────────────────────────── */
export const login = async (req: Request, res: Response) => {
  try {
    const { data } = await validateInput(LoginDto, req.body);
    const user = await AuthService.loginWithEmail(
      data.email,
      data.password,
      req,
      res
    );

    return res.status(200).json({
      status: true,
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          avatar: user.avatar ?? null,
          name: user.name,
          email: user.email,
          phone: user.phone ?? null,
          birthday: user.birthday ?? null,
          gender: user.gender ?? null,
          role: user.role,
        },
        token: user.token,
      },
    });
  } catch (error: any) {
    console.error("Error in login controller:", error);

    return res.status(400).json({
      status: false,
      message: "Login failed",
      error: {
        code: "LOGIN_ERROR",
        details: [error.message || "Invalid credentials"],
      },
    });
  }
};

/** ────────────────────────────────
 *   Register Controller
 *  ──────────────────────────────── */
export const register = async (req: Request, res: Response) => {
  try {
    const { data } = await validateInput(RegisterDto, req.body);
    const newUser = await AuthService.registerUser(data);

    let emailSent = false;
    try {
      await EmailService.sendVerificationEmail(newUser);
      emailSent = ENV.EMAIL_ENABLED;
    } catch (e) {
      console.error("Failed to send verification email:", e);
      emailSent = false;
    }

    return res.status(201).json({
      status: true,
      message: "User registered successfully",
      data: {
        user: {
          email: newUser.email,
        },
        emailSent,
      },
    });
  } catch (error: any) {
    console.error("Error in register controller:", error);

    if (error.message === "Email already exists") {
      return res.status(409).json({
        status: false,
        message: "Email already exists",
        error: {
          code: "EMAIL_EXISTS",
          details: ["This email is already registered"],
        },
      });
    }

    return res.status(400).json({
      status: false,
      message: "Registration failed",
      error: {
        code: "REGISTRATION_ERROR",
        details: [error.message || "Invalid input data"],
      },
    });
  }
};

/** ────────────────────────────────
 *   Logout Controller
 *  ──────────────────────────────── */
export const logout = async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.jwt ?? req.headers.authorization?.split(" ")[1];
    if (!token)
      return res.status(400).json({
        status: false,
        message: "Not logged in",
      });

    await AuthService.logout(req, res); 
    return res.status(200).json({
      status: true,
      message: "Logout successful",
    });
  } catch (err: any) {
    console.error("Error in logout:", err);
    return res.status(500).json({
      status: false,
      message: "Logout failed",
      error: {
        code: "LOGOUT_ERROR",
        details: [err.message || "Unexpected error occurred"],
      },
    });
  }
};

export const getSessions = async (req: Request, res: Response) => {
  try {
    const currentUser = req.user; 
    if (!currentUser) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    let userId = String(currentUser._id);
    if (currentUser.role === 'admin' && req.query.userId) {
      userId = String(req.query.userId);
    }
    const sessions = await SessionService.getSessionsByUser(userId);
    return res.json({ sessions });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get sessions', detail: error.message });
  }
};

export const sendForgotPasswordOtp = async (req: Request, res: Response) => {
  try {
    const { data } = await validateInput(SendOtpDto, req.body);
    const result = await PasswordResetService.sendOtp(data.email);
    return res.status(200).json({
      status: true,
      message: "OTP has been sent to your email",
      data: result,
    });
  } catch (error: any) {
    return res.status(400).json({
      status: false,
      message: error.message || "Failed to send OTP",
      details: error.details,
    });
  }
};

export const verifyForgotPasswordOtp = async (req: Request, res: Response) => {
  try {
    const { data } = await validateInput(VerifyOtpDto, req.body);
    const result = await PasswordResetService.verifyOtp(data.email, data.otp);
    return res.status(200).json({
      status: true,
      message: "OTP verified successfully",
      data: result,
    });
  } catch (error: any) {
    return res.status(400).json({
      status: false,
      message: error.message || "Failed to verify OTP",
      details: error.details,
    });
  }
};

export const resetPasswordWithOtp = async (req: Request, res: Response) => {
  try {
    const { data } = await validateInput(ResetPasswordDto, req.body);
    await PasswordResetService.resetPassword(
      data.email,
      data.resetToken,
      data.newPassword
    );
    return res.status(200).json({
      status: true,
      message: "Password has been reset successfully",
    });
  } catch (error: any) {
    return res.status(400).json({
      status: false,
      message: error.message || "Failed to reset password",
      details: error.details,
    });
  }
};
