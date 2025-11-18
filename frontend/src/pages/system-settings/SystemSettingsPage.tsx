import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import mockSettingsService, { UserSettings } from "../../services/mockSettingsService";
import { getProvinces, getDistrictsByProvince, getWardsByDistrict } from "../../data/vietnamAddresses";
import "./SystemSettingsPage.scss";

const SystemSettingsPage: React.FC = () => {
    const navigate = useNavigate();
    const [settings, setSettings] = useState<UserSettings | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // 2FA
    const [show2FAModal, setShow2FAModal] = useState(false);
    const [twoFAMethod, setTwoFAMethod] = useState<"sms" | "email" | "authenticator" | undefined>(undefined);
    const [twoFACode, setTwoFACode] = useState("");
    const [twoFAMessage, setTwoFAMessage] = useState<string | null>(null);

    // Wallet
    const [showWalletModal, setShowWalletModal] = useState(false);
    const [walletProvider, setWalletProvider] = useState("Momo");
    const [walletAccount, setWalletAccount] = useState("");
    const [walletMessage, setWalletMessage] = useState<string | null>(null);

    // Preferred area
    const [province, setProvince] = useState("");
    const [district, setDistrict] = useState("");
    const [ward, setWard] = useState("");
    const [addressDetail, setAddressDetail] = useState("");

    const [availableProvinces, setAvailableProvinces] = useState<string[]>([]);
    const [availableDistricts, setAvailableDistricts] = useState<string[]>([]);
    const [availableWards, setAvailableWards] = useState<string[]>([]);

    useEffect(() => {
        setAvailableProvinces(getProvinces());
    }, []);

    useEffect(() => {
        let mounted = true;
        (async () => {
            const s = await mockSettingsService.getUserSettings();
            if (!mounted) return;
            setSettings(s);
            if (s?.preferredArea) {
                setProvince(s.preferredArea.province || "");
                setDistrict(s.preferredArea.district || "");
                setWard(s.preferredArea.ward || "");
                setAddressDetail(s.preferredArea.address || "");
            }
        })();
        return () => { mounted = false };
    }, []);

    useEffect(() => {
        if (!province) {
            setAvailableDistricts([]);
            setDistrict("");
            setAvailableWards([]);
            setWard("");
            return;
        }
        setAvailableDistricts(getDistrictsByProvince(province));
        setDistrict("");
        setAvailableWards([]);
        setWard("");
    }, [province]);

    useEffect(() => {
        if (!district || !province) { setAvailableWards([]); setWard(""); return; }
        setAvailableWards(getWardsByDistrict(province, district));
        setWard("");
    }, [district, province]);

    // Optimistic: toggle notifications
    const toggleNotifications = (enabled: boolean) => {
        setSettings((p) => (p ? { ...p, notificationsEnabled: enabled } : { notificationsEnabled: enabled, notificationChannels: [], twoFAEnabled: false, twoFAMethod: undefined, walletEnabled: false, walletInfo: null, preferredArea: null }));
        setIsSaving(true);
        (async () => {
            try {
                const next = await mockSettingsService.saveUserSettings({ notificationsEnabled: enabled });
                setSettings(next);
            } catch (e) {
                setSettings((p) => (p ? { ...p, notificationsEnabled: !enabled } : p));
            } finally {
                setIsSaving(false);
            }
        })();
    };

    const saveNotificationChannels = (channels: string[]) => {
        setSettings((p) => (p ? { ...p, notificationChannels: channels } : { notificationsEnabled: true, notificationChannels: channels, twoFAEnabled: false, twoFAMethod: undefined, walletEnabled: false, walletInfo: null, preferredArea: null }));
        setIsSaving(true);
        (async () => {
            try {
                const next = await mockSettingsService.saveUserSettings({ notificationChannels: channels });
                setSettings(next);
            } catch (e) {
                try { const re = await mockSettingsService.getUserSettings(); setSettings(re); } catch { }
            } finally {
                setIsSaving(false);
            }
        })();
    };

    // 2FA flows (reuse mock service)
    const openEnable2FA = (method: "sms" | "email" | "authenticator") => {
        setTwoFAMethod(method);
        setTwoFACode("");
        setTwoFAMessage(null);
        setShow2FAModal(true);
    };

    const send2FACode = async (method: "sms" | "email") => {
        setTwoFAMessage("Đang gửi mã...");
        const resp = await mockSettingsService.sendTwoFACode(method);
        setTwoFAMessage(`${resp.message} (mã mẫu: ${resp.code})`);
    };

    const verify2FA = async () => {
        if (!twoFACode) return setTwoFAMessage("Vui lòng nhập mã");
        setTwoFAMessage("Đang xác thực...");
        const resp = await mockSettingsService.verifyTwoFACode(twoFACode);
        if (resp.success) {
            const next = await mockSettingsService.saveUserSettings({ twoFAEnabled: true, twoFAMethod: twoFAMethod });
            setSettings(next);
            setShow2FAModal(false);
        } else {
            setTwoFAMessage(resp.message || "Xác thực thất bại");
        }
    };

    const disable2FA = async () => {
        setIsSaving(true);
        try {
            const next = await mockSettingsService.saveUserSettings({ twoFAEnabled: false, twoFAMethod: undefined });
            setSettings(next);
        } finally {
            setIsSaving(false);
        }
    };

    // Wallet
    const openWallet = () => { setWalletProvider("Momo"); setWalletAccount(""); setWalletMessage(null); setShowWalletModal(true); };
    const linkWallet = async () => {
        if (!walletAccount) { setWalletMessage("Vui lòng nhập số điện thoại hoặc tài khoản"); return; }
        setWalletMessage("Đang liên kết...");
        const resp = await mockSettingsService.linkWallet(walletProvider, walletAccount);
        setSettings((p) => (p ? { ...p, walletEnabled: true, walletInfo: resp.walletInfo } : p));
        setTimeout(() => setShowWalletModal(false), 800);
    };
    const unlinkWallet = async () => {
        await mockSettingsService.unlinkWallet();
        setSettings((p) => (p ? { ...p, walletEnabled: false, walletInfo: null } : p));
    };

    // Preferred area
    const savePreferredArea = async () => {
        setIsSaving(true);
        try {
            const area = { province, district, ward, address: addressDetail };
            const next = await mockSettingsService.saveUserSettings({ preferredArea: area });
            setSettings(next);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="system-settings-page">
            <div className="settings-header">
                <h1>Cài đặt</h1>
                <p className="muted">Quản lý cài đặt: thông báo, xác thực, ví và khu vực ưu tiên.</p>
            </div>

            <div className="settings-grid">
                <section className="card notifications-card">
                    <header>
                        <h3>Thông báo</h3>
                        <div className="card-actions">
                            <label className="switch">
                                <input aria-label="Bật/tắt thông báo" type="checkbox" checked={!!settings?.notificationsEnabled} onChange={(e) => toggleNotifications(e.target.checked)} />
                                <span className="slider" />
                            </label>
                        </div>
                    </header>
                    <div className="card-body">
                        <p className="muted">Chọn kênh bạn muốn nhận thông báo</p>
                        <div className="checkbox-row">
                            <label><input type="checkbox" checked={settings?.notificationChannels.includes("email") ?? false} onChange={(e) => { const prev = settings?.notificationChannels || []; const next = e.target.checked ? [...prev, "email"] : prev.filter(c => c !== "email"); saveNotificationChannels(next); }} /> Email</label>
                            <label><input type="checkbox" checked={settings?.notificationChannels.includes("sms") ?? false} onChange={(e) => { const prev = settings?.notificationChannels || []; const next = e.target.checked ? [...prev, "sms"] : prev.filter(c => c !== "sms"); saveNotificationChannels(next); }} /> SMS</label>
                            <label><input type="checkbox" checked={settings?.notificationChannels.includes("push") ?? false} onChange={(e) => { const prev = settings?.notificationChannels || []; const next = e.target.checked ? [...prev, "push"] : prev.filter(c => c !== "push"); saveNotificationChannels(next); }} /> Push</label>
                        </div>
                    </div>
                </section>

                <section className="card twofa-card">
                    <header>
                        <h3>Bảo mật (2FA)</h3>
                        <div className="card-actions">
                            {settings?.twoFAEnabled ? <button className="btn-danger btn-small" onClick={disable2FA} disabled={isSaving}>Tắt</button> : <button className="btn-primary btn-small" onClick={() => openEnable2FA("sms")}>Bật</button>}
                        </div>
                    </header>
                    <div className="card-body">
                        <p className="muted">Xác thực hai yếu tố: bảo vệ tài khoản. Chọn phương thức để kích hoạt.</p>
                        {settings?.twoFAEnabled && <div className="muted">Đang bật: <strong>{settings.twoFAMethod}</strong></div>}
                        {!settings?.twoFAEnabled && (
                            <div className="twofa-actions">
                                <button className="btn-primary btn-small" onClick={() => openEnable2FA("sms")}>Bật qua SMS</button>
                                <button className="btn-primary btn-small" onClick={() => openEnable2FA("email")}>Bật qua Email</button>
                                <button className="btn-primary btn-small" onClick={() => openEnable2FA("authenticator")}>Bật qua Authenticator</button>
                            </div>
                        )}
                    </div>
                </section>

                <section className="card wallet-card">
                    <header>
                        <h3>Ví thanh toán</h3>
                        <div className="card-actions">
                            {settings?.walletEnabled ? (
                                <>
                                    <button className="btn-ghost btn-small" onClick={() => setShowWalletModal(true)}>Quản lý</button>
                                    <button className="btn-danger btn-small" onClick={unlinkWallet}>Ngắt liên kết</button>
                                </>
                            ) : (
                                <button className="btn-primary btn-small" onClick={openWallet}>Kích hoạt ví</button>
                            )}
                        </div>
                    </header>
                    <div className="card-body">
                        <p className="muted">Sử dụng ví để thanh toán nhanh.</p>
                        {settings?.walletEnabled && settings.walletInfo && <div className="muted">Ví: <strong>{settings.walletInfo.provider}</strong> • {settings.walletInfo.masked}</div>}
                    </div>
                </section>

                <section className="card area-card">
                    <header>
                        <h3>Ưu tiên khu vực</h3>
                        <div className="card-actions">
                            <button className="btn-primary btn-small" onClick={savePreferredArea} disabled={isSaving}>Lưu</button>
                        </div>
                    </header>
                    <div className="card-body">
                        <div className="area-row">
                            <select className="form-control" aria-label="Chọn Tỉnh/Thành" value={province} onChange={(e) => { setProvince(e.target.value); }}>
                                <option value="">Chọn Tỉnh/Thành</option>
                                {availableProvinces.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                            <select className="form-control" aria-label="Chọn Quận/Huyện" value={district} onChange={(e) => { setDistrict(e.target.value); }}>
                                <option value="">Chọn Quận/Huyện</option>
                                {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <select className="form-control" aria-label="Chọn Phường/Xã" value={ward} onChange={(e) => setWard(e.target.value)}>
                                <option value="">Chọn Phường/Xã</option>
                                {availableWards.map(w => <option key={w} value={w}>{w}</option>)}
                            </select>
                        </div>
                        <input className="form-control address-detail" placeholder="Địa chỉ cụ thể (số nhà, ngõ, đường...)" value={addressDetail} onChange={(e) => setAddressDetail(e.target.value)} />
                    </div>
                </section>
            </div>

            {/* 2FA modal */}
            {show2FAModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h4>Kích hoạt 2FA ({twoFAMethod})</h4>
                        {twoFAMessage && <div className="muted">{twoFAMessage}</div>}
                        {twoFAMethod !== "authenticator" && (
                            <div>
                                <button className="btn-primary btn-small" onClick={() => send2FACode(twoFAMethod as any)}>Gửi mã</button>
                                <div className="form-group">
                                    <label>Mã xác thực</label>
                                    <input className="form-control" value={twoFACode} onChange={(e) => setTwoFACode(e.target.value)} placeholder="Nhập mã" />
                                </div>
                                <div className="modal-actions">
                                    <button className="btn-primary" onClick={verify2FA}>Xác nhận</button>
                                    <button className="btn-ghost" onClick={() => setShow2FAModal(false)}>Hủy</button>
                                </div>
                            </div>
                        )}
                        {twoFAMethod === "authenticator" && (
                            <div>
                                <p>Quét mã QR bằng app Authenticator và nhập mã 6 chữ số.</p>
                                <div className="qr-placeholder">[QR MOCK]</div>
                                <div className="form-group">
                                    <label>Mã xác thực</label>
                                    <input className="form-control" value={twoFACode} onChange={(e) => setTwoFACode(e.target.value)} placeholder="Nhập mã" />
                                </div>
                                <div className="modal-actions">
                                    <button className="btn-primary" onClick={verify2FA}>Xác nhận</button>
                                    <button className="btn-ghost" onClick={() => setShow2FAModal(false)}>Hủy</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Wallet modal */}
            {showWalletModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h4>Liên kết Ví</h4>
                        {walletMessage && <div className="muted">{walletMessage}</div>}
                        <div className="form-group">
                            <label>Nhà cung cấp</label>
                            <select aria-label="Chọn nhà cung cấp ví" className="form-control" value={walletProvider} onChange={(e) => setWalletProvider(e.target.value)}>
                                <option value="Momo">Momo</option>
                                <option value="VNPay">VNPay</option>
                                <option value="ZaloPay">ZaloPay</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Tài khoản/SDT</label>
                            <input className="form-control" value={walletAccount} onChange={(e) => setWalletAccount(e.target.value)} placeholder="Số điện thoại hoặc ID ví" />
                        </div>
                        <div className="modal-actions">
                            <button className="btn-primary" onClick={linkWallet}>Liên kết</button>
                            <button className="btn-ghost" onClick={() => setShowWalletModal(false)}>Hủy</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SystemSettingsPage;
