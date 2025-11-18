import mongoose from "mongoose";
import {ENV} from "./env";

export const connectDB = async() => {
    try {
        const {MONGO_URI} = ENV;
        if(!MONGO_URI) throw new Error("MONGO_URI is not set");

        const conn = await mongoose.connect(MONGO_URI);
        console.log("MONGO CONNECTED:", conn.connection.host);
    } catch (error: any) {
        console.error("Error connection to MONGODB:", error.message || error);
        process.exit(1);
    }
}