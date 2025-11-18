// Mock settings service — simulates async API calls using localStorage
const STORAGE_KEY = "mock_user_settings_v1";

export interface UserSettings {
    notificationsEnabled: boolean;
    notificationChannels: string[]; // e.g. ['email','sms']
    twoFAEnabled: boolean;
    twoFAMethod?: "sms" | "authenticator" | "email";
    walletEnabled: boolean;
    walletInfo?: { provider: string; masked: string } | null;
    preferredArea?: { province?: string; district?: string; ward?: string; address?: string } | null;
}

const defaultSettings: UserSettings = {
    notificationsEnabled: true,
    notificationChannels: ["email"],
    twoFAEnabled: false,
    twoFAMethod: undefined,
    walletEnabled: false,
    walletInfo: null,
    preferredArea: null,
};

function simulateDelay<T>(result: T, ms = 600): Promise<T> {
    return new Promise((res) => setTimeout(() => res(result), ms));
}

export async function getUserSettings(): Promise<UserSettings> {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSettings));
        return simulateDelay(defaultSettings);
    }
    try {
        const parsed = JSON.parse(raw) as UserSettings;
        return simulateDelay(parsed);
    } catch (e) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSettings));
        return simulateDelay(defaultSettings);
    }
}

export async function saveUserSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
    const current = await getUserSettings();
    const next = { ...current, ...settings } as UserSettings;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return simulateDelay(next);
}

// 2FA flows
export async function sendTwoFACode(method: "sms" | "email"): Promise<{ success: boolean; message: string; code: string }> {
    // In real life code would not be returned to client. We return it here for convenient testing.
    const code = String(Math.floor(100000 + Math.random() * 900000));
    // Save pending code temporarily
    localStorage.setItem("mock_2fa_code", code);
    return simulateDelay({ success: true, message: `Mã xác thực đã được gửi qua ${method}`, code }, 900);
}

export async function verifyTwoFACode(code: string): Promise<{ success: boolean; message?: string }> {
    const stored = localStorage.getItem("mock_2fa_code");
    if (stored && stored === code) {
        localStorage.removeItem("mock_2fa_code");
        return simulateDelay({ success: true, message: "Xác thực thành công" }, 500);
    }
    return simulateDelay({ success: false, message: "Mã xác thực không đúng" }, 500);
}

// Wallet link/unlink
export async function linkWallet(provider: string, account: string): Promise<{ success: boolean; walletInfo: { provider: string; masked: string } }> {
    const masked = account.replace(/.(?=.{4})/g, "*");
    const info = { provider, masked };
    await saveUserSettings({ walletEnabled: true, walletInfo: info });
    return simulateDelay({ success: true, walletInfo: info }, 800);
}

export async function unlinkWallet(): Promise<{ success: boolean }> {
    await saveUserSettings({ walletEnabled: false, walletInfo: null });
    return simulateDelay({ success: true }, 400);
}

export default {
    getUserSettings,
    saveUserSettings,
    sendTwoFACode,
    verifyTwoFACode,
    linkWallet,
    unlinkWallet,
};
