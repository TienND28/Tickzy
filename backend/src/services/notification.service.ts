import { Types } from "mongoose";
import { Notification } from "../models/notification.model";
import { NotificationTarget } from "../models/notificationTarget.model";
import { NotificationType } from "../models/notificationType.model";
import type {
  CreateNotificationDto,
  UpdateNotificationDto,
} from "../dtos/notification.dto";
import { getIO } from "../configs/socket";

export const NotificationService = {
  async buildRoleFilter(user: any) {
    if (!user) return {};
    if (user.role === "admin") return {};

    const all = await NotificationTarget.findOne({ key: "all" });
    const role = await NotificationTarget.findOne({ key: user.role });
    const specificUsers = await NotificationTarget.findOne({
      key: "specific_users",
    });

    return {
      $or: [
        { target: all?._id },
        { target: role?._id },
        { target: specificUsers?._id, targetUsers: user._id },
      ],
    };
  },

  async getAllType() {
    return NotificationType.find();
  },

  async getAllTarget() {
    return NotificationTarget.find();
  },

  async getAllFiltered(params: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    target?: string;
    sortField?: string;
    sortOrder?: "asc" | "desc";
    status?: "active" | "deleted" | "all";
    roleFilter?: any;
  }) {
    const {
      page = 1,
      limit = 10,
      search,
      type,
      target,
      sortField = "createdAt",
      sortOrder = "desc",
      status = "all",
      roleFilter = {},
    } = params;

    const filter: any = {
      ...roleFilter,
    };

    if (search) {
      filter.$or = [
        ...(filter.$or || []),
        { title: new RegExp(search, "i") },
        { content: new RegExp(search, "i") },
      ];
    }

    if (type) filter.type = type;
    if (target) filter.target = target;

    if (status === "active") filter.isActive = true;
    else if (status === "deleted") filter.isActive = false;

    const sort: any = {};
    sort[sortField] = sortOrder === "desc" ? -1 : 1;

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      Notification.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate("type")
        .populate("target"),

      Notification.countDocuments(filter),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },

  async getById(id: string) {
    const notification = await Notification.findById(id)
      .populate("type")
      .populate("target");
    if (!notification) throw new Error("Notification not found");
    return notification;
  },

  async create(data: CreateNotificationDto) {
    const { typeObj, targetObj } = await validateIds(data.type, data.target);

    return await Notification.create({
      ...data,
      type: typeObj,
      target: targetObj,
    });
  },

  async update(id: string, data: UpdateNotificationDto) {
    await this.getById(id);

    const updateData: any = {};

    if (data.type) {
      const typeObj = new Types.ObjectId(data.type);
      updateData.type = typeObj;
    }
    if (data.target) {
      const targetObj = new Types.ObjectId(data.target);
      updateData.target = targetObj;
    }

    if (data.title !== undefined) updateData.title = data.title;
    if (data.content !== undefined) updateData.content = data.content;
    if (data.image !== undefined) updateData.image = data.image;

    return await Notification.findByIdAndUpdate(id, updateData, { new: true });
  },

  async softDelete(id: string) {
    const notification = await this.getById(id);

    if (!notification.isActive) throw new Error("Notification already deleted");
    notification.isActive = false;
    return notification.save();
  },

  async remove(id: string) {
    const notification = await this.getById(id);
    await notification.deleteOne();
    return true;
  },

  async restore(id: string) {
    const notification = await this.getById(id);

    if (notification.isActive) throw new Error("Notification is not deleted");
    notification.isActive = true;
    return notification.save();
  },

  async createEventApprovalNotification(
    organizerId: string,
    eventName: string,
    status: "approved" | "rejected",
    reason?: string
  ) {
    try {
      let notificationType = await NotificationType.findOne({ key: "event_approval" });
      if (!notificationType) {
        notificationType = await NotificationType.create({
          key: "event_approval",
          description: "Notifications about event approval status",
        });
      }

      let notificationTarget = await NotificationTarget.findOne({ key: "specific_users" });
      if (!notificationTarget) {
        notificationTarget = await NotificationTarget.create({
          key: "specific_users",
          description: "Notifications sent to specific users",
        });
      }

      const title = status === "approved"
        ? "Sự kiện của bạn đã được phê duyệt!"
        : "Sự kiện của bạn đã bị từ chối";

      let content = status === "approved"
        ? `Sự kiện "${eventName}" của bạn đã được admin phê duyệt và hiện đã được công khai. Người dùng có thể xem và đăng ký tham gia sự kiện của bạn.`
        : `Sự kiện "${eventName}" của bạn đã bị từ chối bởi admin.`;

      if (status === "rejected" && reason) {
        content += `\n\nLý do: ${reason}`;
      }

      const notification = await Notification.create({
        title,
        content,
        type: notificationType._id,
        target: notificationTarget._id,
        targetUsers: [new Types.ObjectId(organizerId)],
        isActive: true,
      });

      try {
        const io = getIO();
        io.to(organizerId).emit("notification", notification);
      } catch (socketError) {
        console.error("Socket emit error:", socketError);
      }

      return notification;
    } catch (error: any) {
      console.error("Error creating event approval notification:", error);
      throw new Error(`Failed to create notification: ${error.message}`);
    }
  },

  async createEventReminderNotification(
    userId: string,
    eventName: string,
    eventStartTime: Date
  ) {
    try {
      let notificationType = await NotificationType.findOne({ key: "event_reminder" });
      if (!notificationType) {
        notificationType = await NotificationType.create({
          key: "event_reminder",
          description: "Notifications reminding users about upcoming events",
        });
      }

      let notificationTarget = await NotificationTarget.findOne({ key: "specific_users" });
      if (!notificationTarget) {
        notificationTarget = await NotificationTarget.create({
          key: "specific_users",
          description: "Notifications sent to specific users",
        });
      }

      const title = `Sự kiện "${eventName}" sắp diễn ra`;

      const formattedDate = eventStartTime.toLocaleString("vi-VN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const content = `Sự kiện sẽ bắt đầu vào ${formattedDate}. Hãy chuẩn bị và đừng quên tham gia!`;

      const notification = await Notification.create({
        title,
        content,
        type: notificationType._id,
        target: notificationTarget._id,
        targetUsers: [new Types.ObjectId(userId)],
        isActive: true,
      });

      try {
        const io = getIO();
        io.to(userId).emit("notification", notification);
      } catch (socketError) {
        console.error("Socket emit error:", socketError);
      }

      return notification;
    } catch (error: any) {
      console.error("Error creating event reminder notification:", error);
      throw new Error(`Failed to create notification: ${error.message}`);
    }
  },
};

async function validateIds(typeId: string, targetId: string) {
  const typeObj = new Types.ObjectId(typeId);
  const targetObj = new Types.ObjectId(targetId);

  const typeExists = await NotificationType.exists({ _id: typeObj });
  if (!typeExists) throw new Error("Notification type not found");

  const targetExists = await NotificationTarget.exists({ _id: targetObj });
  if (!targetExists) throw new Error("Notification target not found");

  return {
    typeObj,
    targetObj,
  };
}
