import PayOSImport from "@payos/node";
import { ENV } from "../configs/env";

function requireEnv(name: keyof typeof ENV | string) {
    const val = (ENV as any)[name] ?? process.env[name as string];
    if (!val) {
        console.warn(`[payOS] Missing env: ${name} - using placeholder for testing`);
        return "";
    }
    return val as string;
}

export const PAYOS_CLIENT_ID = requireEnv("PAYOS_CLIENT_ID");
export const PAYOS_API_KEY = requireEnv("PAYOS_API_KEY");
export const PAYOS_CHECKSUM_KEY = requireEnv("PAYOS_CHECKSUM_KEY");

export const PAYOS_RETURN_URL =
    (ENV as any).PAYOS_RETURN_URL || process.env.PAYOS_RETURN_URL || "http://localhost:3000/payment/return";
export const PAYOS_CANCEL_URL =
    (ENV as any).PAYOS_CANCEL_URL || process.env.PAYOS_CANCEL_URL || "http://localhost:3000/payment/cancel";

/** --- Robust ESM/CJS interop cho @payos/node --- */
function resolveCtor(mod: any) {
    // CommonJS: module.exports = class ...
    if (typeof mod === "function") return mod;
    // ESM default export: export default class ...
    if (mod && typeof mod.default === "function") return mod.default;
    // Named export: export class PayOS {}
    if (mod && typeof mod.PayOS === "function") return mod.PayOS;
    // Một số bundlers: export default { PayOS: class ... }
    if (mod?.default?.PayOS && typeof mod.default.PayOS === "function")
        return mod.default.PayOS;

    throw new Error("[payOS] Cannot resolve constructor from @payos/node");
}

const PayOSCtor: any = resolveCtor(PayOSImport);

// Tạo client dùng ctor đã resolve
export const payos = new PayOSCtor(
    PAYOS_CLIENT_ID,
    PAYOS_API_KEY,
    PAYOS_CHECKSUM_KEY
);

console.log(`[payOS] Initialized with ClientID: ${PAYOS_CLIENT_ID?.substring(0, 10)}...`);
