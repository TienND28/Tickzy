/**
 * Event Revenue Services - Modular Architecture
 * 
 * Tách nhỏ EventRevenueService thành các modules riêng biệt:
 * - RevenueTrackingService: Tracking ticket sales
 * - RevenueSettlementService: Settlement logic
 * - RevenueStatisticsService: Statistics & reporting
 */

export { RevenueTrackingService } from "./revenue-tracking.service";
export { RevenueSettlementService } from "./revenue-settlement.service";
export { RevenueStatisticsService } from "./revenue-statistics.service";

// Backward compatibility: Export combined service
import { RevenueTrackingService } from "./revenue-tracking.service";
import { RevenueSettlementService } from "./revenue-settlement.service";
import { RevenueStatisticsService } from "./revenue-statistics.service";

/**
 * EventRevenueService - Facade pattern
 * Kết hợp tất cả các services nhỏ để giữ backward compatibility
 */
export const EventRevenueService = {
    // Tracking methods
    recordTicketSale: RevenueTrackingService.recordTicketSale.bind(RevenueTrackingService),
    getEventRevenue: RevenueTrackingService.getEventRevenue.bind(RevenueTrackingService),
    hasRevenueRecord: RevenueTrackingService.hasRevenueRecord.bind(RevenueTrackingService),

    // Settlement methods
    settleEventRevenue: RevenueSettlementService.settleEventRevenue.bind(RevenueSettlementService),
    getPendingSettlements: RevenueSettlementService.getPendingSettlements.bind(RevenueSettlementService),
    autoSettleCompletedEvents: RevenueSettlementService.autoSettleCompletedEvents.bind(RevenueSettlementService),
    isEventSettled: RevenueSettlementService.isEventSettled.bind(RevenueSettlementService),

    // Statistics methods
    getEventRevenueStats: RevenueStatisticsService.getEventRevenueStats.bind(RevenueStatisticsService),
    getAdminRevenueOverview: RevenueStatisticsService.getAdminRevenueOverview.bind(RevenueStatisticsService),
    getOrganizerRevenueStats: RevenueStatisticsService.getOrganizerRevenueStats.bind(RevenueStatisticsService),
    getTopOrganizers: RevenueStatisticsService.getTopOrganizers.bind(RevenueStatisticsService),
    getRevenueByDateRange: RevenueStatisticsService.getRevenueByDateRange.bind(RevenueStatisticsService),
};
