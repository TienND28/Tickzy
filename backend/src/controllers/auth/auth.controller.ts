import type { Request, Response } from "express";
import { AuthService } from "../../services/auth.service";
import { LoginDto, RegisterDto } from "../../dtos/auth.dto";
import { validateInput } from "../../utils/validation/validateInput";
import { generateToken } from "../../utils/jwt/jwtUtil";
import { sendVerificationEmail } from "../../email/handlers/smtp.handler";
import { ENV } from "../../configs/env";

/** ────────────────────────────────
 *  Login Controller
 *  ──────────────────────────────── */
export const login = async (req: Request, res: Response) => {
  try {
    const { data } = await validateInput(LoginDto, req);
    const user = await AuthService.loginWithEmail(
      data.email,
      data.password,
      req,
      res
    );

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token: user.token,
      },
    });
  } catch (error: any) {
    console.error("Error in login controller:", error);

    return res.status(400).json({
      status: "error",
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
    const { data } = await validateInput(RegisterDto, req);
    const newUser = await AuthService.registerUser(data);

    const token = generateToken(String(newUser._id), undefined, {
      purpose: "verify_email",
    });
    const verifyLink = `${ENV.API_URL}/api/auth/verify-email?token=${token}`;
    let emailSent = false;
    try {
      await sendVerificationEmail(newUser.email, verifyLink);
      emailSent = ENV.EMAIL_ENABLED;
    } catch (e) {
      console.error("Failed to send verification email:", e);
      emailSent = false;
    }

    return res.status(201).json({
      status: "success",
      message: "User registered successfully",
      data: {
        user: {
          id: newUser._id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          phone: newUser.phone,
          organization: newUser.organization,
          gender: newUser.gender,
        },
        emailSent,
      },
    });
  } catch (error: any) {
    console.error("Error in register controller:", error);

    if (error.message === "Email already exists") {
      return res.status(409).json({
        status: "error",
        message: "Email already exists",
        error: {
          code: "EMAIL_EXISTS",
          details: ["This email is already registered"],
        },
      });
    }

    return res.status(400).json({
      status: "error",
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
        status: "error",
        message: "Not logged in",
      });

    await AuthService.logout(req, res); // truyền req + res đúng kiểu
    return res.status(200).json({
      status: "success",
      message: "Logout successful",
    });
  } catch (err: any) {
    console.error("Error in logout:", err);
    return res.status(500).json({
      status: "error",
      message: "Logout failed",
      error: {
        code: "LOGOUT_ERROR",
        details: [err.message || "Unexpected error occurred"],
      },
    });
  }
};
