import type { Request, Response } from "express";
import { OrganizationService } from "../../services/organization.service";
import { validateInput } from "../../utils/validation/validateInput";
import {
  CreateOrganizationDto,
  UpdateOrganizationDto,
} from "../../dtos/organization.dto";
import mongoose from "mongoose";
import { Membership } from "../../models/membership.model";

export const OrganizationController = {
  async create(req: Request, res: Response) {
    try {
      const { data } = await validateInput(CreateOrganizationDto, req.body);
      const userId = new mongoose.Types.ObjectId(req.user!._id);;

      // 🏗 Tạo org + owner membership (đã handle trong service)
      const organization = await OrganizationService.create({ data, userId });

      // 🔔 TODO: Emit socket event “organization_created” to owner/admins

      res.status(201).json({
        status: true,
        message: "Organization created successfully",
        organization,
      });
    } catch (error: any) {
      res.status(400).json({
        status: false,
        message: "Failed to create organization",
        error: error.message,
      });
    }
  },

  async getAll(_req: Request, res: Response) {
    try {
      const organizations = await OrganizationService.findAll();
      res.json({ data: organizations });
    } catch (error: any) {
      res.status(500).json({
        status: false,
        message: "Failed to get organizations",
        error: error.message,
      });
    }
  },

  async findMine(req: Request, res: Response) {
    try {
      const userId = new mongoose.Types.ObjectId(String(req.user?._id));

      const memberships = await Membership.find({
        user: userId,
        status: "active",
      });
      const orgIds = memberships.map((m) => m.organization);

      const organizations = await OrganizationService.findByUserOrMembership(
        userId,
        orgIds
      );
      res.json({ status: true, data: organizations });
    } catch (error) {
      console.error("FindMine error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  },

  async getOne(req: Request, res: Response) {
    try {
      const organization = await OrganizationService.findById(req.params.id);
      if (!organization)
        return res.status(404).json({ message: "Organization not found" });
      res.json({ data: organization });
    } catch (error: any) {
      res.status(400).json({
        status: false,
        message: "Failed to get organization",
        error: error.message,
      });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { data } = await validateInput(UpdateOrganizationDto, req.body);

      // 🔒 TODO: Check that only the owner can update org info
      const updated = await OrganizationService.update(req.params.id, data);
      if (!updated)
        return res.status(404).json({ message: "Organization not found" });
      res.json({
        status: true,
        message: "Organization updated successfully",
        data: updated,
      });
    } catch (error: any) {
      res.status(400).json({
        status: false,
        message: "Failed to update organization",
        error: error.message,
      });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      // 🔒 TODO: Only owner can delete
      const deleted = await OrganizationService.delete(req.params.id);
      if (!deleted)
        return res.status(404).json({ message: "Organization not found" });

      // 🔔 TODO: Emit socket event “organization_deleted”
      res.json({ status: true, message: "Organization deleted successfully" });
    } catch (error: any) {
      res.status(400).json({
        status: false,
        message: "Failed to delete organization",
        error: error.message,
      });
    }
  },
};
