import cron from "node-cron";
import { Event } from "../models/event.model";
import { Order } from "../models/order.model";
import { NotificationService } from "../services/notification.service";
import { EmailService } from "../services/email.service";

/**
 * Scheduled Job: Tự động gửi thông báo và email nhắc nhở cho users khi sự kiện còn 24h nữa diễn ra
 * Chạy mỗi giờ lúc phút thứ 0
 */
export function initEventReminderCron() {
    // Chạy mỗi giờ lúc phút thứ 0
    cron.schedule("0 * * * *", async () => {
        console.log("[CRON] Checking for upcoming events (24h reminder)...");

        try {
            const now = new Date();
            // Tìm sự kiện sắp diễn ra trong 24-25h tới
            // (khoảng 1 giờ để tránh gửi trùng nếu cron chạy mỗi giờ)
            const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
            const in25Hours = new Date(now.getTime() + 25 * 60 * 60 * 1000);

            const upcomingEvents = await Event.find({
                isPublished: true,
                startTime: { $gte: in24Hours, $lt: in25Hours },
            }).populate("venue");

            console.log(`[CRON] Found ${upcomingEvents.length} upcoming events`);

            for (const event of upcomingEvents) {
                try {
                    // Xác định tên địa điểm
                    let venueName = "Chưa cập nhật";
                    if (event.customVenue && event.customVenue.name) {
                        venueName = event.customVenue.name;
                    } else if (event.venue && (event.venue as any).name) {
                        venueName = (event.venue as any).name;
                    }

                    // Tìm tất cả users đã mua vé cho sự kiện này (status = PAID)
                    const paidOrders = await Order.find({
                        eventId: event._id,
                        status: "PAID",
                    }).select("userId buyerEmail buyerName");

                    // Group by userId để tránh gửi trùng lặp (một user có thể mua nhiều vé/nhiều order)
                    const usersToNotify = new Map<string, { email: string; name: string }>();

                    for (const order of paidOrders) {
                        if (order.userId) {
                            usersToNotify.set(order.userId.toString(), {
                                email: order.buyerEmail,
                                name: order.buyerName,
                            });
                        }
                    }

                    console.log(`[CRON] Event "${event.name}": ${usersToNotify.size} users to notify`);

                    // Gửi thông báo và email cho từng user
                    for (const [userId, userInfo] of usersToNotify) {
                        // 1. Gửi In-App Notification
                        try {
                            await NotificationService.createEventReminderNotification(
                                userId,
                                event.name || "Sự kiện",
                                event.startTime!
                            );
                        } catch (notifError: any) {
                            console.error(
                                `[CRON] Failed to send notification to user ${userId}:`,
                                notifError.message
                            );
                        }

                        // 2. Gửi Email
                        try {
                            await EmailService.sendEventReminderEmail({
                                to: userInfo.email,
                                userName: userInfo.name,
                                eventName: event.name || "Sự kiện",
                                eventStartTime: event.startTime!,
                                venueName: venueName,
                            });
                        } catch (emailError: any) {
                            console.error(
                                `[CRON] Failed to send email to ${userInfo.email}:`,
                                emailError.message
                            );
                        }
                    }

                    console.log(`[CRON] ✅ Processed reminders for event: ${event.name}`);
                } catch (eventError: any) {
                    console.error(
                        `[CRON] Error processing event ${event.name}:`,
                        eventError.message
                    );
                }
            }
        } catch (error: any) {
            console.error("[CRON] Event reminder cron error:", error.message);
        }
    });

    console.log("[CRON] Event reminder job initialized (runs hourly at minute 0)");
}
