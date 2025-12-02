import { EventType, type IEventType } from "../models/eventType.model";

export class EventTypeService {
  static async getAll(includeInactive = false): Promise<IEventType[]> {
    if (includeInactive) return EventType.find();
    return EventType.find({ isActive: true });
  }

  static async getById(id: string): Promise<IEventType | null> {
    return EventType.findById(id);
  }

  static async search(keyword: string): Promise<IEventType[]> {
    const q = (keyword || "").trim();
    if (!q) return [];
    // escape regex chars to avoid regex injection / ReDoS
    const escaped = q.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
    return EventType.find({ name: { $regex: escaped, $options: "i" }, isActive: true });
  }

  static async create(data: {
    name: string;
    description?: string;
  }): Promise<IEventType> {
    return EventType.create(data);
  }

  static async update(
    id: string,
    data: Partial<{ name: string; description?: string; isActive?: boolean }>
  ): Promise<IEventType | null> {
    return EventType.findByIdAndUpdate(id, data, { new: true });
  }

  static async remove(id: string): Promise<IEventType | null> {
    return EventType.findByIdAndDelete(id);
  }

  static async deactivate(id: string): Promise<IEventType | null> {
    return EventType.findByIdAndUpdate(id, { isActive: false }, { new: true });
  }
}
