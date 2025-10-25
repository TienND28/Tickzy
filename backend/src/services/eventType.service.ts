import { EventType, type IEventType } from "../models/eventType.model";

export const EventTypeService = {
  async getAll(activeOnly = true) {
    const query = activeOnly ? { isActive: true } : {};
    return EventType.find(query).sort({ name: 1 });
  },

  async getById(id: string) {
    return EventType.findById(id);
  },

  async create(data: { name: string; description?: string | null }) {
    const exists = await EventType.findOne({ name: data.name.trim() });
    if (exists) throw new Error("Event type with this name already exists");
    const ev = new EventType({ name: data.name.trim(), description: data.description ?? null });
    return ev.save();
  },

  async update(id: string, data: Partial<IEventType>) {
    if (data.name) {
      const other = await EventType.findOne({ name: (data.name as any).trim(), _id: { $ne: id } });
      if (other) throw new Error("Another event type with this name already exists");
    }
    return EventType.findByIdAndUpdate(id, data, { new: true });
  },

  async deactivate(id: string) {
    return EventType.findByIdAndUpdate(id, { isActive: false }, { new: true });
  },
};
