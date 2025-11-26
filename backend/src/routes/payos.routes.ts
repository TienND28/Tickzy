import { Router } from "express";
import express from "express";
import { payOSWebhook } from "../controllers/payment/payos.controller";

export const payosWebhookRoutes = Router();

payosWebhookRoutes.post(
    "/webhook",
    express.raw({ type: "*/*" }),
    (req, _res, next) => {
        if (Buffer.isBuffer((req as any).body)) {
            (req as any).rawBody = (req as any).body.toString("utf8");
        } else if (typeof (req as any).body === "string") {
            (req as any).rawBody = (req as any).body;
        } else {
            (req as any).rawBody = "";
        }
        next();
    },
    payOSWebhook
);
