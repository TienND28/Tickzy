import { District } from "../models/district.model";

export const DistrictService = {
  async getAllFiltered(options: {
    page?: number;
    limit?: number;
    sortField?: string;
    sortOrder?: "asc" | "desc";
    status?: "active" | "deleted" | "all";
  } = {}) {
    const {
      page = 1,
      limit = 1000,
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
      District.find(filter)
        .populate("provinceId", "name code")
        .sort(sort)
        .skip(skip)
        .limit(limit),
      District.countDocuments(filter),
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
    return District.find()
      .populate("provinceId", "name code")
      .sort({ code: 1 });
  },

  async getAllActive() {
    return District.find({ deleted: false })
      .populate("provinceId", "name code")
      .sort({ code: 1 });
  },

  async getAllDeleted() {
    return District.find({ deleted: true })
      .populate("provinceId", "name code")
      .sort({ code: 1 });
  },

  async getById(id: string) {
    const district = await District.findById(id).populate(
      "provinceId",
      "name code"
    );
    if (!district) throw new Error("District not found");
    return district;
  },

  async getByProvince(provinceId: string) {
    return District.find({
      provinceId,
      deleted: false,
    }).sort({ code: 1 });
  },

  async softDelete(id: string) {
    const district = await District.findById(id);
    if (!district) throw new Error("District not found");

    if (district.deleted) {
      throw new Error("District already deleted");
    }

    district.deleted = true;
    return district.save();
  },

  async restore(id: string) {
    const district = await District.findById(id);
    if (!district) throw new Error("District not found");

    if (!district.deleted) {
      throw new Error("District is not deleted");
    }

    district.deleted = false;
    return district.save();
  },

  async remove(id: string) {
    const district = await District.findById(id);
    if (!district) throw new Error("District not found");

    await district.deleteOne();
    return true;
  },
};
