import React, { useState } from "react";
import "./customevent.scss";

interface Event {
  id: number;
  name: string;
  date: string;
  location: string;
  description: string;
  image?: string; // lưu URL hình
}

const EventsPage: React.FC = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState({
    name: "",
    date: "",
    location: "",
    description: "",
    image: "",
  });
  const [editingId, setEditingId] = useState<number | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setForm({ ...form, image: imageUrl });
    }
  };

  const handleAddOrEdit = () => {
    if (!form.name.trim() || !form.date.trim() || !form.location.trim()) {
      alert("Vui lòng nhập đầy đủ thông tin!");
      return;
    }

    if (editingId) {
      setEvents(
        events.map((ev) =>
          ev.id === editingId ? { ...ev, ...form } : ev
        )
      );
      setEditingId(null);
    } else {
      const newEvent: Event = { id: Date.now(), ...form };
      setEvents([...events, newEvent]);
    }

    setForm({
      name: "",
      date: "",
      location: "",
      description: "",
      image: "",
    });
  };

  const handleDelete = (id: number) => {
    setEvents(events.filter((ev) => ev.id !== id));
  };

  const handleEdit = (event: Event) => {
    setForm({
      name: event.name,
      date: event.date,
      location: event.location,
      description: event.description,
      image: event.image || "",
    });
    setEditingId(event.id);
  };

  return (
    <div className="events-page">
      <div className="animated-bg">
        <div className="shape shape-1"></div>
        <div className="shape shape-2"></div>
        <div className="shape shape-3"></div>
      </div>

      <div className="events-container">
        <h1 className="page-title">🎉 Quản lý sự kiện (Events)</h1>

        <div className="event-form">
          <input
            type="text"
            name="name"
            placeholder="Tên sự kiện"
            value={form.name}
            onChange={handleChange}
          />
          <input
            type="date"
            name="date"
            placeholder="Ngày diễn ra"
            value={form.date}
            onChange={handleChange}
          />
          <input
            type="text"
            name="location"
            placeholder="Địa điểm"
            value={form.location}
            onChange={handleChange}
          />
          <textarea
            name="description"
            placeholder="Mô tả ngắn gọn"
            value={form.description}
            onChange={handleChange}
          />
          <input type="file" accept="image/*" onChange={handleImageChange} />

          <button onClick={handleAddOrEdit}>
            {editingId ? "💾 Lưu thay đổi" : "➕ Thêm sự kiện"}
          </button>
        </div>

        <div className="event-list">
          {events.length === 0 ? (
            <p className="empty">Chưa có sự kiện nào được thêm</p>
          ) : (
            events.map((event) => (
              <div key={event.id} className="event-item">
                {event.image && (
                  <img
                    src={event.image}
                    alt={event.name}
                    className="event-image"
                  />
                )}
                <div className="info">
                  <strong>{event.name}</strong>
                  <p>{event.location}</p>
                  <small>{event.date}</small>
                  {event.description && <p>{event.description}</p>}
                </div>
                <div className="actions">
                  <button onClick={() => handleEdit(event)}>✏️ Sửa</button>
                  <button onClick={() => handleDelete(event.id)}>🗑️ Xóa</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default EventsPage;
