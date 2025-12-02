import { MembershipService } from "../../services/membership.service";
import { validateInput } from "../../utils/validation/validateInput";
import { CreateMembershipDto, UpdateMembershipDto } from "../../dtos/membership.dto";
import type { Request, Response } from "express";

export const MembershipController = {
  async create(req: Request, res: Response) {
    try {
      const { data } = await validateInput(CreateMembershipDto, req.body);

      // 🔒 Optional: kiểm tra quyền người mời
      // TODO: Validate that only owner or manager can invite
      // if (req.user.role !== "owner" && req.user.role !== "manager") {
      //   return res.status(403).json({ status: false, message: "Permission denied" });
      // }

      const membership = await MembershipService.create(data);
      res.status(201).json({ status: true, data: membership });
    } catch (error: any) {
      res.status(400).json({ status: false, message: error.message });
    }
  },

  async getAll(_req: Request, res: Response) {
    try {
      const data = await MembershipService.findAll();
      res.json({ status: true, data });
    } catch (error: any) {
      res.status(500).json({ status: false, message: error.message });
    }
  },

  async getOne(req: Request, res: Response) {
    try {
      const membership = await MembershipService.findById(req.params.id);
      if (!membership) return res.status(404).json({ message: "Not found" });
      res.json({ status: true, data: membership });
    } catch (error: any) {
      res.status(400).json({ status: false, message: error.message });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { data } = await validateInput(UpdateMembershipDto, req.body);

      // 🔒 TODO: Validate role update rules
      // - Only owner can upgrade roles
      // - Managers can’t modify owner/admin roles

      const updated = await MembershipService.update(req.params.id, data);
      if (!updated) return res.status(404).json({ message: "Not found" });
      res.json({ status: true, data: updated });
    } catch (error: any) {
      res.status(400).json({ status: false, message: error.message });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      // 🔒 TODO: check permission (only owner can remove members)
      const deleted = await MembershipService.delete(req.params.id);
      if (!deleted) return res.status(404).json({ message: "Not found" });

      // 🔔 TODO: in future, emit socket event "member_removed"
      res.json({ status: true, message: "Deleted successfully" });
    } catch (error: any) {
      res.status(400).json({ status: false, message: error.message });
    }
  },
};
