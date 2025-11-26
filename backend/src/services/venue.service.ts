import { Types } from "mongoose";
import type { CreateVenueDto, UpdateVenueDto } from "../dtos/venue.dto";
import { Venue, type IVenue } from "../models/venue.model";
import { Province } from "../models/province.model";
import { District } from "../models/district.model";
import { Ward } from "../models/ward.model";

export const VenueService = {
  async getAllFiltered(
    options: {
      page?: number;
      limit?: number;
      sortField?: string;
      sortOrder?: "asc" | "desc";
      status?: "active" | "deleted" | "all";
      province?: string;
      district?: string;
      ward?: string;
    } = {}
  ) {
    const {
      page = 1,
      limit = 20,
      sortField = "name",
      sortOrder = "asc",
      status = "all",
      province,
      district,
      ward,
    } = options;

    const filter: any = {};

    // status filter
    if (status === "active") filter.deleted = false;
    else if (status === "deleted") filter.deleted = true;

    if (province) filter.province = province;
    if (district) filter.district = district;
    if (ward) filter.ward = ward;

    const skip = (page - 1) * limit;
    const sort: any = { [sortField]: sortOrder === "desc" ? -1 : 1 };

    const [data, total] = await Promise.all([
      Venue.find(filter)
        .populate("province", "name")
        .populate("district", "name")
        .populate("ward", "name")
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Venue.countDocuments(filter),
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

  async getById(id: string) {
    const venue = await Venue.findById(id)
      .populate("province", "name")
      .populate("district", "name")
      .populate("ward", "name");

    if (!venue) throw new Error("Venue not found");
    return venue;
  },

  async create(data: CreateVenueDto) {
    const provinceId = new Types.ObjectId(data.province);
    const districtId = new Types.ObjectId(data.district);
    const wardId = new Types.ObjectId(data.ward);

    const provinceExists = await Province.exists({ _id: provinceId });
    if (!provinceExists) throw new Error("Province not found");

    const districtObj = await District.findOne({
      _id: districtId,
      provinceId: provinceId,
    });
    if (!districtObj)
      throw new Error("District does not belong to this province");

    const wardObj = await Ward.findOne({ _id: wardId, districtId: districtId });
    if (!wardObj) throw new Error("Ward does not belong to this district");

    const venue = new Venue({
      ...data,
      province: provinceId,
      district: districtId,
      ward: wardId,
    });

    return venue.save();
  },

  async update(id: string, data: Partial<UpdateVenueDto>) {
    const venue = await Venue.findById(id);
    if (!venue) throw new Error("Venue not found");

    const updateData: Partial<IVenue> = {};

    if (data.province) {
      const provinceId = new Types.ObjectId(data.province);
      const provinceExists = await Province.exists({ _id: provinceId });
      if (!provinceExists) throw new Error("Province not found");
      updateData.province = provinceId;

      if (data.district) {
        const districtId = new Types.ObjectId(data.district);
        const districtObj = await District.findOne({
          _id: districtId,
          provinceId: provinceId,
        });
        if (!districtObj)
          throw new Error("District does not belong to this province");
        updateData.district = districtId;

        if (data.ward) {
          const wardId = new Types.ObjectId(data.ward);
          const wardObj = await Ward.findOne({
            _id: wardId,
          provinceIdId: districtId,
          });
          if (!wardObj)
            throw new Error("Ward does not belong to this district");
          updateData.ward = wardId;
        }
      }
    }

    if (data.name) updateData.name = data.name;
    if (data.street) updateData.street = data.street;
    if (data.mapUrl !== undefined) updateData.mapUrl = data.mapUrl;
    if (data.coordinates) updateData.coordinates = data.coordinates;

    const updatedVenue = await Venue.findByIdAndUpdate(id, updateData, {
      new: true,
    })
      .populate("province", "name")
      .populate("district", "name")
      .populate("ward", "name");

    return updatedVenue!;
  },

  async softDelete(id: string) {
    const venue = await Venue.findById(id);
    if (!venue) throw new Error("Venue not found");

    if (venue.deleted) throw new Error("Venue already deleted");

    venue.deleted = true;
    return venue.save();
  },

  async restore(id: string) {
    const venue = await Venue.findById(id);
    if (!venue) throw new Error("Venue not found");

    if (!venue.deleted) throw new Error("Venue is not deleted");

    venue.deleted = false;
    return venue.save();
  },

  async remove(id: string) {
    const venue = await Venue.findById(id);
    if (!venue) throw new Error("Venue not found");

    await venue.deleteOne();
    return true;
  },
};
