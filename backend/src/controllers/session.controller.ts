import type { Request, Response } from "express";
import { SessionService } from "../services/session.service";
import { validateInput } from "../utils/validation/validateInput";
import { IdDto } from "../dtos/id.dto";

export const SessionController = {
  // ===========================
  // GET ALL SESSIONS
  // ===========================
  async getAll(req: Request, res: Response) {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const search = String(req.query.search || "");

      const result = await SessionService.getAll(page, limit, search);

      return res.status(200).json(result);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error" });
    }
  },

  // ===========================
  // GET SESSION BY ID
  // ===========================
  async getById(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;
      const session = await SessionService.getById(id);

      if (!session)
        return res.status(404).json({ message: "Session not found" });

      return res.status(200).json(session);
    } catch (err: any) {
      console.error("[SessionController][getById] Error:", err);
      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: "Server error" });
    }
  },

  // ===========================
  // GET SESSIONS BY USER
  // ===========================
  async getSessionsByUser(req: Request, res: Response) {
    try {
      const { id: userId } = (await validateInput(IdDto, req.params)).data;
      const sessions = await SessionService.getSessionsByUser(userId);
      return res.status(200).json(sessions);
    } catch (err: any) {
      console.error("[SessionController][getSessionsByUser] Error:", err);
      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: "Server error" });
    }
  },

  // ===========================
  // REMOVE SESSION BY ID
  // ===========================
  async removeById(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;
      await SessionService.remove(id);

      return res.status(200).json({ message: "Session removed successfully" });
    } catch (err: any) {
      console.error("[SessionController][removeById] Error:", err);

      if (err.message === "Session not found")
        return res.status(404).json({ message: err.message });

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  // ===========================
  // REMOVE ALL SESSIONS OF A USER
  // ===========================
  async removeByUserId(req: Request, res: Response) {
    try {
      const { id: userId } = (await validateInput(IdDto, req.params)).data;

      await SessionService.removeByUserId(userId);

      return res.status(200).json({
        message: "All sessions for user removed successfully",
      });
    } catch (err: any) {
      console.error("[SessionController][removeByUserId] Error:", err);

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: "Server error" });
    }
  },

  // ===========================
  // REMOVE ALL SESSIONS
  // ===========================
  async removeAll(req: Request, res: Response) {
    try {
      await SessionService.removeAll();
      return res
        .status(200)
        .json({ message: "All sessions removed successfully" });
    } catch (err) {
      console.error("[SessionController][removeAll] Error:", err);
      return res.status(500).json({ message: "Server error" });
    }
  },
};
