import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Ban, Check } from 'lucide-react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import venueService, { Venue, CreateVenueData, UpdateVenueData } from '../../../services/venueService';
import locationService, { Province, District, Ward } from '../../../services/locationService';
import './VenueManagement.scss';

const PAGE_SIZE = 8;
type FormErrors = Partial<Record<
  'name' | 'province' | 'district' | 'ward' | 'street' | 'mapUrl' | 'lat' | 'lng',
  string
>>;

const VenueManagement: React.FC = () => {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [filterDistricts, setFilterDistricts] = useState<District[]>([]);
  const [filterWards, setFilterWards] = useState<Ward[]>([]);
  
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
  
  // Confirmation Modal State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({
    message: '',
    onConfirm: () => {},
    onCancel: () => {}
  });
  
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationInfo, setPaginationInfo] = useState({
    total: 0,
    totalPages: 1,
  });

  useEffect(() => {
    setSelectedVenues([]);
  }, [statusFilter, provinceFilter, districtFilter, wardFilter, currentPage]);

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
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [prefillLocation, setPrefillLocation] = useState<{ district?: string; ward?: string } | null>(null);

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

  // Cleanup: unlock body scroll when component unmounts
  useEffect(() => {
    return () => {
      document.body.classList.remove('modal-open');
    };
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

  // Load filter districts/wards based on filters
  useEffect(() => {
    const loadFilterDistricts = async () => {
      if (!provinceFilter) {
        setFilterDistricts([]);
        setFilterWards([]);
        return;
      }
      try {
        const data = await locationService.getDistrictsByProvince(provinceFilter);
        setFilterDistricts(data);
      } catch (error) {
        console.error('Error loading filter districts:', error);
      }
    };
    loadFilterDistricts();
  }, [provinceFilter]);

  useEffect(() => {
    const loadFilterWards = async () => {
      if (!districtFilter) {
        setFilterWards([]);
        return;
      }
      try {
        const data = await locationService.getWardsByDistrict(districtFilter);
        setFilterWards(data);
      } catch (error) {
        console.error('Error loading filter wards:', error);
      }
    };
    loadFilterWards();
  }, [districtFilter]);

  // Load districts when province changes
  useEffect(() => {
    const loadDistricts = async () => {
      if (!form.province) {
        setDistricts([]);
        setForm(prev => ({ ...prev, district: '', ward: '' }));
        setWards([]);
        setPrefillLocation(null);
        return;
      }
      try {
        const data = await locationService.getDistrictsByProvince(form.province);
        setDistricts(data);
        if (prefillLocation?.district) {
          const nextDistrict = prefillLocation.district;
          const nextWard = prefillLocation.ward || '';
          setForm(prev => ({ ...prev, district: nextDistrict, ward: nextWard }));
          setPrefillLocation(prev => {
            if (!prev) return null;
            return prev.ward ? { ward: prev.ward } : null;
          });
        } else {
          setForm(prev => ({ ...prev, district: '', ward: '' }));
          setWards([]);
        }
      } catch (error) {
        console.error('Error loading districts:', error);
      }
    };
    loadDistricts();
  }, [form.province, prefillLocation]);

  // Load wards when district changes
  useEffect(() => {
    const loadWards = async () => {
      if (!form.district) {
        setWards([]);
        setForm(prev => ({ ...prev, ward: '' }));
        return;
      }
      try {
        const data = await locationService.getWardsByDistrict(form.district);
        setWards(data);
        if (prefillLocation?.ward) {
          const nextWard = prefillLocation.ward;
          if (nextWard) {
            setForm(prev => ({ ...prev, ward: nextWard }));
          }
          setPrefillLocation(null);
        } else {
          setForm(prev => ({ ...prev, ward: '' }));
        }
      } catch (error) {
        console.error('Error loading wards:', error);
      }
    };
    loadWards();
  }, [form.district, prefillLocation]);

  const buildVenueQuery = useCallback(() => ({
    status: statusFilter,
    page: currentPage,
    limit: PAGE_SIZE,
    sortField: 'name',
    sortOrder: 'asc' as const,
    province: provinceFilter || undefined,
    district: districtFilter || undefined,
    ward: wardFilter || undefined,
  }), [statusFilter, currentPage, provinceFilter, districtFilter, wardFilter]);

  const fetchVenueList = useCallback(async () => {
    const result = await venueService.getAllVenuesAdmin(buildVenueQuery());
    setVenues(result.data);
    setPaginationInfo(result.pagination);
  }, [buildVenueQuery]);

  // Load venues
  useEffect(() => {
    const loadVenues = async () => {
      try {
        setLoading(true);
        await fetchVenueList();
      } catch (error: any) {
        console.error('Error loading venues:', error);
        alert(error.message || 'Không thể tải danh sách địa điểm');
      } finally {
        setLoading(false);
      }
    };
    
    loadVenues();
  }, [fetchVenueList]);

  const filteredVenues = venues.filter(venue => {
    const matchesSearch = venue.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         venue.street.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const clearFieldError = (field: keyof FormErrors) => {
    setFormErrors(prev => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = () => {
    const errors: FormErrors = {};
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      errors.name = 'Vui lòng nhập tên địa điểm';
    } else if (trimmedName.length < 2 || trimmedName.length > 150) {
      errors.name = 'Tên địa điểm phải từ 2-150 ký tự';
    }

    if (!form.province) errors.province = 'Vui lòng chọn tỉnh/thành';
    if (!form.district) errors.district = 'Vui lòng chọn quận/huyện';
    if (!form.ward) errors.ward = 'Vui lòng chọn phường/xã';

    const trimmedStreet = form.street.trim();
    if (!trimmedStreet) {
      errors.street = 'Vui lòng nhập đường/số nhà';
    } else if (trimmedStreet.length < 2 || trimmedStreet.length > 150) {
      errors.street = 'Đường/Số nhà phải từ 2-150 ký tự';
    }

    const trimmedMapUrl = form.mapUrl.trim();
    if (trimmedMapUrl) {
      try {
        const url = new URL(trimmedMapUrl);
        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error();
        }
      } catch {
        errors.mapUrl = 'Link bản đồ phải là URL hợp lệ (bắt đầu với http/https)';
      }
    }

    const hasLat = form.coordinates.lat.trim() !== '';
    const hasLng = form.coordinates.lng.trim() !== '';
    if (hasLat || hasLng) {
      if (!hasLat) errors.lat = 'Vui lòng nhập vĩ độ';
      if (!hasLng) errors.lng = 'Vui lòng nhập kinh độ';
      if (hasLat) {
        const lat = parseFloat(form.coordinates.lat);
        if (Number.isNaN(lat) || lat < -90 || lat > 90) {
          errors.lat = 'Vĩ độ phải nằm trong khoảng -90 đến 90';
        }
      }
      if (hasLng) {
        const lng = parseFloat(form.coordinates.lng);
        if (Number.isNaN(lng) || lng < -180 || lng > 180) {
          errors.lng = 'Kinh độ phải nằm trong khoảng -180 đến 180';
        }
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSelectVenue = (venueId: string) => {
    setSelectedVenues(prev => 
      prev.includes(venueId) 
        ? prev.filter(id => id !== venueId)
        : [...prev, venueId]
    );
  };

  const openCreate = () => {
    setEditingVenue(null);
    setPrefillLocation(null);
    setFormErrors({});
    // Lock body scroll when modal is open
    document.body.classList.add('modal-open');
    setForm({
      name: '',
      province: '',
      district: '',
      ward: '',
      street: '',
      mapUrl: '',
      coordinates: { lat: '', lng: '' }
    });
    setDistricts([]);
    setWards([]);
    setShowAddModal(true);
  };

  const resolveLocationIds = () => {
    const selectedDistrict = districts.find(d => d._id === form.district);
    const selectedWard = wards.find(w => w._id === form.ward);

    const normalizeId = <T extends string | { _id?: string } | undefined>(value: T): string => {
      if (!value) return '';
      if (typeof value === 'string') return value;
      return value._id || '';
    };

    const provinceIdFromDistrict = normalizeId(
      (selectedDistrict as any)?.province ||
      (selectedDistrict as any)?.provinceId
    );
    const districtIdFromWard = normalizeId(
      (selectedWard as any)?.district ||
      (selectedWard as any)?.districtId
    );

    return {
      provinceId: provinceIdFromDistrict || form.province,
      districtId: districtIdFromWard || form.district,
    };
  };

  const saveVenue = async () => {
    if (saving) return;
    if (!validateForm()) return;

    try {
      setSaving(true);
      const { provinceId, districtId } = resolveLocationIds();
      const venueData: CreateVenueData | UpdateVenueData = {
        name: form.name.trim(),
        province: provinceId,
        district: districtId,
        ward: form.ward,
        street: form.street.trim(),
        mapUrl: form.mapUrl.trim() || undefined,
        coordinates: (form.coordinates.lat && form.coordinates.lng) ? {
          lat: parseFloat(form.coordinates.lat),
          lng: parseFloat(form.coordinates.lng)
        } : undefined
      };

      console.log('[VenueManagement] Saving venue with payload:', venueData);

      if (editingVenue) {
        await venueService.updateVenue(editingVenue._id || editingVenue.id || '', venueData);
        alert('Cập nhật địa điểm thành công!');
      } else {
        await venueService.createVenue(venueData as CreateVenueData);
        alert('Tạo địa điểm thành công!');
      }

      await fetchVenueList();
      closeAddModal();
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
    // Lock body scroll when modal is open
    document.body.classList.add('modal-open');
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setFormErrors({});
    setPrefillLocation(null);
    // Unlock body scroll when modal is closed
    document.body.classList.remove('modal-open');
  };

  const closeDetailModal = () => {
    setShowDetailModal(false);
    setSelectedVenue(null);
    // Unlock body scroll when modal is closed
    document.body.classList.remove('modal-open');
  };

  const openEditVenue = (venue: Venue) => {
    setEditingVenue(venue);
    
    const provinceId = typeof venue.province === 'string' ? venue.province : venue.province._id;
    const districtId = typeof venue.district === 'string' ? venue.district : venue.district._id;
    const wardId = typeof venue.ward === 'string' ? venue.ward : venue.ward._id;
    setPrefillLocation({ district: districtId, ward: wardId });
    setFormErrors({});
    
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
    // Lock body scroll when modal is open
    document.body.classList.add('modal-open');
  };

  const deleteVenue = async (id: string, force: boolean = false) => {
    showConfirmation(
      force ? 'Bạn có chắc muốn xóa vĩnh viễn địa điểm này?' : 'Bạn có chắc muốn xóa địa điểm này?',
      async () => {
        try {
          await venueService.deleteVenue(id, force);
          alert('Xóa địa điểm thành công!');
          setSelectedVenues(prev => prev.filter(selectedId => selectedId !== id));
          
          await fetchVenueList();
        } catch (error: any) {
          console.error('Error deleting venue:', error);
          alert(error.message || 'Không thể xóa địa điểm');
        }
      }
    );
  };

  const restoreVenue = async (id: string) => {
    showConfirmation(
      'Bạn có chắc muốn khôi phục địa điểm này?',
      async () => {
        try {
          await venueService.restoreVenue(id);
          alert('Khôi phục địa điểm thành công!');
          
          await fetchVenueList();
        } catch (error: any) {
          console.error('Error restoring venue:', error);
          alert(error.message || 'Không thể khôi phục địa điểm');
        }
      }
    );
  };

  const deleteSelected = async () => {
    showConfirmation(
      `Bạn có chắc muốn xóa ${selectedVenues.length} địa điểm đã chọn?`,
      async () => {
        try {
          await Promise.all(selectedVenues.map(id => venueService.deleteVenue(id)));
          setSelectedVenues([]);
          alert(`Đã xóa ${selectedVenues.length} địa điểm thành công!`);
          
          await fetchVenueList();
        } catch (error: any) {
          console.error('Error deleting selected venues:', error);
          alert('Không thể xóa một số địa điểm. Vui lòng thử lại.');
        }
      }
    );
  };

  const getVenueAddress = (venue: Venue): string => {
    const provinceName = typeof venue.province === 'object' ? venue.province.name : '';
    const districtName = typeof venue.district === 'object' ? venue.district.name : '';
    const wardName = typeof venue.ward === 'object' ? venue.ward.name : '';
    return [venue.street, wardName, districtName, provinceName].filter(Boolean).join(', ');
  };

  // Confirmation Modal Helper
  const showConfirmation = (message: string, onConfirm: () => void) => {
    setConfirmConfig({
      message,
      onConfirm: () => {
        onConfirm();
        setShowConfirmModal(false);
      },
      onCancel: () => setShowConfirmModal(false)
    });
    setShowConfirmModal(true);
  };

  const pageStart = paginationInfo.total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const pageEnd = paginationInfo.total === 0 ? 0 : Math.min(paginationInfo.total, currentPage * PAGE_SIZE);
  const totalPages = Math.max(1, paginationInfo.totalPages || 1);

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  return (
    <div className={`venue-management ${isDarkMode ? 'dark-theme' : ''}`}>
      <AdminPageHeader 
        title="Quản lý Địa điểm"
        showBackButton={false}
        rightContent={
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus className="btn-icon" size={18} />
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
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="11" cy="11" r="8" stroke="#000000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="m21 21-4.35-4.35" stroke="#000000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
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
          
          <select 
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setWardFilter('');
              setCurrentPage(1);
            }}
            className="filter-select"
            disabled={!provinceFilter}
          >
            <option value="">Tất cả quận/huyện</option>
            {filterDistricts.map(district => (
              <option key={district._id} value={district._id}>
                {district.name}
              </option>
            ))}
          </select>

          <select 
            value={wardFilter}
            onChange={(e) => {
              setWardFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="filter-select"
            disabled={!districtFilter}
          >
            <option value="">Tất cả phường/xã</option>
            {filterWards.map(ward => (
              <option key={ward._id} value={ward._id}>
                {ward.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          <span>
            {selectedVenues.length > 0
              ? `Đã chọn ${selectedVenues.length} địa điểm`
              : 'Chọn để thực hiện hành động'
            }
          </span>
        </div>
        <div className="bulk-actions">
          <button 
            className="btn btn-danger delete-pill"
            onClick={deleteSelected}
            disabled={selectedVenues.length === 0}
            title="Xóa các địa điểm đã chọn"
          >
            <Trash2 className="btn-icon" size={11} />
            <span className="btn-text">Xóa đã chọn</span>
          </button>
        </div>
      </div>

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
                  <tr 
                    key={venue._id || venue.id}
                    onClick={() => openDetail(venue)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td 
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={selectedVenues.includes(venue._id || venue.id || '')}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleSelectVenue(venue._id || venue.id || '');
                        }}
                        onClick={(e) => e.stopPropagation()}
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
                          className="btn btn-sm btn-secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditVenue(venue);
                          }}
                          title="Sửa"
                        >
                          <Pencil className="btn-icon" size={14} />
                        </button>
                        {venue.deleted ? (
                          <button 
                            className="btn btn-sm btn-success"
                            onClick={(e) => {
                              e.stopPropagation();
                              restoreVenue(venue._id || venue.id || '');
                            }}
                            title="Khôi phục"
                          >
                            <Check className="btn-icon" size={14} />
                          </button>
                        ) : (
                          <button 
                            className="btn btn-sm btn-danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteVenue(venue._id || venue.id || '');
                            }}
                            title="Xóa"
                          >
                            <Ban className="btn-icon" size={14} />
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

      {paginationInfo.total > 0 && (
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
          >
            ← Trước
          </button>
          <div className="pagination-info">
            <span>Trang {currentPage} / {totalPages}</span>
            <span className="divider">•</span>
            <span>
              Hiển thị {pageStart}-{pageEnd} / {paginationInfo.total} địa điểm
            </span>
          </div>
          <button
            className="pagination-btn"
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
          >
            Tiếp →
          </button>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{editingVenue ? 'Sửa địa điểm' : 'Tạo địa điểm mới'}</h3>
              <button className="close-btn" onClick={closeAddModal}>✖</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Tên địa điểm <span style={{color: 'red'}}>*</span></label>
                <input 
                  type="text"
                className={formErrors.name ? 'error' : ''}
                  value={form.name}
                onChange={e => {
                  setForm({ ...form, name: e.target.value });
                  clearFieldError('name');
                }}
                  placeholder="Nhập tên địa điểm"
                />
              {formErrors.name && <p className="error-text">{formErrors.name}</p>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Tỉnh/Thành phố <span style={{color: 'red'}}>*</span></label>
                  <select
                    className={formErrors.province ? 'error' : ''}
                    value={form.province}
                    onChange={e => {
                      setForm({ ...form, province: e.target.value, district: '', ward: '' });
                      clearFieldError('province');
                      clearFieldError('district');
                      clearFieldError('ward');
                      setPrefillLocation(null);
                    }}
                  >
                    <option value="">Chọn tỉnh/thành phố</option>
                    {provinces.map(province => (
                      <option key={province._id} value={province._id}>
                        {province.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.province && <p className="error-text">{formErrors.province}</p>}
                </div>

                <div className="form-group">
                  <label>Quận/Huyện <span style={{color: 'red'}}>*</span></label>
                  <select
                    className={formErrors.district ? 'error' : ''}
                    value={form.district}
                    onChange={e => {
                      setForm({ ...form, district: e.target.value, ward: '' });
                      clearFieldError('district');
                      clearFieldError('ward');
                      setPrefillLocation(null);
                    }}
                    disabled={!form.province}
                  >
                    <option value="">Chọn quận/huyện</option>
                    {districts.map(district => (
                      <option key={district._id} value={district._id}>
                        {district.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.district && <p className="error-text">{formErrors.district}</p>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Phường/Xã <span style={{color: 'red'}}>*</span></label>
                  <select
                    className={formErrors.ward ? 'error' : ''}
                    value={form.ward}
                    onChange={e => {
                      setForm({ ...form, ward: e.target.value });
                      clearFieldError('ward');
                    }}
                    disabled={!form.district}
                  >
                    <option value="">Chọn phường/xã</option>
                    {wards.map(ward => (
                      <option key={ward._id} value={ward._id}>
                        {ward.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.ward && <p className="error-text">{formErrors.ward}</p>}
                </div>
              </div>

              <div className="form-group">
                <label>Đường/Số nhà <span style={{color: 'red'}}>*</span></label>
                <input 
                  type="text"
                  className={formErrors.street ? 'error' : ''}
                  value={form.street}
                  onChange={e => {
                    setForm({ ...form, street: e.target.value });
                    clearFieldError('street');
                  }}
                  placeholder="Nhập đường/số nhà"
                />
                {formErrors.street && <p className="error-text">{formErrors.street}</p>}
              </div>

              <div className="form-group">
                <label>Link bản đồ (tùy chọn)</label>
                <input 
                  type="url"
                  className={formErrors.mapUrl ? 'error' : ''}
                  value={form.mapUrl}
                  onChange={e => {
                    setForm({ ...form, mapUrl: e.target.value });
                    clearFieldError('mapUrl');
                  }}
                  placeholder="https://maps.google.com/..."
                />
                {formErrors.mapUrl && <p className="error-text">{formErrors.mapUrl}</p>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Vĩ độ (tùy chọn)</label>
                  <input 
                    type="number"
                    step="any"
                    className={formErrors.lat ? 'error' : ''}
                    value={form.coordinates.lat}
                    onChange={e => {
                      setForm({ 
                        ...form, 
                        coordinates: { ...form.coordinates, lat: e.target.value }
                      });
                      clearFieldError('lat');
                    }}
                    placeholder="10.762622"
                  />
                  {formErrors.lat && <p className="error-text">{formErrors.lat}</p>}
                </div>
                <div className="form-group">
                  <label>Kinh độ (tùy chọn)</label>
                  <input 
                    type="number"
                    step="any"
                    className={formErrors.lng ? 'error' : ''}
                    value={form.coordinates.lng}
                    onChange={e => {
                      setForm({ 
                        ...form, 
                        coordinates: { ...form.coordinates, lng: e.target.value }
                      });
                      clearFieldError('lng');
                    }}
                    placeholder="106.660172"
                  />
                  {formErrors.lng && <p className="error-text">{formErrors.lng}</p>}
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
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
              <button className="close-btn" onClick={closeDetailModal}>✖</button>
            </div>
            
            <div className="modal-body">
              <div className="detail-section">
                <div className="detail-item">
                  <label>Tên địa điểm:</label>
                  <span className="detail-value">{selectedVenue.name}</span>
                </div>
                <div className="detail-item">
                  <label>Địa chỉ đầy đủ:</label>
                  <span className="detail-value">{getVenueAddress(selectedVenue)}</span>
                </div>
                {selectedVenue.mapUrl && (
                  <div className="detail-item">
                    <label>Link bản đồ:</label>
                    <a 
                      href={selectedVenue.mapUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="detail-value"
                    >
                      {selectedVenue.mapUrl}
                    </a>
                  </div>
                )}
                {selectedVenue.coordinates && (
                  <div className="detail-item">
                    <label>Tọa độ:</label>
                    <span className="detail-value">
                      {selectedVenue.coordinates.lat}, {selectedVenue.coordinates.lng}
                    </span>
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
              <button className="btn btn-primary" onClick={() => {
                closeDetailModal();
                openEditVenue(selectedVenue);
              }}>
                Sửa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="confirmation-modal-overlay" onClick={() => setShowConfirmModal(false)}>
          <div className="confirmation-modal" onClick={(e) => e.stopPropagation()}>
            <div className="confirmation-modal-content">
              <div className="confirmation-icon">
                ⚠️
              </div>
              <p className="confirmation-modal-message">{confirmConfig.message}</p>
              <div className="confirmation-modal-actions">
                <button 
                  className="confirmation-btn btn-ok"
                  onClick={confirmConfig.onConfirm}
                >
                  OK
                </button>
                <button 
                  className="confirmation-btn btn-cancel"
                  onClick={confirmConfig.onCancel}
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VenueManagement;

