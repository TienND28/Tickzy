import React, { useState, useEffect } from 'react';
import { DollarSign, Calendar, Ticket, TrendingUp, CheckCircle, XCircle, RefreshCw, AlertCircle, Bell } from 'lucide-react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import { adminRevenueApi, PendingSettlement, RevenueOverview } from '../../../services/adminRevenueService';
import { adminWalletApi, AdminWalletInfo } from '../../../services/adminWalletService';
import { getAllNotifications, deleteNotification, Notification } from '../../../services/notificationService';
import './RevenueManagement.scss';

const RevenueManagement: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [walletInfo, setWalletInfo] = useState<AdminWalletInfo | null>(null);
  const [overview, setOverview] = useState<RevenueOverview | null>(null);
  const [pendingSettlements, setPendingSettlements] = useState<PendingSettlement[]>([]);
  const [settlingEventId, setSettlingEventId] = useState<string | null>(null);
  const [autoSettling, setAutoSettling] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [withdrawalRequests, setWithdrawalRequests] = useState<Notification[]>([]);

  const formatCurrency = (amount: number | undefined | null) => {
    const value = amount || 0;
    return new Intl.NumberFormat('vi-VN').format(value) + ' ₫';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [wallet, revenue, pending, notifications] = await Promise.all([
        adminWalletApi.getWalletInfo(),
        adminRevenueApi.getOverview(),
        adminRevenueApi.getPendingSettlements(),
        getAllNotifications({ page: 1, limit: 100, status: 'active' })
      ]);
      setWalletInfo(wallet);
      setOverview(revenue);
      setPendingSettlements(pending);
      
      // ✅ FIXED: Filter notifications về withdrawal requests và chỉ hiển thị cho các event chưa được settle
      // Lấy danh sách eventId đã được settle (không có trong pendingSettlements)
      const pendingEventIds = new Set(pending.map((s: PendingSettlement) => s.eventId._id));
      
      const withdrawalNotifs = notifications.data.filter((notif: Notification) => {
        // Chỉ lấy thông báo về withdrawal requests
        if (!notif.title.includes('Yêu cầu rút tiền') && !notif.title.includes('withdrawal')) {
          return false;
        }
        
        // Extract eventId từ content
        const eventIdMatch = notif.content.match(/Mã: ([a-f0-9]{24})/i);
        if (!eventIdMatch) {
          return true; // Nếu không tìm thấy eventId, vẫn hiển thị (fallback)
        }
        
        const eventId = eventIdMatch[1];
        // ✅ FIXED: Chỉ hiển thị thông báo cho các event còn trong pendingSettlements
        return pendingEventIds.has(eventId);
      });
      
      setWithdrawalRequests(withdrawalNotifs);
    } catch (error: any) {
      console.error('Error fetching data:', error);
      setMessage({ type: 'error', text: error.message || 'Không thể tải dữ liệu' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSettleEvent = async (eventId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn phân chia doanh thu cho sự kiện này?')) {
      return;
    }

    try {
      setSettlingEventId(eventId);
      await adminRevenueApi.settleEventRevenue(eventId);
      
      // ✅ FIXED: Xóa thông báo yêu cầu rút tiền tương ứng với eventId này
      try {
        const notifications = await getAllNotifications({ page: 1, limit: 100, status: 'active' });
        const withdrawalNotifs = notifications.data.filter((notif: Notification) => {
          if (!notif.title.includes('Yêu cầu rút tiền') && !notif.title.includes('withdrawal')) {
            return false;
          }
          const eventIdMatch = notif.content.match(/Mã: ([a-f0-9]{24})/i);
          return eventIdMatch && eventIdMatch[1] === eventId;
        });
        
        // Xóa tất cả thông báo liên quan đến event này
        await Promise.all(
          withdrawalNotifs.map((notif: Notification) => 
            deleteNotification(notif._id, false).catch(err => 
              console.warn('Failed to delete notification:', err)
            )
          )
        );
      } catch (notifError) {
        console.warn('Error deleting notifications:', notifError);
        // Không throw error để không làm gián đoạn quá trình settle
      }
      
      setMessage({ type: 'success', text: 'Phân chia doanh thu thành công!' });
      await fetchData();
    } catch (error: any) {
      console.error('Error settling event:', error);
      setMessage({ type: 'error', text: error.message || 'Không thể phân chia doanh thu' });
    } finally {
      setSettlingEventId(null);
    }
  };

  const handleAutoSettle = async () => {
    if (!window.confirm(`Bạn có chắc chắn muốn tự động phân chia doanh thu cho tất cả ${pendingSettlements.length} sự kiện đã kết thúc?`)) {
      return;
    }

    try {
      setAutoSettling(true);
      const result = await adminRevenueApi.autoSettleAll();
      
      // ✅ FIXED: Xóa tất cả thông báo yêu cầu rút tiền cho các event đã được settle
      try {
        const notifications = await getAllNotifications({ page: 1, limit: 100, status: 'active' });
        const withdrawalNotifs = notifications.data.filter((notif: Notification) => 
          notif.title.includes('Yêu cầu rút tiền') || notif.title.includes('withdrawal')
        );
        
        // Lấy danh sách eventId đã được settle (không còn trong pendingSettlements sau khi auto settle)
        // Vì đã auto settle tất cả, nên tất cả withdrawal requests đều nên được xóa
        await Promise.all(
          withdrawalNotifs.map((notif: Notification) => 
            deleteNotification(notif._id, false).catch(err => 
              console.warn('Failed to delete notification:', err)
            )
          )
        );
      } catch (notifError) {
        console.warn('Error deleting notifications:', notifError);
        // Không throw error để không làm gián đoạn quá trình auto settle
      }
      
      setMessage({ 
        type: 'success', 
        text: `Tự động phân chia hoàn tất! Thành công: ${result.success}, Thất bại: ${result.failed}` 
      });
      await fetchData();
    } catch (error: any) {
      console.error('Error auto settling:', error);
      setMessage({ type: 'error', text: error.message || 'Không thể tự động phân chia doanh thu' });
    } finally {
      setAutoSettling(false);
    }
  };

  if (loading) {
    return (
      <div className="revenue-management">
        <AdminPageHeader title="Quản lý Doanh thu" showBackButton={false} />
        <div className="loading-state">Đang tải dữ liệu...</div>
      </div>
    );
  }

  return (
    <div className="revenue-management">
      <AdminPageHeader 
        title="Quản lý Doanh thu" 
        showBackButton={false}
        rightContent={
          <button className="refresh-btn" onClick={fetchData} disabled={loading}>
            <RefreshCw size={18} />
            Làm mới
          </button>
        }
      />

      {message && (
        <div className={`message ${message.type}`}>
          {message.type === 'success' ? <CheckCircle size={20} /> : <XCircle size={20} />}
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)}>×</button>
        </div>
      )}

      <div className="revenue-content">
        {/* Wallet Info - Chỉ hiển thị các thông tin được yêu cầu */}
        {walletInfo && overview && (
          <div className="wallet-section">
            <h2 className="section-title">Ví Admin</h2>
            <div className="wallet-card">
              <div className="wallet-info">
                <div className="wallet-item">
                  <DollarSign size={24} className="wallet-icon" />
                  <div>
                    <div className="wallet-label">Số dư hiện tại</div>
                    <div className="wallet-value">{formatCurrency(walletInfo.balance)}</div>
                  </div>
                </div>
                <div className="wallet-item">
                  <TrendingUp size={24} className="wallet-icon" />
                  <div>
                    <div className="wallet-label">Tổng đã nạp</div>
                    <div className="wallet-value">{formatCurrency(walletInfo.totalDeposited)}</div>
                  </div>
                </div>
                <div className="wallet-item">
                  <TrendingUp size={24} className="wallet-icon" />
                  <div>
                    <div className="wallet-label">Tổng đã rút</div>
                    <div className="wallet-value">{formatCurrency(walletInfo.totalWithdrawn)}</div>
                  </div>
                </div>
                <div className="wallet-item">
                  <DollarSign size={24} className="wallet-icon" style={{ color: '#10b981' }} />
                  <div>
                    <div className="wallet-label">Phí nền tảng</div>
                    <div className="wallet-value">{formatCurrency(overview.total?.totalPlatformFee)}</div>
                  </div>
                </div>
                <div className="wallet-item">
                  <DollarSign size={24} className="wallet-icon" style={{ color: '#f59e0b' }} />
                  <div>
                    <div className="wallet-label">Phần tiền của Organizer</div>
                    <div className="wallet-value">{formatCurrency(overview.total?.totalOrganizerShare)}</div>
                  </div>
                </div>
                <div className="wallet-item">
                  <AlertCircle size={24} className="wallet-icon" style={{ color: '#ef4444' }} />
                  <div>
                    <div className="wallet-label">Chờ phân chia</div>
                    <div className="wallet-value">{formatCurrency(overview.pending?.pendingRevenue)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Withdrawal Requests from Organizers */}
        {withdrawalRequests.length > 0 && (
          <div className="withdrawal-requests-section">
            <div className="section-header">
              <h2 className="section-title">
                <Bell size={24} style={{ marginRight: '8px', color: '#f59e0b' }} />
                Yêu cầu rút tiền từ Organizer
                <span className="badge">{withdrawalRequests.length}</span>
              </h2>
            </div>
            <div className="withdrawal-requests-list">
              {withdrawalRequests.map((request) => {
                // Extract event ID from content
                const eventIdMatch = request.content.match(/Mã: ([a-f0-9]{24})/i);
                const amountMatch = request.content.match(/Số tiền yêu cầu: ([\d.,]+ ₫)/);
                const eventId = eventIdMatch ? eventIdMatch[1] : null;
                
                return (
                  <div key={request._id} className="withdrawal-request-card">
                    <div className="request-header">
                      <div className="request-title">{request.title}</div>
                      <div className="request-date">
                        {new Date(request.createdAt).toLocaleDateString('vi-VN', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                    <div className="request-content">{request.content}</div>
                    {eventId && (
                      <div className="request-actions">
                        <button
                          className="settle-btn"
                          onClick={() => handleSettleEvent(eventId)}
                          disabled={settlingEventId === eventId || autoSettling}
                        >
                          {settlingEventId === eventId ? 'Đang xử lý...' : 'Duyệt và phân chia'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pending Settlements */}
        <div className="settlements-section">
          <div className="section-header">
            <h2 className="section-title">Sự kiện chờ phân chia doanh thu</h2>
            {pendingSettlements.length > 0 && (
              <button 
                className="auto-settle-btn" 
                onClick={handleAutoSettle}
                disabled={autoSettling}
              >
                {autoSettling ? 'Đang xử lý...' : `Tự động phân chia tất cả (${pendingSettlements.length})`}
              </button>
            )}
          </div>

          {pendingSettlements.length === 0 ? (
            <div className="empty-state">
              <CheckCircle size={48} />
              <p>Không có sự kiện nào cần phân chia doanh thu</p>
            </div>
          ) : (
            <div className="settlements-table">
              <table>
                <thead>
                  <tr>
                    <th>Sự kiện</th>
                    <th>Organizer</th>
                    <th>Ngày kết thúc</th>
                    <th>Tổng doanh thu</th>
                    <th>Phí nền tảng (20%)</th>
                    <th>Phần Organizer (80%)</th>
                    <th>Vé đã bán</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingSettlements.map((settlement) => (
                    <tr key={settlement._id}>
                      <td>
                        <div className="event-info">
                          <div className="event-name">{settlement.eventId?.name || 'N/A'}</div>
                          <div className="event-id">ID: {settlement.eventId?._id}</div>
                        </div>
                      </td>
                      <td>
                        <div className="organizer-info">
                          <div className="organizer-name">{settlement.organizerId?.name || 'N/A'}</div>
                          <div className="organizer-email">{settlement.organizerId?.email || 'N/A'}</div>
                        </div>
                      </td>
                      <td>{formatDate(settlement.eventEndTime)}</td>
                      <td className="amount">{formatCurrency(settlement.totalRevenue)}</td>
                      <td className="amount fee">{formatCurrency(settlement.platformFee)}</td>
                      <td className="amount share">{formatCurrency(settlement.organizerShare)}</td>
                      <td className="tickets">{(settlement.totalTicketsSold || 0).toLocaleString('vi-VN')}</td>
                      <td>
                        <button
                          className="settle-btn"
                          onClick={() => handleSettleEvent(settlement.eventId._id)}
                          disabled={settlingEventId === settlement.eventId._id || autoSettling}
                        >
                          {settlingEventId === settlement.eventId._id ? 'Đang xử lý...' : 'Phân chia'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RevenueManagement;

