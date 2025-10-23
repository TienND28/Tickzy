import type { Request, Response } from "express";
import { AuthService } from "../../services/auth.service";
import { LoginDto, RegisterDto } from "../../dtos/auth.dto";
import { validateInput } from "../../utils/validation/validateInput";
import { verifyToken } from "../../utils/jwt/jwtUtil";

/** ────────────────────────────────
 *  Login Controller
 *  ──────────────────────────────── */
export const login = async (req: Request, res: Response) => {
  try {
    const { data } = await validateInput(LoginDto, req);
    const user = await AuthService.loginWithEmail(data.email, data.password, req, res);

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          fullName: user.fullName,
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
    const newUser = await AuthService.createUser(data);

    return res.status(201).json({
      status: "success",
      message: "User registered successfully",
      data: {
        user: {
          id: newUser._id,
          fullName: newUser.fullName,
          email: newUser.email,
          role: newUser.role,
          phone: newUser.phone,
          organization: newUser.organization,
          gender: newUser.gender,
        },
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
    const token = req.cookies?.jwt;
    if (!token)
      return res.status(400).json({
        status: "error",
        message: "Not logged in",
      });

    const decoded = verifyToken(token);
    if (!decoded || typeof decoded === "string" || !decoded.userId)
      return res.status(400).json({
        status: "error",
        message: "Invalid token",
      });

    await AuthService.logout(decoded.userId, res);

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
