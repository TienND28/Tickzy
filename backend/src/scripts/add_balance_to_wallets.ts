import { connectDB } from "../configs/db";
import { Wallet } from "../models/wallet.model";
import mongoose from "mongoose";

const addBalanceToAllWallets = async () => {
    try {
        await connectDB();
        console.log("Connected to database.");

        const wallets = await Wallet.find();
        console.log(`Found ${wallets.length} wallets.`);

        let updatedCount = 0;
        for (const wallet of wallets) {
            wallet.balance += 20000000;
            await wallet.save();
            updatedCount++;
        }

        console.log(`Successfully added 1,000,000 to ${updatedCount} wallets.`);
    } catch (error) {
        console.error("Error updating wallets:", error);
    } finally {
        await mongoose.disconnect();
        console.log("Disconnected from database.");
        process.exit(0);
    }
};

addBalanceToAllWallets();
