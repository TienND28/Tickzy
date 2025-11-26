import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import venueService, { Venue, CreateVenueData, UpdateVenueData } from '../../../services/venueService';
import locationService, { Province, District, Ward } from '../../../services/locationService';
import './VenueManagement.scss';

const PAGE_SIZE = 10;

const VenueManagement: React.FC = () => {
  const { t } = useTranslation();
  
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'deleted' | 'all'>('all');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');
  const [selectedVenues, setSelectedVenues] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationInfo, setPaginationInfo] = useState({
    total: 0,
    totalPages: 1,
  });

  const [form, setForm] = useState({
    name: '',
    province: '',
    district: '',
    ward: '',
    street: '',
    mapUrl: '',
    coordinates: {
      lat: '',
      lng: ''
    }
  });

  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const hasDarkClass = document.documentElement.classList.contains('dark-theme');
      setIsDarkMode(theme === 'dark' || hasDarkClass);
    };
    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { 
      attributes: true, 
      attributeFilter: ['data-theme', 'class'] 
    });
    return () => observer.disconnect();
  }, []);

  // Load provinces
  useEffect(() => {
    const loadProvinces = async () => {
      try {
        const data = await locationService.getAllProvincesAdmin('all');
        setProvinces(data);
      } catch (error) {
        console.error('Error loading provinces:', error);
      }
    };
    loadProvinces();
  }, []);

  // Load districts when province changes
  useEffect(() => {
    const loadDistricts = async () => {
      if (form.province) {
        try {
          console.log('Loading districts for province:', form.province);
          const data = await locationService.getDistrictsByProvince(form.province);
          console.log('Districts loaded:', data);
          setDistricts(data);
          // Reset district and ward when province changes
          setForm(prev => ({ ...prev, district: '', ward: '' }));
          setWards([]);
        } catch (error) {
          console.error('Error loading districts:', error);
          console.error('Error details:', (error as any).response?.data || (error as any).message);
        }
      } else {
        setDistricts([]);
      }
    };
    loadDistricts();
  }, [form.province]);

  // Load wards when district changes
  useEffect(() => {
    const loadWards = async () => {
      if (form.district) {
        try {
          const data = await locationService.getWardsByDistrict(form.district);
          setWards(data);
          // Reset ward when district changes
          setForm(prev => ({ ...prev, ward: '' }));
        } catch (error) {
          console.error('Error loading wards:', error);
        }
      } else {
        setWards([]);
      }
    };
    loadWards();
  }, [form.district]);

  // Load venues
  useEffect(() => {
    const loadVenues = async () => {
      try {
        setLoading(true);
        const result = await venueService.getAllVenuesAdmin({
          status: statusFilter,
          page: currentPage,
          limit: PAGE_SIZE,
          sortField: 'name',
          sortOrder: 'asc',
          province: provinceFilter || undefined,
          district: districtFilter || undefined,
          ward: wardFilter || undefined,
        });
        
        setVenues(result.data);
        setPaginationInfo(result.pagination);
      } catch (error: any) {
        console.error('Error loading venues:', error);
        alert(error.message || 'Không thể tải danh sách địa điểm');
      } finally {
        setLoading(false);
      }
    };
    
    loadVenues();
  }, [currentPage, statusFilter, provinceFilter, districtFilter, wardFilter]);

  const filteredVenues = venues.filter(venue => {
    const matchesSearch = venue.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         venue.street.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const handleSelectVenue = (venueId: string) => {
    setSelectedVenues(prev => 
      prev.includes(venueId) 
        ? prev.filter(id => id !== venueId)
        : [...prev, venueId]
    );
  };

  const openCreate = () => {
    setEditingVenue(null);
    setForm({
      name: '',
      province: '',
      district: '',
      ward: '',
      street: '',
      mapUrl: '',
      coordinates: { lat: '', lng: '' }
    });
    setShowAddModal(true);
  };

  const saveVenue = async () => {
    try {
      setSaving(true);
      
      if (!form.name || !form.province || !form.district || !form.ward || !form.street) {
        alert('Vui lòng điền đầy đủ thông tin bắt buộc');
        setSaving(false);
        return;
      }

      const venueData: CreateVenueData | UpdateVenueData = {
        name: form.name.trim(),
        province: form.province,
        district: form.district,
        ward: form.ward,
        street: form.street.trim(),
        mapUrl: form.mapUrl.trim() || undefined,
        coordinates: (form.coordinates.lat && form.coordinates.lng) ? {
          lat: parseFloat(form.coordinates.lat),
          lng: parseFloat(form.coordinates.lng)
        } : undefined
      };

      if (editingVenue) {
        await venueService.updateVenue(editingVenue._id || editingVenue.id || '', venueData);
        alert('Cập nhật địa điểm thành công!');
      } else {
        await venueService.createVenue(venueData as CreateVenueData);
        alert('Tạo địa điểm thành công!');
      }

      // Reload venues
      const result = await venueService.getAllVenuesAdmin({
        status: statusFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setVenues(result.data);
      setPaginationInfo(result.pagination);
      
      setShowAddModal(false);
    } catch (error: any) {
      console.error('Error saving venue:', error);
      alert(error.message || 'Không thể lưu địa điểm');
    } finally {
      setSaving(false);
    }
  };

  const openDetail = (venue: Venue) => {
    setSelectedVenue(venue);
    setShowDetailModal(true);
  };

  const openEditVenue = (venue: Venue) => {
    setEditingVenue(venue);
    
    const provinceId = typeof venue.province === 'string' ? venue.province : venue.province._id;
    const districtId = typeof venue.district === 'string' ? venue.district : venue.district._id;
    const wardId = typeof venue.ward === 'string' ? venue.ward : venue.ward._id;
    
    setForm({
      name: venue.name,
      province: provinceId,
      district: districtId,
      ward: wardId,
      street: venue.street,
      mapUrl: venue.mapUrl || '',
      coordinates: {
        lat: venue.coordinates?.lat?.toString() || '',
        lng: venue.coordinates?.lng?.toString() || ''
      }
    });
    setShowAddModal(true);
  };

  const deleteVenue = async (id: string, force: boolean = false) => {
    if (!window.confirm(force ? 'Bạn có chắc muốn xóa vĩnh viễn địa điểm này?' : 'Bạn có chắc muốn xóa địa điểm này?')) {
      return;
    }

    try {
      await venueService.deleteVenue(id, force);
      alert('Xóa địa điểm thành công!');
      
      // Reload venues
      const result = await venueService.getAllVenuesAdmin({
        status: statusFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setVenues(result.data);
      setPaginationInfo(result.pagination);
    } catch (error: any) {
      console.error('Error deleting venue:', error);
      alert(error.message || 'Không thể xóa địa điểm');
    }
  };

  const restoreVenue = async (id: string) => {
    if (!window.confirm('Bạn có chắc muốn khôi phục địa điểm này?')) {
      return;
    }

    try {
      await venueService.restoreVenue(id);
      alert('Khôi phục địa điểm thành công!');
      
      // Reload venues
      const result = await venueService.getAllVenuesAdmin({
        status: statusFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setVenues(result.data);
      setPaginationInfo(result.pagination);
    } catch (error: any) {
      console.error('Error restoring venue:', error);
      alert(error.message || 'Không thể khôi phục địa điểm');
    }
  };

  const deleteSelected = async () => {
    if (!window.confirm(`Bạn có chắc muốn xóa ${selectedVenues.length} địa điểm đã chọn?`)) {
      return;
    }

    try {
      await Promise.all(selectedVenues.map(id => venueService.deleteVenue(id)));
      setSelectedVenues([]);
      alert(`Đã xóa ${selectedVenues.length} địa điểm thành công!`);
      
      // Reload venues
      const result = await venueService.getAllVenuesAdmin({
        status: statusFilter,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setVenues(result.data);
      setPaginationInfo(result.pagination);
    } catch (error: any) {
      console.error('Error deleting selected venues:', error);
      alert('Không thể xóa một số địa điểm. Vui lòng thử lại.');
    }
  };

  const getVenueAddress = (venue: Venue): string => {
    const provinceName = typeof venue.province === 'object' ? venue.province.name : '';
    const districtName = typeof venue.district === 'object' ? venue.district.name : '';
    const wardName = typeof venue.ward === 'object' ? venue.ward.name : '';
    return [venue.street, wardName, districtName, provinceName].filter(Boolean).join(', ');
  };

  const pageStart = paginationInfo.total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const pageEnd = Math.min(paginationInfo.total, currentPage * PAGE_SIZE);
  const totalPages = Math.max(1, paginationInfo.totalPages || 1);

  return (
    <div className={`venue-management ${isDarkMode ? 'dark-theme' : ''}`}>
      <AdminPageHeader 
        title="Quản lý Địa điểm"
        showBackButton={false}
        rightContent={
          <button className="btn btn-primary" onClick={openCreate}>
            <span className="btn-icon">➕</span>
            <span>Tạo địa điểm mới</span>
          </button>
        }
      />

      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Tìm kiếm địa điểm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-icon">🔍</span>
        </div>
        
        <div className="filter-group">
          <select 
            value={statusFilter} 
            onChange={(e) => {
              setStatusFilter(e.target.value as 'active' | 'deleted' | 'all');
              setCurrentPage(1);
            }}
            className="filter-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="deleted">Đã xóa</option>
          </select>
          
          <select 
            value={provinceFilter} 
            onChange={(e) => {
              setProvinceFilter(e.target.value);
              setDistrictFilter('');
              setWardFilter('');
              setCurrentPage(1);
            }}
            className="filter-select"
          >
            <option value="">Tất cả tỉnh/thành</option>
            {provinces.map(province => (
              <option key={province._id} value={province._id}>
                {province.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedVenues.length > 0 && (
        <div className="actions-bar">
          <div className="selection-info">
            Đã chọn {selectedVenues.length} địa điểm
          </div>
          <div className="bulk-actions">
            <button 
              className="btn btn-danger"
              onClick={deleteSelected}
            >
              <span className="btn-icon">🗑️</span>
              <span>Xóa đã chọn</span>
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="loading-state">
          <div className="loading-spinner">⏳</div>
          <p>Đang tải...</p>
        </div>
      ) : (
        <div className="venues-table">
          <table>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    checked={selectedVenues.length === filteredVenues.length && filteredVenues.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedVenues(filteredVenues.map(v => v._id || v.id || ''));
                      } else {
                        setSelectedVenues([]);
                      }
                    }}
                  />
                </th>
                <th>Tên địa điểm</th>
                <th>Địa chỉ</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredVenues.length > 0 ? (
                filteredVenues.map(venue => (
                  <tr key={venue._id || venue.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedVenues.includes(venue._id || venue.id || '')}
                        onChange={() => handleSelectVenue(venue._id || venue.id || '')}
                      />
                    </td>
                    <td>{venue.name}</td>
                    <td>{getVenueAddress(venue)}</td>
                    <td>
                      <span className={`status-badge ${venue.deleted ? 'deleted' : 'active'}`}>
                        {venue.deleted ? 'Đã xóa' : 'Đang hoạt động'}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="btn btn-sm btn-primary"
                          onClick={() => openDetail(venue)}
                          title="Xem chi tiết"
                        >
                          👁️
                        </button>
                        <button 
                          className="btn btn-sm btn-secondary"
                          onClick={() => openEditVenue(venue)}
                          title="Sửa"
                        >
                          ✏️
                        </button>
                        {venue.deleted ? (
                          <button 
                            className="btn btn-sm btn-success"
                            onClick={() => restoreVenue(venue._id || venue.id || '')}
                            title="Khôi phục"
                          >
                            ♻️
                          </button>
                        ) : (
                          <button 
                            className="btn btn-sm btn-danger"
                            onClick={() => deleteVenue(venue._id || venue.id || '')}
                            title="Xóa"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="empty-state">
                    <div className="empty-icon">📍</div>
                    <h3>Không tìm thấy địa điểm nào</h3>
                    <p>Thử thay đổi bộ lọc hoặc tạo địa điểm mới</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && paginationInfo.totalPages > 1 && (
        <div className="pagination">
          <button 
            className="btn btn-secondary"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            ‹ Trước
          </button>
          <span className="page-info">
            Trang {currentPage} / {totalPages} ({paginationInfo.total} địa điểm)
          </span>
          <button 
            className="btn btn-secondary"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            Sau ›
          </button>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{editingVenue ? 'Sửa địa điểm' : 'Tạo địa điểm mới'}</h3>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>✖</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Tên địa điểm <span style={{color: 'red'}}>*</span></label>
                <input 
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Nhập tên địa điểm"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Tỉnh/Thành phố <span style={{color: 'red'}}>*</span></label>
                  <select
                    value={form.province}
                    onChange={e => setForm({ ...form, province: e.target.value, district: '', ward: '' })}
                  >
                    <option value="">Chọn tỉnh/thành phố</option>
                    {provinces.map(province => (
                      <option key={province._id} value={province._id}>
                        {province.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Quận/Huyện <span style={{color: 'red'}}>*</span></label>
                  <select
                    value={form.district}
                    onChange={e => setForm({ ...form, district: e.target.value, ward: '' })}
                    disabled={!form.province}
                  >
                    <option value="">Chọn quận/huyện</option>
                    {districts.map(district => (
                      <option key={district._id} value={district._id}>
                        {district.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Phường/Xã <span style={{color: 'red'}}>*</span></label>
                  <select
                    value={form.ward}
                    onChange={e => setForm({ ...form, ward: e.target.value })}
                    disabled={!form.district}
                  >
                    <option value="">Chọn phường/xã</option>
                    {wards.map(ward => (
                      <option key={ward._id} value={ward._id}>
                        {ward.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Đường/Số nhà <span style={{color: 'red'}}>*</span></label>
                <input 
                  type="text"
                  value={form.street}
                  onChange={e => setForm({ ...form, street: e.target.value })}
                  placeholder="Nhập đường/số nhà"
                />
              </div>

              <div className="form-group">
                <label>Link bản đồ (tùy chọn)</label>
                <input 
                  type="url"
                  value={form.mapUrl}
                  onChange={e => setForm({ ...form, mapUrl: e.target.value })}
                  placeholder="https://maps.google.com/..."
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Vĩ độ (tùy chọn)</label>
                  <input 
                    type="number"
                    step="any"
                    value={form.coordinates.lat}
                    onChange={e => setForm({ 
                      ...form, 
                      coordinates: { ...form.coordinates, lat: e.target.value }
                    })}
                    placeholder="10.762622"
                  />
                </div>
                <div className="form-group">
                  <label>Kinh độ (tùy chọn)</label>
                  <input 
                    type="number"
                    step="any"
                    value={form.coordinates.lng}
                    onChange={e => setForm({ 
                      ...form, 
                      coordinates: { ...form.coordinates, lng: e.target.value }
                    })}
                    placeholder="106.660172"
                  />
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="btn btn-cancel" onClick={() => setShowAddModal(false)}>
                Hủy
              </button>
              <button 
                className="btn btn-save" 
                onClick={saveVenue}
                disabled={saving}
              >
                {saving ? 'Đang lưu...' : (editingVenue ? 'Cập nhật' : 'Tạo')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedVenue && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Chi tiết địa điểm</h3>
              <button className="close-btn" onClick={() => setShowDetailModal(false)}>✖</button>
            </div>
            
            <div className="modal-body">
              <div className="detail-section">
                <div className="detail-item">
                  <label>Tên địa điểm:</label>
                  <span>{selectedVenue.name}</span>
                </div>
                <div className="detail-item">
                  <label>Địa chỉ đầy đủ:</label>
                  <span>{getVenueAddress(selectedVenue)}</span>
                </div>
                {selectedVenue.mapUrl && (
                  <div className="detail-item">
                    <label>Link bản đồ:</label>
                    <a href={selectedVenue.mapUrl} target="_blank" rel="noopener noreferrer">
                      {selectedVenue.mapUrl}
                    </a>
                  </div>
                )}
                {selectedVenue.coordinates && (
                  <div className="detail-item">
                    <label>Tọa độ:</label>
                    <span>{selectedVenue.coordinates.lat}, {selectedVenue.coordinates.lng}</span>
                  </div>
                )}
                <div className="detail-item">
                  <label>Trạng thái:</label>
                  <span className={`status-badge ${selectedVenue.deleted ? 'deleted' : 'active'}`}>
                    {selectedVenue.deleted ? 'Đã xóa' : 'Đang hoạt động'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>
                Đóng
              </button>
              <button className="btn btn-primary" onClick={() => {
                setShowDetailModal(false);
                openEditVenue(selectedVenue);
              }}>
                Sửa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VenueManagement;

