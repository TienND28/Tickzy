import { Province } from "../models/province.model";

export const ProvinceService = {
  async getAllFiltered(options: {
    page?: number;
    limit?: number;
    sortField?: string;
    sortOrder?: "asc" | "desc";
    status?: "active" | "deleted" | "all";
  } = {}) {
    const {
      page = 1,
      limit = 100,
      sortField = "code",
      sortOrder = "asc",
      status = "all",
    } = options;

    const filter: any = {};

    if (status === "active") filter.deleted = false;
    else if (status === "deleted") filter.deleted = true;

    const skip = (page - 1) * limit;
    const sort: any = { [sortField]: sortOrder === "desc" ? -1 : 1 };

    const [data, total] = await Promise.all([
      Province.find(filter).sort(sort).skip(skip).limit(limit),
      Province.countDocuments(filter),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getAll() {
    return Province.find().sort({ code: 1 });
  },

  async getAllActive() {
    return Province.find({ deleted: false }).sort({ code: 1 });
  },

  async getAllDeleted() {
    return Province.find({ deleted: true }).sort({ code: 1 });
  },

  async getById(id: string) {
    const province = await Province.findById(id);
    if (!province) throw new Error("Province not found");
    return province;
  },

  async softDelete(id: string) {
    const province = await Province.findById(id);
    if (!province) throw new Error("Province not found");

    if (province.deleted) {
      throw new Error("Province already deleted");
    }

    province.deleted = true;
    return province.save();
  },

  async restore(id: string) {
    const province = await Province.findById(id);
    if (!province) throw new Error("Province not found");

    if (!province.deleted) {
      throw new Error("Province is not deleted");
    }

    province.deleted = false;
    return province.save();
  },

  async remove(id: string) {
    const province = await Province.findById(id);
    if (!province) throw new Error("Province not found");

    await province.deleteOne();
    return true;
  },
};
