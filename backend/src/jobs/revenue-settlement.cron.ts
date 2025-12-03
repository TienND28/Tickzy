import cron from "node-cron";
import { RevenueSettlementService } from "../services/event-revenue";


/**
 * Scheduled Job: Tự động phân chia doanh thu cho các sự kiện đã kết thúc
 * Chạy mỗi ngày lúc 2:00 AM
 */
export function initRevenueSettlementCron() {
    // Chạy mỗi ngày lúc 2:00 AM
    cron.schedule("0 2 * * *", async () => {
        console.log("[CRON] Starting automatic revenue settlement...");

        try {
            const results = await RevenueSettlementService.autoSettleCompletedEvents();

            console.log("[CRON] Revenue settlement completed:");
            console.log(`  - Total events: ${results.total}`);
            console.log(`  - Success: ${results.success}`);
            console.log(`  - Failed: ${results.failed}`);

            if (results.errors.length > 0) {
                console.error("[CRON] Settlement errors:", results.errors);
            }
        } catch (error: any) {
            console.error("[CRON] Failed to run automatic settlement:", error.message);
        }
    });

    console.log("[CRON] Revenue settlement job initialized (runs daily at 2:00 AM)");
}

/**
 * Manual trigger cho testing
 * Có thể gọi từ API endpoint
 */
export async function manualSettlementTrigger() {
    console.log("[MANUAL] Starting manual revenue settlement...");

    try {
        const results = await RevenueSettlementService.autoSettleCompletedEvents();

        console.log("[MANUAL] Revenue settlement completed:");
        console.log(`  - Total events: ${results.total}`);
        console.log(`  - Success: ${results.success}`);
        console.log(`  - Failed: ${results.failed}`);

        return results;
    } catch (error: any) {
        console.error("[MANUAL] Failed to run manual settlement:", error.message);
        throw error;
    }
}
