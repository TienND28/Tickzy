import React, { useState } from "react";
import "./venues.scss";

interface Venue {
  id: number;
  name: string;
  address: string;
  lat: string;
  lng: string;
}

const VenuesPage: React.FC = () => {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [form, setForm] = useState({
    name: "",
    address: "",
    lat: "",
    lng: "",
  });

  const [editingId, setEditingId] = useState<number | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 🟢 Thêm địa điểm mới
  const handleAddVenue = () => {
    if (!form.name.trim() || !form.address.trim()) return;
    const newVenue: Venue = {
      id: Date.now(),
      ...form,
    };
    setVenues([...venues, newVenue]);
    setForm({ name: "", address: "", lat: "", lng: "" });
  };

  // 🔵 Bắt đầu sửa
  const handleEdit = (venue: Venue) => {
    setEditingId(venue.id);
    setForm({
      name: venue.name,
      address: venue.address,
      lat: venue.lat,
      lng: venue.lng,
    });
  };

  // 🟣 Lưu sửa
  const handleSaveEdit = () => {
    if (editingId === null) return;
    const updatedVenues = venues.map((v) =>
      v.id === editingId ? { ...v, ...form } : v
    );
    setVenues(updatedVenues);
    setEditingId(null);
    setForm({ name: "", address: "", lat: "", lng: "" });
  };

  // 🔴 Xoá
  const handleDelete = (id: number) => {
    setVenues(venues.filter((v) => v.id !== id));
  };

  return (
    <div className="venues-page">
      {/* Hiệu ứng nền động */}
      <div className="animated-bg">
        <div className="shape shape-1"></div>
        <div className="shape shape-2"></div>
        <div className="shape shape-3"></div>
      </div>

      <div className="venues-container">
        <h1 className="page-title">🎪 Quản lý địa điểm (Venues)</h1>

        <div className="venue-form">
          <input
            type="text"
            name="name"
            placeholder="Tên địa điểm"
            value={form.name}
            onChange={handleChange}
          />
          <input
            type="text"
            name="address"
            placeholder="Địa chỉ"
            value={form.address}
            onChange={handleChange}
          />

          {/* 🟩 chỉnh lại vĩ độ – kinh độ full width */}
          <input
            type="text"
            name="lat"
            placeholder="Vĩ độ"
            value={form.lat}
            onChange={handleChange}
          />
          <input
            type="text"
            name="lng"
            placeholder="Kinh độ"
            value={form.lng}
            onChange={handleChange}
          />

          {editingId ? (
            <button onClick={handleSaveEdit}>💾 Lưu chỉnh sửa</button>
          ) : (
            <button onClick={handleAddVenue}>➕ Thêm địa điểm</button>
          )}
        </div>

        <div className="venue-list">
          {venues.length === 0 ? (
            <p className="empty">Chưa có địa điểm nào được thêm</p>
          ) : (
            venues.map((venue) => (
              <div key={venue.id} className="venue-item">
                <div>
                  <strong>{venue.name}</strong>
                  <p>{venue.address}</p>
                  <small>
                    {venue.lat}, {venue.lng}
                  </small>
                </div>
                <div className="actions">
                  <button onClick={() => handleEdit(venue)}>✏️ Sửa</button>
                  <button onClick={() => handleDelete(venue.id)}>🗑️ Xoá</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default VenuesPage;