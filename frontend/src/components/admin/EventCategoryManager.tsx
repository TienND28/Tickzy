import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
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

const EventCategoryManager: React.FC<EventCategoryManagerProps> = ({ onCategoryChange }) => {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<EventCategory | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    icon: '🎪',
    color: '#667eea',
    isActive: true
  });

  // Mock data - in real app, this would come from API
  useEffect(() => {
    const mockCategories: EventCategory[] = [
      {
        id: '1',
        name: 'Hội nghị',
        description: 'Các sự kiện hội nghị, hội thảo chuyên môn',
        icon: '🎤',
        color: '#667eea',
        isActive: true
      },
      {
        id: '2',
        name: 'Workshop',
        description: 'Các khóa học thực hành, workshop kỹ năng',
        icon: '🛠️',
        color: '#f59e0b',
        isActive: true
      },
      {
        id: '3',
        name: 'Meetup',
        description: 'Gặp gỡ, networking, chia sẻ kinh nghiệm',
        icon: '🤝',
        color: '#10b981',
        isActive: true
      },
      {
        id: '4',
        name: 'Seminar',
        description: 'Các buổi thuyết trình, seminar chuyên đề',
        icon: '🎓',
        color: '#8b5cf6',
        isActive: true
      },
      {
        id: '5',
        name: 'Training',
        description: 'Các khóa đào tạo, training chuyên nghiệp',
        icon: '📚',
        color: '#ef4444',
        isActive: true
      },
      {
        id: '6',
        name: 'Webinar',
        description: 'Các sự kiện trực tuyến, webinar',
        icon: '💻',
        color: '#06b6d4',
        isActive: true
      }
    ];
    setCategories(mockCategories);
  }, []);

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

  const saveCategory = () => {
    if (!form.name.trim()) {
      alert(t('category.nameRequired'));
      return;
    }

    if (editingCategory) {
      setCategories(prev => prev.map(cat => 
        cat.id === editingCategory.id 
          ? { ...cat, ...form }
          : cat
      ));
    } else {
      const newCategory: EventCategory = {
        id: Date.now().toString(),
        ...form
      };
      setCategories(prev => [newCategory, ...prev]);
    }
    setShowModal(false);
  };

  const deleteCategory = (id: string) => {
    if (window.confirm(t('category.deleteConfirm'))) {
      setCategories(prev => prev.filter(cat => cat.id !== id));
    }
  };

  const toggleActive = (id: string) => {
    setCategories(prev => prev.map(cat => 
      cat.id === id 
        ? { ...cat, isActive: !cat.isActive }
        : cat
    ));
  };

  const iconOptions = [
    '🎪', '🎤', '🛠️', '🤝', '🎓', '📚', '💻', '🎨', '🎵', '🎬',
    '🏆', '🌟', '💡', '🚀', '🎯', '📊', '🔬', '🎭', '🎪', '🎨'
  ];

  const colorOptions = [
    '#667eea', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#06b6d4',
    '#ec4899', '#84cc16', '#f97316', '#6366f1', '#8b5cf6', '#06b6d4'
  ];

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
        {categories.map(category => (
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
                  onClick={() => toggleActive(category.id)}
                  title={category.isActive ? t('category.deactivate') : t('category.activate')}
                >
                  {category.isActive ? '⏸️' : '▶️'}
                </button>
              </div>
            </div>

            <div className="card-content">
              <h4 className="category-name">{category.name}</h4>
              <p className="category-description">{category.description}</p>
              
              <div className="category-status">
                <span className={`status-badge ${category.isActive ? 'active' : 'inactive'}`}>
                  {category.isActive ? `✅ ${t('category.active')}` : `⏸️ ${t('category.inactive')}`}
                </span>
              </div>
            </div>
          </div>
        ))}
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
              <button className="btn btn-primary" onClick={saveCategory}>
                {editingCategory ? t('category.save') : t('category.create')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventCategoryManager;
