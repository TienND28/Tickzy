import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getAllEventTypes,
  createEventType,
  updateEventType,
  deactivateEventType,
} from '../../services/adminService';
import './EventCategoryManager.scss';

interface EventCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  isActive: boolean;
}

interface EventCategoryManagerProps {
  onCategoryChange?: (categories: EventCategory[]) => void;
}

type CategoryDisplayMeta = Record<string, { icon: string; color: string }>;

const CATEGORY_META_STORAGE_KEY = 'admin_event_category_meta';

const iconOptions = [
  '🎪', '🎤', '🛠️', '🤝', '🎓', '📚', '💻', '🎨', '🎵', '🎬',
  '🏆', '🌟', '💡', '🚀', '🎯', '📊', '🔬', '🎭', '🎪', '🎨'
];

const colorOptions = [
  '#667eea', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#06b6d4',
  '#ec4899', '#84cc16', '#f97316', '#6366f1', '#8b5cf6', '#06b6d4'
];

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

const readDisplayMeta = (): CategoryDisplayMeta => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CATEGORY_META_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    console.warn('⚠️ Failed to parse category meta from localStorage', error);
    return {};
  }
};

const writeDisplayMeta = (meta: CategoryDisplayMeta) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CATEGORY_META_STORAGE_KEY, JSON.stringify(meta));
  } catch (error) {
    console.warn('⚠️ Failed to persist category meta to localStorage', error);
  }
};

const upsertDisplayMeta = (id: string, data: { icon: string; color: string }) => {
  const current = readDisplayMeta();
  writeDisplayMeta({ ...current, [id]: data });
};

const getFallbackIcon = (id: string, index: number) => {
  if (iconOptions.length === 0) {
    return '🎪';
  }
  if (index >= 0) {
    return iconOptions[index % iconOptions.length];
  }
  const seedIndex = hashString(id) % iconOptions.length;
  return iconOptions[seedIndex];
};

const getFallbackColor = (id: string, index: number) => {
  if (colorOptions.length === 0) {
    return '#667eea';
  }
  if (index >= 0) {
    return colorOptions[index % colorOptions.length];
  }
  const seedIndex = hashString(id) % colorOptions.length;
  return colorOptions[seedIndex];
};

const EventCategoryManager: React.FC<EventCategoryManagerProps> = ({ onCategoryChange }) => {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<EventCategory | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    icon: '🎪',
    color: '#667eea',
    isActive: true
  });

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      const eventTypes = await getAllEventTypes({ includeInactive: true });
      const storedMeta = readDisplayMeta();

      const mapped: EventCategory[] = eventTypes.map((type, index) => {
        const meta = storedMeta[type.id] || {};
        return {
          id: type.id,
          name: type.name || '',
          description: type.description || '',
          icon: meta.icon || getFallbackIcon(type.id, index),
          color: meta.color || getFallbackColor(type.id, index),
          isActive: type.isActive !== false,
        };
      });

      setCategories(mapped);
      setError(null);
    } catch (err: any) {
      console.error('❌ Failed to load event categories from API:', err);
      setCategories([]);
      setError(err?.message || 'Không thể tải danh sách loại sự kiện từ server. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (onCategoryChange) {
      onCategoryChange(categories);
    }
  }, [categories, onCategoryChange]);

  const openCreate = () => {
    setEditingCategory(null);
    setForm({
      name: '',
      description: '',
      icon: '🎪',
      color: '#667eea',
      isActive: true
    });
    setShowModal(true);
  };

  const openEdit = (category: EventCategory) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      description: category.description,
      icon: category.icon,
      color: category.color,
      isActive: category.isActive
    });
    setShowModal(true);
  };

  const saveCategory = async () => {
    if (!form.name.trim()) {
      alert(t('category.nameRequired'));
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
    };

    try {
      setSaving(true);
      let targetId = editingCategory?.id || '';

      if (editingCategory) {
        await updateEventType(editingCategory.id, payload);

        // Handle status change request from modal
        if (!form.isActive && editingCategory.isActive) {
          await deactivateEventType(editingCategory.id);
        } else if (form.isActive && !editingCategory.isActive) {
          alert('Backend hiện chưa hỗ trợ kích hoạt lại loại sự kiện đã vô hiệu hóa. Vui lòng tạo loại mới.');
        }
      } else {
        const created = await createEventType(payload);
        targetId = created.id;

        if (!form.isActive) {
          await deactivateEventType(created.id);
        }
      }

      const idForMeta = editingCategory?.id || targetId;
      if (idForMeta) {
        upsertDisplayMeta(idForMeta, { icon: form.icon, color: form.color });
      }

      await loadCategories();
      setShowModal(false);
    } catch (err: any) {
      console.error('❌ Failed to save event category:', err);
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0] ||
        err?.message ||
        'Không thể lưu loại sự kiện. Vui lòng thử lại.';
      alert(message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (id: string) => {
    if (!window.confirm(t('category.deleteConfirm'))) {
      return;
    }

    try {
      await deactivateEventType(id);
      await loadCategories();
    } catch (err: any) {
      console.error('❌ Failed to deactivate event category:', err);
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể vô hiệu hóa loại sự kiện. Vui lòng thử lại.';
      alert(message);
    }
  };

  const toggleActive = async (category: EventCategory) => {
    if (!category.isActive) {
      alert('Backend hiện chưa hỗ trợ kích hoạt lại loại sự kiện đã vô hiệu hóa. Vui lòng tạo loại mới.');
      return;
    }

    const confirmMessage = t('category.deactivateConfirm', { defaultValue: t('category.deleteConfirm') });
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      await deactivateEventType(category.id);
      await loadCategories();
    } catch (err: any) {
      console.error('❌ Failed to toggle event category status:', err);
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể thay đổi trạng thái loại sự kiện. Vui lòng thử lại.';
      alert(message);
    }
  };

  return (
    <div className="event-category-manager">
      <div className="category-header">
        <div className="header-left">
          <h3>{t('category.manageCategories')}</h3>
          <p>{t('category.manageCategoriesSubtitle')}</p>
        </div>
        <div className="header-right">
          <button className="btn btn-primary" onClick={openCreate}>
            <span className="btn-icon">➕</span>
            <span>{t('category.addCategory')}</span>
          </button>
        </div>
      </div>

      <div className="categories-grid">
        {loading ? (
          <div className="category-state">
            <div className="loading-spinner" />
            <p>{t('category.loading', { defaultValue: 'Đang tải danh sách loại sự kiện...' })}</p>
          </div>
        ) : error ? (
          <div className="category-state error">
            <p>{error}</p>
            <button className="btn btn-primary" onClick={() => loadCategories()}>
              {t('category.retry', { defaultValue: 'Thử lại' })}
            </button>
          </div>
        ) : categories.length === 0 ? (
          <div className="category-state empty">
            <p>{t('category.emptyState', { defaultValue: 'Chưa có loại sự kiện nào.' })}</p>
            <button className="btn btn-primary" onClick={openCreate}>
              <span className="btn-icon">➕</span>
              <span>{t('category.addCategory')}</span>
            </button>
          </div>
        ) : (
          categories.map(category => (
            <div key={category.id} className={`category-card ${!category.isActive ? 'inactive' : ''}`}>
              <div className="card-header">
                <div className="category-icon" style={{ backgroundColor: category.color }}>
                  {category.icon}
                </div>
                <div className="card-actions">
                  <button 
                    className="btn btn-sm btn-primary" 
                    onClick={() => openEdit(category)}
                    title={t('category.edit')}
                  >
                    ✏️
                  </button>
                  <button 
                    className="btn btn-sm btn-danger" 
                    onClick={() => deleteCategory(category.id)}
                    title={t('category.delete')}
                  >
                    🗑️
                  </button>
                  <button 
                    className={`btn btn-sm ${category.isActive ? 'btn-warning' : 'btn-success'}`}
                    onClick={() => toggleActive(category)}
                    title={category.isActive ? t('category.deactivate') : t('category.activate')}
                  >
                    {category.isActive ? '⏸️' : '▶️'}
                  </button>
                </div>
              </div>

              <div className="card-content">
                <h4 className="category-name">{category.name}</h4>
                <p className="category-description">{category.description || t('category.noDescription', { defaultValue: 'Chưa có mô tả' })}</p>
                
                <div className="category-status">
                  <span className={`status-badge ${category.isActive ? 'active' : 'inactive'}`}>
                    {category.isActive ? `✅ ${t('category.active')}` : `⏸️ ${t('category.inactive')}`}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{editingCategory ? t('category.updateCategory') : t('category.addCategory')}</h3>
              <button className="close" onClick={() => setShowModal(false)}>✖</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>{t('category.name')} *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t('category.enterName')}
                />
              </div>

              <div className="form-group">
                <label>{t('category.description')}</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={t('category.enterDescription')}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>{t('category.icon')}</label>
                  <div className="icon-selector">
                    {iconOptions.map(icon => (
                      <button
                        key={icon}
                        className={`icon-option ${form.icon === icon ? 'selected' : ''}`}
                        onClick={() => setForm({ ...form, icon })}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>{t('category.color')}</label>
                  <div className="color-selector">
                    {colorOptions.map(color => (
                      <button
                        key={color}
                        className={`color-option ${form.color === color ? 'selected' : ''}`}
                        style={{ backgroundColor: color }}
                        onClick={() => setForm({ ...form, color })}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  <span className="checkbox-text">{t('category.activateCategory')}</span>
                </label>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                {t('category.cancel')}
              </button>
              <button 
                className="btn btn-primary" 
                onClick={saveCategory}
                disabled={saving}
              >
                {saving 
                  ? t('category.saving', { defaultValue: 'Đang lưu...' }) 
                  : (editingCategory ? t('category.save') : t('category.create'))}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventCategoryManager;
