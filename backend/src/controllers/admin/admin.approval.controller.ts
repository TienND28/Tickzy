import type { Request, Response } from "express";
import { EventService } from "../../services/event.service";
import { EventApproval } from "../../models/eventApproval.model";
import { Types } from "mongoose";
import { UserService } from "../../services/user.service";
import { NotificationService } from "../../services/notification.service";

export const AdminApprovalController = {
  async approveEvent(req: Request, res: Response) {
    try {
      const { id } = req.params; // eventId
      const adminId = req.user?._id;

      // Find the approval record
      const approval = await EventApproval.findOne({ eventId: id, status: "pending" });
      if (!approval) {
        return res.status(404).json({
          success: false,
          message: "No pending approval found for this event",
        });
      }

      // Update approval status
      approval.status = "approved";
      approval.reviewedBy = new Types.ObjectId(adminId);
      approval.reviewedAt = new Date();
      await approval.save();

      // Update event to published
      const event = await EventService.update(id, { isPublished: true });
      if (!event) {
        return res.status(404).json({
          success: false,
          message: "Event not found or already deleted",
        });
      }

      await UserService.updateRole(event.organizerId.toString(), "organizer");

      try {
        await NotificationService.createEventApprovalNotification(
          event.organizerId.toString(),
          event.name || "Untitled Event",
          "approved"
        );
      } catch (notifError: any) {
        console.error("Failed to send approval notification:", notifError.message);
      }

      return res.json({
        success: true,
        message: "Event approved successfully",
        data: { event, approval }
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: "Failed to approve event",
        error: error.message
      });
    }
  },

  async rejectEvent(req: Request, res: Response) {
    try {
      const { id } = req.params; // eventId
      const { reason, violationTypes } = req.body;
      const adminId = req.user?._id;

      if (!reason) {
        return res.status(400).json({
          success: false,
          message: "Reason for rejection is required"
        });
      }

      const approval = await EventApproval.findOne({ eventId: id, status: "pending" });
      if (!approval) {
        return res.status(404).json({
          success: false,
          message: "No pending approval found for this event"
        });
      }

      approval.status = "rejected";
      approval.reason = reason;
      approval.violationTypes = violationTypes;
      approval.reviewedBy = new Types.ObjectId(adminId);
      approval.reviewedAt = new Date();
      await approval.save();

      const event = await EventService.getById(id);

      if (event) {
        try {
          await NotificationService.createEventApprovalNotification(
            event.organizerId.toString(),
            event.name || "Untitled Event",
            "rejected",
            reason
          );
        } catch (notifError: any) {
          console.error("Failed to send rejection notification:", notifError.message);
        }
      }

      return res.json({
        success: true,
        message: "Event rejected successfully",
        data: { approval }
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: "Failed to reject event",
        error: error.message
      });
    }
  }
};