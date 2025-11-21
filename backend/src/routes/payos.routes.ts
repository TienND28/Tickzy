// payos.routes.ts (Đã cập nhật)

import { Router } from "express";
// Xóa express vì không cần dùng raw body ở đây nữa
import { authRequired } from "../middlewares/auth.required";
import { createListingPayment, createOrderPayment} from "../controllers/payos.controller";

export const payosRoutes = Router();

// Organizer: tạo link thanh toán listing fee
payosRoutes.post("/listing-intents", authRequired, createListingPayment);

// Attendee: tạo link thanh toán order
payosRoutes.post("/order-intents", authRequired, createOrderPayment);
