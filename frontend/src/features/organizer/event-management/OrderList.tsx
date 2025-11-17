import React, { useState } from 'react';
import { Star, RefreshCw, Search, Download, Mail, MoreVertical, FolderOpen } from 'lucide-react';
import './OrderList.scss';

interface Order {
  id: string;
  orderDate: string;
  buyer: string;
  orderValue: number;
  paymentMethod: string;
}

const OrderList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [orders] = useState<Order[]>([]); // Empty for now, will be populated from API

  // Get current date and time
  const getCurrentDateTime = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
    const timeStr = now.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });
    return `${dateStr} - ${timeStr}`;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
  };

  const totalOrders = orders.length;
  const giftOrders = 0; // Placeholder

  return (
    <div className="order-list-page">
      {/* Top Bar */}
      <div className="order-list-top-bar">
        <div className="top-bar-left">
          <Star size={18} />
          <span className="date-time">{getCurrentDateTime()}</span>
        </div>
        <button className="change-showtime-btn">
          <RefreshCw size={18} />
          <span>Đổi suất diễn</span>
        </button>
      </div>

      {/* Title */}
      <h1 className="order-list-title">Danh sách đơn hàng</h1>

      {/* Navigation/Filter */}
      <div className="order-list-nav">
        <button className="nav-filter-btn active">Đơn hàng</button>
      </div>

      {/* Search Bar */}
      <div className="order-list-search">
        <Search size={20} className="search-icon" />
        <input
          type="text"
          placeholder="Tìm đơn hàng"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>

      {/* Action Buttons */}
      <div className="order-list-actions">
        <button className="action-btn export-btn">
          <Download size={18} />
          <span>Xuất báo cáo</span>
        </button>
        <button className="action-btn email-btn">
          <Mail size={18} />
          <span>Gửi email</span>
        </button>
      </div>

      {/* Order Summary */}
      <div className="order-summary">
        Có {totalOrders} đơn hàng (và {giftOrders} đơn tặng)
      </div>

      {/* Order Table */}
      <div className="order-table-container">
        <table className="order-table">
          <thead>
            <tr>
              <th>
                <input type="checkbox" />
              </th>
              <th>Mã đơn hàng</th>
              <th>Ngày tạo đơn</th>
              <th>Người mua</th>
              <th>Giá trị đơn</th>
              <th>Phương thức thanh toán</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr className="empty-row">
                  <td colSpan={7}>
                  <div className="empty-state">
                    <FolderOpen size={48} className="empty-icon" />
                    <div className="empty-text">No data</div>
                  </div>
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <input type="checkbox" />
                  </td>
                  <td>{order.id}</td>
                  <td>{order.orderDate}</td>
                  <td>{order.buyer}</td>
                  <td>{formatCurrency(order.orderValue)}</td>
                  <td>{order.paymentMethod}</td>
                  <td>
                    <button className="action-menu-btn">
                      <MoreVertical size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default OrderList;

