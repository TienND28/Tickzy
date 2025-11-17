import mongoose from "mongoose";
import axios from "axios";
import { Province } from "../../models/province.model";
import { District } from "../../models/district.model";
import { Ward } from "../../models/ward.model";
import { ENV } from "../../configs/env";

const API_URL = "https://provinces.open-api.vn/api/?depth=3";

async function importAllLocations() {
  try {
    console.log("🔗 Connecting to MongoDB...");
    await mongoose.connect(ENV.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    console.log("📥 Fetching data from API...");
    const response = await axios.get<any[]>(API_URL);
    const provincesData = response.data;

    console.log(`📊 Found ${provincesData.length} provinces.`);

    for (const prov of provincesData) {
      // ──────────────── 1. Province ────────────────
      const provinceDoc = await Province.findOneAndUpdate(
        { code: prov.code },
        {
          $set: {
            code: prov.code,
            name: prov.name,
            deleted: false,
          },
        },
        { upsert: true, new: true }
      );

      // ──────────────── 2. Districts ────────────────
      for (const dist of prov.districts || []) {
        const districtDoc = await District.findOneAndUpdate(
          { code: dist.code },
          {
            $set: {
              code: dist.code,
              name: dist.name,
              provinceId: provinceDoc._id,
              deleted: false,
            },
          },
          { upsert: true, new: true }
        );

        // ──────────────── 3. Wards ────────────────
        for (const ward of dist.wards || []) {
          await Ward.updateOne(
            { code: ward.code },
            {
              $set: {
                code: ward.code,
                name: ward.name,
                districtId: districtDoc._id,
                deleted: false,
              },
            },
            { upsert: true }
          );
        }
      }

      console.log(`✅ Imported: ${prov.name}`);
    }

    console.log("🎉 All provinces, districts, and wards imported successfully!");
  } catch (error) {
    console.error("❌ Error importing locations:", error);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");
  }
}

importAllLocations();
