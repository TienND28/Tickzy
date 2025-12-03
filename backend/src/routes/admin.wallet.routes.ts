import express from "express";
import { AdminWalletController } from "../controllers/admin/admin.wallet.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { requireAdmin } from "../middlewares/roleCheck";

const router = express.Router();

// GET /api/admin/wallet - Lấy thông tin ví admin
router.get(
    "/",
    protectRoute,
    requireAdmin,
    AdminWalletController.getWalletInfo
);

// GET /api/admin/wallet/transactions - Lấy lịch sử giao dịch
router.get(
    "/transactions",
    protectRoute,
    requireAdmin,
    AdminWalletController.getTransactionHistory
);

// GET /api/admin/wallet/statistics - Lấy thống kê
router.get(
    "/statistics",
    protectRoute,
    requireAdmin,
    AdminWalletController.getStatistics
);

// POST /api/admin/wallet/withdraw - Rút tiền
router.post(
    "/withdraw",
    protectRoute,
    requireAdmin,
    AdminWalletController.withdrawFunds
);

export default router;
