import React, { useEffect, useState, useRef } from 'react';
import AdminPageHeader from '../layout/admin/adminPageHeader/AdminPageHeader';
import sessionService from '../../services/sessionService';
import axiosClient from '../../api/axiosClient';
import apiConfig from '../../configs/api.config';
import './ActivityLogManager.scss';
import Toast from '../common/toast/Toast';

const POLL_INTERVAL_MS = 10000; // 10s

const ActivityLogManager: React.FC = () => {
    const [sessions, setSessions] = useState<any[]>([]);
    const [activeUserCount, setActiveUserCount] = useState<number>(0);
    const [newRegistrationsCount, setNewRegistrationsCount] = useState<number | null>(null);
    const [testedAPIs, setTestedAPIs] = useState<string[]>([]);

    const [page, setPage] = useState<number>(1);
    const pageRef = useRef<number>(page);
    const [limit, setLimit] = useState<number>(10);
    const [total, setTotal] = useState<number | null>(null);
    const [totalPages, setTotalPages] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [timeRange, setTimeRange] = useState<'all' | '1h' | '24h' | '7d'>('24h');
    const [sortOrder, setSortOrder] = useState<'lastActiveDesc' | 'lastActiveAsc' | 'createdDesc' | 'createdAsc'>('lastActiveDesc');
    const [detailSession, setDetailSession] = useState<any | null>(null);
    const intervalRef = useRef<number | null>(null);

    const fetchSessions = async (opts?: { page?: number; limit?: number }) => {
        try {
            const p = opts?.page ?? page;
            const l = opts?.limit ?? limit;
            const res = await sessionService.getAllSessions({ page: p, limit: l });
            const s = res.items || [];

            // pagination
            if (res.pagination) {
                const respPage = res.pagination.page ?? p;
                setTotal(res.pagination.total ?? null);
                setTotalPages(res.pagination.totalPages ?? null);
                setPage(respPage);
                pageRef.current = respPage;
                setLimit(res.pagination.limit ?? l);
            } else {
                setTotal(s.length);
                setTotalPages(1);
            }

            const sanitized = (s || []).map((item: any) => {
                // backend populates `userId` with { _id, name, email }
                const userObj = item.userId ?? item.user ?? null;
                let userDisplay = '-';
                let userId: string | null = null;
                if (!userObj) {
                    userDisplay = item.userId || item.user || '-';
                    userId = item.userId || null;
                } else if (typeof userObj === 'string') {
                    userDisplay = userObj;
                    userId = userObj;
                } else if (typeof userObj === 'object') {
                    userDisplay = userObj.name || userObj.email || userObj._id || userObj.id || JSON.stringify(userObj);
                    userId = userObj._id || userObj.id || null;
                }
                const ipVal = typeof item.ipAddress === 'string' ? item.ipAddress : (typeof item.ip === 'string' ? item.ip : (item.ipAddress ? String(item.ipAddress) : '-'));
                const uaVal = typeof item.userAgent === 'string' ? item.userAgent : (item.userAgent ? String(item.userAgent) : (item.ua ? String(item.ua) : '-'));
                // backend uses lastActive; fallback to createdAt
                const lastActiveVal = item.lastActive || item.createdAt || '';

                // simple suspicious UA detection
                const uaLower = String(uaVal || '').toLowerCase();
                const suspicious = /curl|postman|python-requests|libwww4756-perl|wget|bot|spider|scrapy|headless|phantom|nikto|sqlmap/.test(uaLower);

                return {
                    ...item,
                    _userDisplay: userDisplay,
                    _userId: userId,
                    _ip: ipVal,
                    _ua: uaVal,
                    _lastActive: lastActiveVal ? String(lastActiveVal) : '',
                    _suspiciousUA: suspicious,
                };
            });

            setSessions(sanitized || []);

            const unique = new Set((sanitized || []).map((x: any) => x._userId || x.userId || null).filter(Boolean));
            setActiveUserCount(unique.size || (s || []).length);

            setTestedAPIs(prev => {
                const next = [...prev];
                if (!next.includes('GET /api/sessions')) next.push('GET /api/sessions');
                return next;
            });
        } catch (err) {
            console.warn('ActivityLog: fetchSessions failed', err);
        }
    };

    const fetchUsersForRegistrations = async () => {
        try {
            const adminUsersUrl = apiConfig.ENDPOINTS.ADMIN.USERS;
            let res: any;
            try {
                res = await axiosClient.get(adminUsersUrl.replace(apiConfig.BASE_URL, ''));
                console.log('ActivityLog: used admin users endpoint', adminUsersUrl);
            } catch (adminErr: unknown) {
                console.warn('ActivityLog: admin users endpoint failed, trying /api/users', (adminErr as any)?.response?.status);
                res = await axiosClient.get('/api/users');
            }

            const users = res.data?.data || res.data || [];
            const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
            const newRegs = (users || []).filter((u: any) => {
                const t = u.createdAt ? new Date(u.createdAt).getTime() : 0;
                return t >= dayAgo;
            }).length;

            setNewRegistrationsCount(newRegs);
            setTestedAPIs(prev => {
                const next = [...prev];
                if (!next.includes('GET /api/users')) next.push('GET /api/users');
                return next;
            });
        } catch (err) {
            setNewRegistrationsCount(null);
            const e = err as any;
            console.warn('ActivityLog: fetchUsersForRegistrations failed (no users endpoint reachable)', e?.response?.status || e?.message || e);
        }
    };

    const refreshAll = async (opts?: { page?: number; limit?: number }) => {
        const p = opts?.page ?? pageRef.current ?? page;
        const l = opts?.limit ?? limit;
        await Promise.all([fetchSessions({ page: p, limit: l }), fetchUsersForRegistrations()]);
    };

    useEffect(() => {
        refreshAll();
        intervalRef.current = window.setInterval(() => {
            refreshAll();
        }, POLL_INTERVAL_MS) as unknown as number;

        return () => {
            if (intervalRef.current) window.clearInterval(intervalRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const [confirmState, setConfirmState] = useState<{ visible: boolean; title?: string; message?: string; action?: () => Promise<void> }>({ visible: false });
    const [deleteChoice, setDeleteChoice] = useState<{ visible: boolean; sessionId?: string | null; userId?: string | null; userDisplay?: string | null }>({ visible: false });
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info'; isVisible: boolean } | null>(null);

    const copyToClipboard = async (text: string, successMsg = 'Sao chép thành công', failMsg = 'Sao chép thất bại') => {
        try {
            if (!text) throw new Error('Empty');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(String(text));
            } else {
                const ta = document.createElement('textarea');
                ta.value = String(text);
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            setToast({ message: successMsg, type: 'success', isVisible: true });
        } catch (err) {
            console.warn('Copy failed', err);
            setToast({ message: failMsg, type: 'error', isVisible: true });
        }
    };
    const showConfirm = (message: string, action: () => Promise<void>, title?: string) => {
        setConfirmState({ visible: true, message, action, title });
    };

    const hideConfirm = () => setConfirmState({ visible: false });

    const onDeleteSession = (id: string, userId?: string | null, userDisplay?: string | null) => {
        // show choice modal: delete single session or delete all sessions by user
        setDeleteChoice({ visible: true, sessionId: id, userId: userId || null, userDisplay: userDisplay || null });
    };

    const hideDeleteChoice = () => setDeleteChoice({ visible: false });

    const chooseDeleteSingle = async () => {
        const id = deleteChoice.sessionId;
        hideDeleteChoice();
        if (!id) return;
        showConfirm('Bạn chắc chắn muốn xóa phiên này?', async () => {
            try {
                await sessionService.deleteSession(id);
                await fetchSessions({ page, limit });
                setToast({ message: 'Đã xóa phiên thành công', type: 'success', isVisible: true });
            } catch (e) {
                console.warn('Delete session failed', e);
                setToast({ message: 'Xóa phiên thất bại', type: 'error', isVisible: true });
            }
        });
    };

    const chooseDeleteByUser = async () => {
        const userId = deleteChoice.userId;
        hideDeleteChoice();
        if (!userId) return;
        showConfirm('Bạn chắc chắn muốn xóa tất cả phiên của user này?', async () => {
            try {
                await sessionService.deleteSessionsByUserId(userId);
                await fetchSessions({ page: 1, limit });
                setToast({ message: 'Đã xóa tất cả phiên của user', type: 'success', isVisible: true });
            } catch (e) {
                console.warn('Delete sessions by user failed', e);
                setToast({ message: 'Xóa phiên của user thất bại', type: 'error', isVisible: true });
            }
        });
    };

    const onDeleteAll = async () => {
        showConfirm('Xác nhận xóa tất cả phiên?', async () => {
            try {
                await sessionService.deleteAllSessions();
                await fetchSessions({ page: 1, limit });
                setToast({ message: 'Đã xóa tất cả phiên thành công', type: 'success', isVisible: true });
            } catch (e) {
                console.warn('Delete all sessions failed', e);
                setToast({ message: 'Xóa tất cả phiên thất bại', type: 'error', isVisible: true });
            }
        });
    };

    const exportCSV = () => {
        const rows = sessions.map((s: any) => ({
            id: s._id,
            user: s._userDisplay,
            ip: s._ip,
            userAgent: s._ua,
            lastActive: s._lastActive,
        }));
        const header = Object.keys(rows[0] || {}).join(',') + '\n';
        const csv = header + rows.map((r: any) => Object.values(r).map(v => `"${String(v || '')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sessions_${Date.now()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const exportJSON = () => {
        const rows = sessions.map((s: any) => ({ id: s._id, user: s._userDisplay, ip: s._ip, userAgent: s._ua, lastActive: s._lastActive }));
        const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sessions_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const filteredSessions = sessions.filter((s: any) => {
        // time range filter
        if (timeRange !== 'all') {
            const ms = Date.now();
            let cutoff = 0;
            if (timeRange === '1h') cutoff = ms - 60 * 60 * 1000;
            if (timeRange === '24h') cutoff = ms - 24 * 60 * 60 * 1000;
            if (timeRange === '7d') cutoff = ms - 7 * 24 * 60 * 60 * 1000;
            const t = s._lastActive ? new Date(s._lastActive).getTime() : (s.createdAt ? new Date(s.createdAt).getTime() : 0);
            if (t < cutoff) return false;
        }

        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            if (String(s._userDisplay || '').toLowerCase().includes(lower)) return true;
            if (String(s._ip || '').toLowerCase().includes(lower)) return true;
            if (String(s._ua || '').toLowerCase().includes(lower)) return true;
            return false;
        }
        return true;
    });

    // sort
    filteredSessions.sort((a: any, b: any) => {
        const aLast = a._lastActive ? new Date(a._lastActive).getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const bLast = b._lastActive ? new Date(b._lastActive).getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        if (sortOrder === 'lastActiveDesc') return bLast - aLast;
        if (sortOrder === 'lastActiveAsc') return aLast - bLast;
        if (sortOrder === 'createdDesc') return (b.createdAt ? new Date(b.createdAt).getTime() : 0) - (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        return (a.createdAt ? new Date(a.createdAt).getTime() : 0) - (b.createdAt ? new Date(b.createdAt).getTime() : 0);
    });

    const onPrevPage = () => {
        if (page > 1) {
            fetchSessions({ page: page - 1, limit });
        }
    };

    const onNextPage = () => {
        if (totalPages && page < totalPages) {
            fetchSessions({ page: page + 1, limit });
        }
    };

    const openDetail = (s: any) => setDetailSession(s);
    const closeDetail = () => setDetailSession(null);

    return (
        <div className="activity-log-manager">
            <AdminPageHeader 
                title="Quản lý hoạt động ghi Log"
                showBackButton={false}
            />
            <div className="activity-header">

                <div className="header-right">
                    <input
                        className="search-input"
                        placeholder="Tìm user / IP / UserAgent"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <select aria-label="Lọc thời gian" title="Lọc thời gian" className="search-input select-compact" value={timeRange} onChange={(e) => setTimeRange(e.target.value as any)}>
                        <option value="1h">1 giờ</option>
                        <option value="24h">24 giờ</option>
                        <option value="7d">7 ngày</option>
                        <option value="all">Tất cả</option>
                    </select>
                    <select aria-label="Sắp xếp" title="Sắp xếp" className="search-input select-compact" value={sortOrder} onChange={(e) => setSortOrder(e.target.value as any)}>
                        <option value="lastActiveDesc">Mới nhất</option>
                        <option value="lastActiveAsc">Cũ nhất</option>
                        <option value="createdDesc">Tạo mới nhất</option>
                        <option value="createdAsc">Tạo cũ nhất</option>
                    </select>
                    <div className="controls">
                        <button className="btn" onClick={exportCSV}>Xuất CSV</button>
                        <button className="btn" onClick={exportJSON}>Xuất JSON</button>
                        <button className="btn btn-primary" onClick={() => refreshAll()}>Làm mới</button>
                        <button className="btn btn-danger" onClick={onDeleteAll}>Xóa tất cả</button>
                        {/* <button className="btn action-btn" onClick={() => alert('Chức năng thêm chưa triển khai')}>+ Thêm người dùng</button> */}
                    </div>
                </div>
            </div>

            <div className="activity-cards">
                <div className="activity-card">
                    <div className="muted">Người hoạt động (từ sessions)</div>
                    <h3>{activeUserCount}</h3>
                    <div className="muted">Số phiên: {sessions.length}</div>
                </div>

                <div className="activity-card">
                    <div className="muted">Đăng ký mới (24h)</div>
                    <h3>{newRegistrationsCount === null ? 'Không có endpoint /api/users' : newRegistrationsCount}</h3>
                </div>

                <div className="activity-card">
                    <div className="muted">API đã gọi</div>
                    <h3>{testedAPIs.length}</h3>
                    <div className="muted">{testedAPIs.join(', ')}</div>
                </div>
            </div>

            <div className="activity-list">
                <h3>Phiên gần đây</h3>
                {sessions.length === 0 ? (
                    <div className="muted">Không có phiên — hoặc endpoint trả về rỗng</div>
                ) : (
                    <>
                        <table>
                            <thead>
                                <tr>
                                    <th>Thời gian</th>
                                    <th>User</th>
                                    <th>IP</th>
                                    <th>UserAgent</th>
                                    <th>Hành động</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSessions.map((s: any, idx: number) => {
                                    const rowKey = s._id || s._userId || s._lastActive || idx;

                                    return (
                                        <tr key={rowKey} className={s._suspiciousUA ? "row-suspicious" : ""}>
                                            
                                            <td>{s._lastActive ? new Date(s._lastActive).toLocaleString() : '-'}</td>
                                            <td>{s._userDisplay || '-'}</td>
                                            <td>{s._ip || '-'}</td>
                                            <td className="ua-cell" title={s._ua || '-'} data-full={s._ua || '-'} aria-label={s._ua || '-'}>
                                                {s._ua || '-'}
                                                {s._suspiciousUA && (<div className="ua-badge-wrap"><span className="badge-suspicious">NGHI NGỜ</span></div>)}
                                            </td>
                                            <td>
                                                <div className="row-actions">
                                                    <button
                                                        className="btn btn-secondary"
                                                        onClick={() => openDetail(s)}
                                                        aria-label="Xem chi tiết"
                                                        title="Xem"
                                                    >
                                                        <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            width="20"
                                                            height="20"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            className="lucide lucide-eye"
                                                            style={{ marginRight: "6px" }}
                                                        >
                                                            <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                                                            <circle cx="12" cy="12" r="3" />
                                                        </svg>

                                                    </button>


                                                    <button
                                                        className="btn btn-danger"
                                                        onClick={() => onDeleteSession(s._id, s._userId, s._userDisplay)}
                                                        aria-label="Xóa phiên"
                                                    >
                                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                                            <polyline points="3 6 5 6 21 6" />
                                                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                                            <path d="M10 11v6" />
                                                            <path d="M14 11v6" />
                                                            <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
                                                        </svg>
                                                    </button>

                                                    {s._ip && (
                                                        <a className="btn small-btn" target="_blank" rel="noreferrer" href={`https://ipinfo.io/${s._ip}`}>Tra cứu IP</a>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                        {/* Client-side "load more" removed — pagination handled by server */}

                        {/* pagination controls */}
                        <div className="pagination">
                            <div className="muted">Tổng: {total ?? filteredSessions.length} — Trang {page}{totalPages ? ` / ${totalPages}` : ''}</div>
                            <div className="pagination-actions">
                                <button className="btn" onClick={onPrevPage} disabled={page <= 1}>Trước</button>
                                <button className="btn" onClick={onNextPage} disabled={totalPages ? page >= totalPages : true}>Tiếp</button>
                            </div>
                        </div>
                    </>
                )}
            </div>
            {/* detail modal */}
            {/* Confirm modal component */}
            {confirmState.visible && (
                <div className="modal-overlay" onClick={hideConfirm}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{confirmState.title || 'Xác nhận'}</h3>
                            <button className="close" onClick={hideConfirm}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="confirm-message">{confirmState.message || ''}</div>
                        </div>
                        <div className="confirm-actions">
                            <button className="btn btn-secondary" onClick={hideConfirm}>Hủy</button>
                            <button className="btn btn-primary" onClick={async () => {
                                hideConfirm();
                                try {
                                    if (confirmState.action) await confirmState.action();
                                } catch (err) {
                                    console.warn('Confirm action failed', err);
                                }
                            }}>Xác nhận</button>
                        </div>
                    </div>
                </div>
            )}

            {deleteChoice.visible && (
                <div className="modal-overlay" onClick={hideDeleteChoice}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Xóa phiên</h3>
                            <button className="close" onClick={hideDeleteChoice}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="confirm-message">Bạn muốn xóa phiên này hay xóa tất cả phiên của user <strong>{deleteChoice.userDisplay || '-'}</strong>?</div>
                            <div className="confirm-spacer" />
                            <div className="confirm-actions">
                                <button className="btn btn-secondary" onClick={hideDeleteChoice}>Hủy</button>
                                <button className="btn btn-primary" onClick={() => { chooseDeleteSingle(); }}>Xóa phiên</button>
                                {deleteChoice.userId && <button className="btn btn-danger" onClick={() => { chooseDeleteByUser(); }}>Xóa tất cả của user</button>}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {detailSession && (
                <div className="modal-overlay" onClick={closeDetail}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Chi tiết phiên</h3>
                            <button className="close" onClick={closeDetail}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="detail-grid">
                                <div className="row">
                                    <div className="label">Session ID</div>
                                    <div className="value">
                                        <span className="value-text">{detailSession._id || '-'}</span>
                                        <button title="Sao chép Session ID" className="copy-btn" onClick={() => copyToClipboard(detailSession._id, 'Sao chép Session ID thành công', 'Sao chép Session ID thất bại')} aria-label="Sao chép Session ID">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                                <path d="M16 4h-3a1 1 0 00-2 0H8a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2z" />
                                                <rect x="9" y="2" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" fill="none" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="label">User</div>
                                    <div className="value">
                                        <span className="value-text">{(detailSession.userId && (detailSession.userId.name || detailSession.userId.email)) ? `${detailSession.userId.name || ''}${detailSession.userId.email ? ' (' + detailSession.userId.email + ')' : ''}` : (detailSession._userDisplay || '-')}</span>
                                        <button title="Sao chép User" className="copy-btn" onClick={() => copyToClipboard((detailSession.userId && (detailSession.userId.name || detailSession.userId.email)) ? `${detailSession.userId.name || ''}${detailSession.userId.email ? ' (' + detailSession.userId.email + ')' : ''}` : (detailSession._userDisplay || '-'), 'Sao chép User thành công', 'Sao chép User thất bại')} aria-label="Sao chép User">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                                <path d="M16 4h-3a1 1 0 00-2 0H8a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2z" />
                                                <rect x="9" y="2" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" fill="none" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="label">IP Address</div>
                                    <div className="value">
                                        <span className="value-text">{detailSession.ipAddress || detailSession._ip || '-'}</span>
                                        <button title="Sao chép IP" className="copy-btn" onClick={() => copyToClipboard(detailSession.ipAddress || detailSession._ip || '-', 'Sao chép IP thành công', 'Sao chép IP thất bại')} aria-label="Sao chép IP">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                                <path d="M16 4h-3a1 1 0 00-2 0H8a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2z" />
                                                <rect x="9" y="2" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" fill="none" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="label">User Agent</div>
                                    <div className="value ua-cell">
                                        <span className="value-text">{detailSession.userAgent || detailSession._ua || '-'}</span>
                                        <button title="Sao chép User Agent" className="copy-btn" onClick={() => copyToClipboard(detailSession.userAgent || detailSession._ua || '-', 'Sao chép User Agent thành công', 'Sao chép User Agent thất bại')} aria-label="Sao chép User Agent">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                                <path d="M16 4h-3a1 1 0 00-2 0H8a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2z" />
                                                <rect x="9" y="2" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" fill="none" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="label">Last Active</div>
                                    <div className="value">
                                        <span className="value-text">{detailSession.lastActive ? new Date(detailSession.lastActive).toLocaleString() : (detailSession._lastActive ? new Date(detailSession._lastActive).toLocaleString() : '-')}</span>
                                        <button title="Sao chép Last Active" className="copy-btn" onClick={() => copyToClipboard(detailSession.lastActive ? new Date(detailSession.lastActive).toLocaleString() : (detailSession._lastActive ? new Date(detailSession._lastActive).toLocaleString() : '-'), 'Sao chép Last Active thành công', 'Sao chép Last Active thất bại')} aria-label="Sao chép Last Active">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                                <path d="M16 4h-3a1 1 0 00-2 0H8a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2z" />
                                                <rect x="9" y="2" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" fill="none" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="label">Expires At</div>
                                    <div className="value">
                                        <span className="value-text">{detailSession.expiresAt ? new Date(detailSession.expiresAt).toLocaleString() : '-'}</span>
                                        <button title="Sao chép Expires At" className="copy-btn" onClick={() => copyToClipboard(detailSession.expiresAt ? new Date(detailSession.expiresAt).toLocaleString() : '-', 'Sao chép Expires At thành công', 'Sao chép Expires At thất bại')} aria-label="Sao chép Expires At">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                                <path d="M16 4h-3a1 1 0 00-2 0H8a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2z" />
                                                <rect x="9" y="2" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" fill="none" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                <div className="row">
                                    <div className="label">Created At</div>
                                    <div className="value">
                                        <span className="value-text">{detailSession.createdAt ? new Date(detailSession.createdAt).toLocaleString() : '-'}</span>
                                        <button title="Sao chép Created At" className="copy-btn" onClick={() => copyToClipboard(detailSession.createdAt ? new Date(detailSession.createdAt).toLocaleString() : '-', 'Sao chép Created At thành công', 'Sao chép Created At thất bại')} aria-label="Sao chép Created At">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                                                <path d="M16 4h-3a1 1 0 00-2 0H8a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2z" />
                                                <rect x="9" y="2" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" fill="none" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>

                                <div className="actions">
                                    <button className="btn" onClick={async () => {
                                        const text = JSON.stringify(detailSession, null, 2);
                                        try {
                                            if (navigator.clipboard && navigator.clipboard.writeText) {
                                                await navigator.clipboard.writeText(text);
                                            } else {
                                                const ta = document.createElement('textarea');
                                                ta.value = text;
                                                document.body.appendChild(ta);
                                                ta.select();
                                                document.execCommand('copy');
                                                document.body.removeChild(ta);
                                            }
                                            setToast({ message: 'Sao chép JSON thành công', type: 'success', isVisible: true });
                                        } catch (err) {
                                            console.warn('Copy JSON failed', err);
                                            setToast({ message: 'Sao chép JSON thất bại', type: 'error', isVisible: true });
                                        }
                                    }}>Sao chép JSON</button>
                                    <button className="btn btn-primary" onClick={closeDetail}>Đóng</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* Toast notifications */}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    isVisible={toast.isVisible}
                    onClose={() => setToast(null)}
                />
            )}
        </div>
    );
};

export default ActivityLogManager;
