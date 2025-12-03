
import { Event, type IEvent } from "../models/event.model";
import { EventApproval } from "../models/eventApproval.model";
import { Types } from "mongoose";

const isNonEmptyString = (value: unknown): boolean => typeof value === "string" && value.trim().length > 0;

const hasVenueInfo = (data: Partial<IEvent>): boolean => {
  if (data.venue) return true;
  const custom = data.customVenue;
  if (!custom) return false;

  const requiredFields: Array<keyof NonNullable<IEvent["customVenue"]>> = [
    "name",
    "country",
    "province",
    "district",
    "ward",
    "street",
  ];

  return requiredFields.every((field) => isNonEmptyString((custom as any)?.[field]));
};

const validateEventTimingAndVenue = (
  data: Partial<IEvent>,
  options: { requireLocation?: boolean; requireDates?: boolean } = {}
) => {
  const { requireLocation = true, requireDates = true } = options;

  if (requireLocation && !hasVenueInfo(data)) {
    throw new Error("Either venue or a complete customVenue must be provided");
  }

  if (requireDates) {
    if (!data.startTime || !data.endTime) {
      throw new Error("startTime and endTime are required");
    }
  }

  if (data.startTime && data.endTime) {
    if (new Date(data.endTime) <= new Date(data.startTime)) {
      throw new Error("endTime must be after startTime");
    }
  }

  if (data.ticketSaleStartDate && data.ticketSaleEndDate) {
    if (new Date(data.ticketSaleEndDate) <= new Date(data.ticketSaleStartDate)) {
      throw new Error("ticketSaleEndDate must be after ticketSaleStartDate");
    }
  }
};

const validateTicketTypesForPublish = (ticketTypes?: IEvent["ticketTypes"]) => {
  if (!ticketTypes || !Array.isArray(ticketTypes) || ticketTypes.length === 0) {
    throw new Error("At least one ticket type is required");
  }

  ticketTypes.forEach((ticket, index) => {
    if (!isNonEmptyString(ticket.name)) {
      throw new Error(`Ticket type #${index + 1} must include a name`);
    }
    if (ticket.price === undefined || ticket.price === null) {
      throw new Error(`Ticket type #${index + 1} must include a price`);
    }
    if (ticket.quantity === undefined || ticket.quantity === null) {
      throw new Error(`Ticket type #${index + 1} must include a quantity`);
    }
  });
};

// Kiểm trùng tên loại vé (không phân biệt hoa thường)
const assertTicketTypeNamesUnique = (ticketTypes?: IEvent["ticketTypes"]) => {
  if (!ticketTypes) return;
  const nameCount = new Map<string, number>();
  for (const t of ticketTypes) {
    const n = (t.name || "").trim().toLowerCase();
    if (!n) continue;
    nameCount.set(n, (nameCount.get(n) || 0) + 1);
  }
  const duplicates = Array.from(nameCount.entries()).filter(([, c]) => c > 1).map(([n]) => n);
  if (duplicates.length) {
    throw new Error(`Duplicate ticket type names found: ${duplicates.join(", ")}. Each ticket type must be unique.`);
  }
};

const validateTicketSaleWindow = (data: Partial<IEvent>) => {
  if (!data.ticketSaleStartDate || !data.ticketSaleEndDate) {
    throw new Error("ticketSaleStartDate and ticketSaleEndDate are required");
  }

  const saleStart = new Date(data.ticketSaleStartDate);
  const saleEnd = new Date(data.ticketSaleEndDate);

  if (saleEnd <= saleStart) {
    throw new Error("ticketSaleEndDate must be after ticketSaleStartDate");
  }

  if (data.startTime && saleEnd > new Date(data.startTime)) {
    throw new Error("ticketSaleEndDate must be before event startTime");
  }
};

const assertEventReadyForPublish = (data: Partial<IEvent>) => {
  if (!isNonEmptyString(data.name)) {
    throw new Error("Event name is required");
  }
  if (!data.eventType) {
    throw new Error("Event type is required");
  }
  if (!isNonEmptyString(data.coverImage)) {
    throw new Error("Cover image is required");
  }
  if (!isNonEmptyString(data.nameOrganization) || !isNonEmptyString(data.logoOrganization)) {
    throw new Error("Organizer name and logo are required");
  }

  validateEventTimingAndVenue(data, { requireLocation: true, requireDates: true });
  validateTicketTypesForPublish(data.ticketTypes);
  assertTicketTypeNamesUnique(data.ticketTypes);
  validateTicketSaleWindow(data);
};

// Kiểm trùng tên sự kiện theo organizer (case-insensitive)
const assertDuplicateEventName = async (data: Partial<IEvent>) => {
  const name = (data.name || "").trim();
  const organizerId = data.organizerId as any;
  if (!name || !organizerId) return;
  const existing = await Event.findOne({
    organizerId,
    name: { $regex: new RegExp(`^${name}$`, "i") },
  }).select("_id");
  if (existing) throw new Error(`Duplicate event name for this organizer`);
};

// Kiểm trùng lịch theo venue và khoảng thời gian
const assertVenueScheduleConflict = async (data: Partial<IEvent>) => {
  const venue = (data as any).venue;
  const startTime = data.startTime ? new Date(data.startTime) : null;
  const endTime = data.endTime ? new Date(data.endTime) : null;
  if (!venue || !startTime || !endTime) return;
  const conflict = await Event.findOne({
    venue,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  }).select("name startTime endTime");
  if (conflict) {
    throw new Error(`Venue has a conflicting event "${conflict.name}" from ${conflict.startTime?.toISOString()} to ${conflict.endTime?.toISOString()}`);
  }
};

export const EventService = {
  async createDraft(data: Partial<IEvent>) {
    if (!isNonEmptyString(data.name) && !isNonEmptyString((data as any)?.draftTitle)) {
      throw new Error("Either name or draftTitle is required for a draft");
    }
    validateEventTimingAndVenue(data, { requireLocation: false, requireDates: false });
    assertTicketTypeNamesUnique(data.ticketTypes);
    const event = new Event({ ...data, isPublished: false });
    return event.save();
  },

  async createWithApproval(data: Partial<IEvent>, organizerId: Types.ObjectId) {
    assertEventReadyForPublish(data);
    await assertDuplicateEventName(data);
    await assertVenueScheduleConflict(data);
    const event = new Event({ ...data, isPublished: false });
    await event.save();
    const approval = await EventApproval.create({
      eventId: event._id,
      organizerId: organizerId,
      status: "pending",
    });
    return { event, approval };
  },

  async getAll(params: { page?: number; limit?: number; sort?: string } = {}) {
    const { page = 1, limit = 10, sort = 'newest' } = params;
    const skip = (page - 1) * limit;

    let sortOption: any = { createdAt: -1 };
    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    }

    const [events, total] = await Promise.all([
      Event.find({ isPublished: true })
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .populate({
          path: "venue",
          select: "name street",
          populate: [
            { path: "province", select: "name" },
            { path: "district", select: "name" },
            { path: "ward", select: "name" }
          ]
        })
        .populate("eventType")
        .populate("organizerId", "name email avatar phone"),
      Event.countDocuments({ isPublished: true })
    ]);

    return {
      data: events,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  },

  async getByOrganizer(organizerId: Types.ObjectId, params: { page?: number; limit?: number } = {}) {
    const { page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
      Event.find({ organizerId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: "venue",
          select: "name street",
          populate: [
            { path: "province", select: "name" },
            { path: "district", select: "name" },
            { path: "ward", select: "name" }
          ]
        })
        .populate("eventType")
        .populate("organizerId", "name email avatar phone"),
      Event.countDocuments({ organizerId })
    ]);

    const eventIds = events.map((e) => e._id);
    const approvals = await EventApproval.find({ eventId: { $in: eventIds } });

    const approvalMap = new Map<string, (typeof approvals)[number]>();
    approvals.forEach((a) => approvalMap.set(String(a.eventId), a));

    const data = events.map((event) => {
      const approval = approvalMap.get(String(event._id));
      return {
        event,
        approval,
      };
    });

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  },

  async getById(id: string) {
    return Event.findById(id)
      .populate({
        path: "venue",
        select: "name street",
        populate: [
          { path: "province", select: "name" },
          { path: "district", select: "name" },
          { path: "ward", select: "name" }
        ]
      })
      .populate("eventType")
      .populate("organizerId", "name email avatar phone");
  },

  async create(data: Partial<IEvent>) {
    assertEventReadyForPublish(data);
    await assertDuplicateEventName(data);
    await assertVenueScheduleConflict(data);
    const event = new Event(data);
    return event.save();
  },

  async update(id: string, data: Partial<IEvent>) {
    // 1. Check if event exists
    const existingEvent = await Event.findById(id);
    if (!existingEvent) {
      throw new Error("Event not found");
    }

    // 2. Check approval status - only allow update if NOT approved
    const approval = await EventApproval.findOne({ eventId: id });

    if (approval) {
      if (approval.status === "approved") {
        throw new Error("Cannot update event after it has been approved by admin. Event is already published.");
      }

      if (approval.status === "rejected") {
        console.log(`[EventService] Allowing update for rejected event ${id}`);
      }

      if (approval.status === "pending") {
        console.log(`[EventService] Allowing update for pending event ${id}`);
      }
    } else {
      console.log(`[EventService] Allowing update for draft event ${id} (no approval record)`);
    }

    // 3. Validate data
    if (data.startTime && data.endTime) {
      if (new Date(data.endTime) <= new Date(data.startTime)) {
        throw new Error("endTime must be after startTime");
      }
    }

    if (data.ticketSaleStartDate && data.ticketSaleEndDate) {
      if (new Date(data.ticketSaleEndDate) <= new Date(data.ticketSaleStartDate)) {
        throw new Error("ticketSaleEndDate must be after ticketSaleStartDate");
      }
    }

    if ((data.venue !== undefined || data.customVenue !== undefined) &&
      !data.venue && !data.customVenue) {
      throw new Error("Either venue or customVenue must be provided");
    }

    // 4. Update event
    return Event.findByIdAndUpdate(id, data, { new: true })
      .populate({
        path: "venue",
        select: "name street",
        populate: [
          { path: "province", select: "name" },
          { path: "district", select: "name" },
          { path: "ward", select: "name" }
        ]
      })
      .populate("eventType")
      .populate("organizerId", "name email avatar phone");
  },

  async remove(id: string) {
    return Event.findByIdAndDelete(id);
  },

  async searchByName(keyword: string, params: { page?: number; limit?: number } = {}) {
    const { page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;
    const q = (keyword || "").trim();

    if (!q) {
      return {
        data: [],
        pagination: {
          total: 0,
          page,
          limit,
          totalPages: 0
        }
      };
    }

    // Escape regex special chars to avoid unintended matches / regex injection
    const escaped = q.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&");
    const query = { isPublished: true, name: { $regex: escaped, $options: "i" } };

    // Only search among published events
    const [events, total] = await Promise.all([
      Event.find(query)
        .skip(skip)
        .limit(limit)
        .populate({
          path: "venue",
          select: "name street",
          populate: [
            { path: "province", select: "name" },
            { path: "district", select: "name" },
            { path: "ward", select: "name" }
          ]
        })
        .populate("eventType")
        .populate("organizerId", "name email avatar phone"),
      Event.countDocuments(query)
    ]);

    return {
      data: events,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  },

  async submitForApproval(eventId: string, organizerId: Types.ObjectId) {
    const event = await Event.findById(eventId);
    if (!event) {
      throw new Error("Event not found");
    }

    if (!event.organizerId || !event.organizerId.equals(organizerId)) {
      throw new Error("You are not allowed to submit this event");
    }

    if (event.isPublished) {
      throw new Error("Event is already published");
    }

    const existingApproval = await EventApproval.findOne({ eventId: event._id, status: "pending" });
    if (existingApproval) {
      throw new Error("Event already pending admin approval");
    }

    assertEventReadyForPublish(event.toObject());

    const approval = await EventApproval.create({
      eventId: event._id,
      organizerId,
      status: "pending",
    });

    return { event, approval };
  },

  async getTicketTypes(eventId: string) {
    const event = await Event.findById(eventId).select("ticketTypes name");
    if (!event) {
      throw new Error("Event not found");
    }

    return {
      eventId: event._id,
      eventName: event.name,
      ticketTypes: event.ticketTypes || []
    };
  },
};
