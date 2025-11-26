import { Router } from "express";
import { protectRoute } from "../../middlewares/protectRoute";
import { WalletController } from "../../controllers/wallet/wallet.controller";

const router = Router();

router.use(protectRoute);

router.get("/wallet", WalletController.getWallet);
router.post("/wallet/create-deposit", WalletController.createDepositIntent);
router.get("/wallet/check-deposit/:orderCode", WalletController.checkDepositStatus);
router.post("/wallet/payment", WalletController.payment);

export default router;
