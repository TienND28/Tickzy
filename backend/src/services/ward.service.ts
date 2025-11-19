import { Ward } from "../models/ward.model";

export const WardService = {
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
      Ward.find(filter)
        .populate({
          path: "districtId",
          select: "name code",
          populate: { path: "provinceId", select: "name code" },
        })
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Ward.countDocuments(filter),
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
    return Ward.find()
      .populate({
        path: "districtId",
        select: "name code",
        populate: { path: "provinceId", select: "name code" },
      })
      .sort({ code: 1 });
  },

  async getAllActive() {
    return Ward.find({ deleted: false })
      .populate({
        path: "districtId",
        select: "name code",
        populate: { path: "provinceId", select: "name code" },
      })
      .sort({ code: 1 });
  },

  async getAllDeleted() {
    return Ward.find({ deleted: true })
      .populate({
        path: "districtId",
        select: "name code",
        populate: { path: "provinceId", select: "name code" },
      })
      .sort({ code: 1 });
  },

  async getById(id: string) {
    const ward = await Ward.findById(id).populate({
      path: "districtId",
      select: "name code",
      populate: { path: "provinceId", select: "name code" },
    });

    if (!ward) throw new Error("Ward not found");
    return ward;
  },

  async getByDistrict(districtId: string) {
    return Ward.find({ districtId, deleted: false }).sort({ code: 1 });
  },

  async softDelete(id: string) {
    const ward = await Ward.findById(id);
    if (!ward) throw new Error("Ward not found");

    if (ward.deleted) throw new Error("Ward already deleted");

    ward.deleted = true;
    return ward.save();
  },

  async restore(id: string) {
    const ward = await Ward.findById(id);
    if (!ward) throw new Error("Ward not found");

    if (!ward.deleted) throw new Error("Ward is not deleted");

    ward.deleted = false;
    return ward.save();
  },

  async remove(id: string) {
    const ward = await Ward.findById(id);
    if (!ward) throw new Error("Ward not found");

    await ward.deleteOne();
    return true;
  },
};
