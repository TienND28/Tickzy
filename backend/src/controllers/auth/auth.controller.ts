import type { Request, Response } from "express";
import { AuthService } from "../../services/auth.service";
import { LoginDto } from "../../dtos/auth.dto";
import { validateInput } from "../../utils/validation/validateInput";
import { verifyToken } from "../../utils/jwt/jwtUtil";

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

export const logout = async (req: Request, res: Response) => {
  try {
    const token = req.cookies.jwt;
    if (!token) return res.status(400).json({ message: "Not logged in" });

    const decoded: any = verifyToken(token);
    if (!decoded?.userId)
      return res.status(400).json({ message: "Invalid token" });

    await AuthService.logout(decoded.userId);
    res.clearCookie("jwt");

    res.status(200).json({ message: "Logout successful" });
  } catch (err) {
    console.error("Error in logout:", err);
    res.status(500).json({ message: "Logout failed" });
  }
};
