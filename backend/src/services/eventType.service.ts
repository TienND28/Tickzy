import { EventType, type IEventType } from "../models/eventType.model";

export class EventTypeService {
  static async getAll(): Promise<IEventType[]> {
    return EventType.find();
  }

  static async getById(id: string): Promise<IEventType | null> {
    return EventType.findById(id);
  }

  static async search(keyword: string): Promise<IEventType[]> {
    return EventType.find({ name: { $regex: keyword, $options: "i" } });
  }

  static async create(data: {
    name: string;
    description?: string;
  }): Promise<IEventType> {
    return EventType.create(data);
  }

  static async update(
    id: string,
    data: Partial<{ name: string; description?: string }>
  ): Promise<IEventType | null> {
    return EventType.findByIdAndUpdate(id, data, { new: true });
  }

  static async remove(id: string): Promise<IEventType | null> {
    return EventType.findByIdAndDelete(id);
  }
}
