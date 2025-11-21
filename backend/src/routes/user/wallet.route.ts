import { Router } from "express";
import { protectRoute } from "../../middlewares/protectRoute";
import { WalletController } from "../../controllers/wallet/wallet.controller";

const router = Router();

// Tất cả các route trong file này đều cần authentication
router.use(protectRoute);

router.get("/wallet", WalletController.getWallet);
router.post("/wallet/deposit", WalletController.deposit);
router.post("/wallet/payment", WalletController.payment);
router.post("/wallet/verify-deposit", WalletController.verifyDeposit);

export default router;
