import type { Request, Response } from "express";
import { AdminWalletService } from "../../services/admin-wallet.service";

export const AdminWalletController = {
    /**
     * GET /api/admin/wallet
     * Lấy thông tin admin wallet
     */
    async getWalletInfo(_req: Request, res: Response) {
        try {
            const walletInfo = await AdminWalletService.getAdminWalletInfo();
            return res.status(200).json({
                status: true,
                message: "Admin wallet info retrieved successfully",
                data: walletInfo,
            });
        } catch (error: any) {
            return res.status(500).json({
                status: false,
                message: "Failed to get admin wallet info",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/admin/wallet/transactions
     * Lấy lịch sử giao dịch
     */
    async getTransactionHistory(req: Request, res: Response) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;
            const type = req.query.type as string | undefined;

            const result = await AdminWalletService.getTransactionHistory(page, limit, type);

            return res.status(200).json({
                status: true,
                message: "Transaction history retrieved successfully",
                data: result.transactions,
                pagination: result.pagination,
            });
        } catch (error: any) {
            return res.status(500).json({
                status: false,
                message: "Failed to get transaction history",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/admin/wallet/statistics
     * Lấy thống kê
     */
    async getStatistics(req: Request, res: Response) {
        try {
            const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
            const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

            const stats = await AdminWalletService.getStatistics(startDate, endDate);

            return res.status(200).json({
                status: true,
                message: "Statistics retrieved successfully",
                data: stats,
            });
        } catch (error: any) {
            return res.status(500).json({
                status: false,
                message: "Failed to get statistics",
                error: error.message,
            });
        }
    },

    /**
     * POST /api/admin/wallet/withdraw
     * Rút tiền từ admin wallet
     */
    async withdrawFunds(req: Request, res: Response) {
        try {
            const { amount, description, metadata } = req.body;

            if (!amount || amount <= 0) {
                return res.status(400).json({
                    status: false,
                    message: "Invalid amount",
                });
            }

            if (!description) {
                return res.status(400).json({
                    status: false,
                    message: "Description is required",
                });
            }

            const result = await AdminWalletService.withdrawFunds(amount, description, metadata);

            return res.status(200).json({
                status: true,
                message: "Withdrawal successful",
                data: {
                    wallet: result.wallet,
                    transaction: result.transaction,
                },
            });
        } catch (error: any) {
            return res.status(400).json({
                status: false,
                message: error.message || "Failed to withdraw funds",
            });
        }
    },
};
