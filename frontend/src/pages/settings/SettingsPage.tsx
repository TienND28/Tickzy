import React, { useState } from 'react';
import './SettingsPage.scss';

/*
  SettingsPage - Mô tả cho developer (Tiếng Việt)

  Mục đích:
  - Đây là page mẫu UI cho phần Cài đặt người dùng.
  - Các toggle/select hiện tại chỉ là mẫu để demo giao diện.

  Những chỗ cần Việ t (backend) xử lý:
  1) Lưu / lấy cài đặt chung của user
    - Endpoint gợi ý: GET /api/user/settings  (trả về object settings)
                 PUT /api/user/settings  (cập nhật toàn bộ hoặc 1 phần)
    - Khi load page: gọi GET để set state ban đầu (notifyEmail, notifySms, twoFAEnabled, walletEnabled, preferredRegion)
    - Khi nhấn "Lưu cài đặt": gọi PUT để lưu các giá trị hiện tại.

  2) 2FA (Xác thực hai yếu tố)
    - Quy trình (mẫu giống Facebook):
      a) Người dùng bật 2FA -> frontend gọi POST /api/user/2fa/setup để tạo secret và trả về QR + secret
      b) Người dùng xác nhận mã OTP lần đầu -> POST /api/user/2fa/confirm với mã OTP
      c) Backend lưu trạng thái 2FA cho user
    - Trong mã mẫu này: chỉ hiện message, cần mở modal hoặc trang con để hiển thị QR và nhập OTP.

  3) Ví thanh toán
    - Endpoint gợi ý: GET/PUT /api/user/wallet hoặc /api/user/payment-methods
    - Nếu bật ví cần flow nạp tiền, hiển thị số dư -> phụ thuộc backend/payment provider.

  4) Ưu tiên khu vực
    - Endpoint gợi ý: GET/PUT /api/user/region-preference
    - Khi chọn khu vực, backend nên lưu lựa chọn này và khi trả danh sách sự kiện, backend ưu tiên các sự kiện theo region đó.

  TODOs trong code:
  - [ ] Gọi API để lấy settings lúc mount (useEffect)
  - [ ] Gọi API để lưu settings khi nhấn "Lưu cài đặt"
  - [ ] Triển khai flow 2FA: setup -> confirm
  - [ ] Nói với backend về contract các endpoint phía trên

  Ghi chú nhỏ:
  - Dùng `axiosClient` hiện có (xem `src/api/axiosClient.ts`) để gọi API có sẵn token.
  - Nếu muốn, tôi có thể nối sẵn các cuộc gọi API giả để demo (placeholder).
*/

const SettingsPage: React.FC = () => {
    const [notifyEmail, setNotifyEmail] = useState(true);
    const [notifySms, setNotifySms] = useState(false);
    const [twoFAEnabled, setTwoFAEnabled] = useState(false);
    const [walletEnabled, setWalletEnabled] = useState(false);
    const [preferredRegion, setPreferredRegion] = useState('all');

    // Demo states for wallet and 2FA flows
    const [balance, setBalance] = useState<number>(0);
    const [topupAmount, setTopupAmount] = useState<number>(0);
    const [phoneFor2FA, setPhoneFor2FA] = useState<string>('');
    const [otpCode, setOtpCode] = useState<string>('');
    const [regionAddress, setRegionAddress] = useState<string>('');
    const [message, setMessage] = useState<string | null>(null);

    const regions = [
        { value: 'all', label: 'Tất cả' },
        { value: 'hanoi', label: 'Hà Nội' },
        { value: 'hcm', label: 'TP. Hồ Chí Minh' },
        { value: 'danang', label: 'Đà Nẵng' },
        { value: 'others', label: 'Khác' },
    ];

    const handleSave = () => {
        const settings = { notifyEmail, notifySms, twoFAEnabled, walletEnabled, preferredRegion, regionAddress };
        console.log('Save settings (demo):', settings);
        setMessage('✅ Cài đặt đã được lưu.');
        setTimeout(() => setMessage(null), 3000);
        // TODO: gọi API PUT /api/user/settings để lưu trên backend
    };

    return (
        <div className="settings-page">
            <div className="settings-card">
                <h1>Cài đặt</h1>

                <section id="notifications" className="settings-section">
                    <h2>Thông báo</h2>
                    <p>Quản lý kênh và trạng thái thông báo.</p>

                    <div className="setting-row">
                        <div className="label">Email</div>
                        <div className="control">
                            <label className="switch" aria-label="Email notifications toggle">
                                <input aria-label="Email notifications" type="checkbox" checked={notifyEmail} onChange={() => setNotifyEmail(!notifyEmail)} />
                                <span className="slider" />
                            </label>
                        </div>
                    </div>

                    <div className="setting-row">
                        <div className="label">SMS</div>
                        <div className="control">
                            <label className="switch" aria-label="SMS notifications toggle">
                                <input aria-label="SMS notifications" type="checkbox" checked={notifySms} onChange={() => setNotifySms(!notifySms)} />
                                <span className="slider" />
                            </label>
                        </div>
                    </div>

                    {(notifyEmail || notifySms) && (
                        <div className="notification-controls">
                            <div className="setting-row">
                                <div className="label">Tần suất</div>
                                <div className="control">
                                    <select aria-label="Notification frequency">
                                        <option value="immediately">Gửi ngay</option>
                                        <option value="daily">Hàng ngày</option>
                                        <option value="weekly">Hàng tuần</option>
                                    </select>
                                </div>
                            </div>

                            <div className="setting-row">
                                <div className="label">Hành động</div>
                                <div className="control">
                                    <button className="btn-save" onClick={() => { setMessage('Thông báo kiểm tra đã được gửi.'); setTimeout(() => setMessage(null), 3000); }}>Gửi thông báo</button>
                                </div>
                            </div>

                            <p className="small-note">Ghi chú: Bật kênh sẽ cho phép hệ thống gửi thông báo. Cần backend để lưu và gửi thực tế.</p>
                        </div>
                    )}
                </section>

                <section id="security" className="settings-section">
                    <h2>Bảo mật</h2>
                    <p>Thiết lập bảo mật, 2FA.</p>

                    <div className="setting-row">
                        <div className="label">Xác thực hai yếu tố (2FA)</div>
                        <div className="control">
                            <label className="switch" aria-label="2FA toggle">
                                <input aria-label="Enable 2FA" type="checkbox" checked={twoFAEnabled} onChange={() => setTwoFAEnabled(!twoFAEnabled)} />
                                <span className="slider" />
                            </label>
                        </div>
                    </div>

                    {twoFAEnabled && (
                        <div className="twofa-setup">
                            <p className="small-note">Quy trình: nhập số điện thoại → gửi mã OTP → xác nhận. Backend cần hỗ trợ các endpoint tương ứng.</p>
                            <div className="setting-row">
                                <div className="label">Số điện thoại</div>
                                <div className="control">
                                    <input className="settings-input" type="tel" value={phoneFor2FA} onChange={(e) => setPhoneFor2FA(e.target.value)} placeholder="+84 9xx xxx xxx" />
                                </div>
                            </div>

                            <div className="setting-row">
                                <div className="label">Gửi mã</div>
                                <div className="control">
                                    <button className="btn-save" onClick={() => { setMessage('Mã OTP đã được gửi.'); setTimeout(() => setMessage(null), 3000); }}>Gửi mã OTP</button>
                                </div>
                            </div>

                            <div className="setting-row">
                                <div className="label">Mã xác thực</div>
                                <div className="control">
                                    <input className="settings-input" type="text" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="Nhập mã OTP" />
                                </div>
                            </div>

                            <p className="small-note">Lưu ý: Sau khi xác thực thành công, backend phải lưu trạng thái 2FA cho user và cung cấp phương án khôi phục.</p>
                        </div>
                    )}
                </section>

                <section id="wallet" className="settings-section">
                    <h2>Ví thanh toán</h2>
                    <p>Quản lý trạng thái ví và phương thức thanh toán.</p>

                    <div className="setting-row">
                        <div className="label">Kích hoạt ví</div>
                        <div className="control">
                            <label className="switch" aria-label="Wallet toggle">
                                <input aria-label="Enable wallet" type="checkbox" checked={walletEnabled} onChange={() => setWalletEnabled(!walletEnabled)} />
                                <span className="slider" />
                            </label>
                        </div>
                    </div>

                    {walletEnabled && (
                        <div className="wallet-panel">
                            <div className="setting-row">
                                <div className="label">Số dư hiện tại</div>
                                <div className="control">
                                    <strong>{balance.toLocaleString('vi-VN')} ₫</strong>
                                </div>
                            </div>

                            <div className="setting-row">
                                <div className="label">Nạp tiền</div>
                                <div className="control">
                                    <div className="topup-controls">
                                        <input className="settings-input" type="number" min={0} value={topupAmount} placeholder="Số tiền (VNĐ)" onChange={(e) => setTopupAmount(Number(e.target.value))} />
                                        <button className="btn-topup btn-save" onClick={() => { setBalance(balance + (topupAmount || 0)); setTopupAmount(0); setMessage('Giao dịch nạp tiền được ghi nhận.'); setTimeout(() => setMessage(null), 3000); }}>Nạp</button>
                                    </div>
                                </div>
                            </div>

                            <p className="small-note">Ghi chú: Đây là demo. Cần tích hợp cổng thanh toán và API backend để xử lý nạp/rút.</p>
                        </div>
                    )}
                </section>

                <section id="region" className="settings-section">
                    <h2>Ưu tiên khu vực</h2>

                    <div className="setting-row">
                        <div className="label">Khu vực ưu tiên</div>
                        <div className="control">
                            <select className="settings-select" aria-label="Preferred region" value={preferredRegion} onChange={(e) => setPreferredRegion(e.target.value)}>
                                {regions.map((r) => (
                                    <option key={r.value} value={r.value}>{r.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="setting-row">
                        <div className="label">Địa chỉ cụ thể (tùy chọn)</div>
                        <div className="control">
                            <input className="settings-input" type="text" value={regionAddress} onChange={(e) => setRegionAddress(e.target.value)} placeholder="Nhập tên khu vực hoặc địa chỉ" aria-label="Preferred address" />
                        </div>
                    </div>

                    <div className="region-note">
                        <p>Ghi chú: Khi người dùng chọn khu vực hoặc nhập địa chỉ, backend cần lưu lựa chọn và ưu tiên trả về sự kiện theo khu vực đã chọn.</p>
                    </div>
                </section>

                <div className="actions">
                    <button className="btn-save" onClick={handleSave}>Lưu cài đặt</button>
                </div>
                {message && <p className="success-message">{message}</p>}
            </div>
        </div>
    );
};

export default SettingsPage;
