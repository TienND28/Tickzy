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

function resolveCtor(mod: any) {
    if (typeof mod === "function") return mod;
    if (mod && typeof mod.default === "function") return mod.default;
    if (mod && typeof mod.PayOS === "function") return mod.PayOS;
    if (mod?.default?.PayOS && typeof mod.default.PayOS === "function")
        return mod.default.PayOS;

    throw new Error("[payOS] Cannot resolve constructor from @payos/node");
}

const PayOSCtor: any = resolveCtor(PayOSImport);

export const payos = new PayOSCtor(
    PAYOS_CLIENT_ID,
    PAYOS_API_KEY,
    PAYOS_CHECKSUM_KEY
);

console.log(`[payOS] Initialized with ClientID: ${PAYOS_CLIENT_ID?.substring(0, 10)}...`);
