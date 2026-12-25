import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/Users.js";
import dotenv from "dotenv";
import dns from "node:dns";

dotenv.config();
dns.setServers(["8.8.8.8", "8.8.4.4"]);


const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const existingAdmin = await User.findOne({
            email: "peter@gmail.com"
        });

        if (existingAdmin) {
            console.log("Admin already exists");
            return;
        }

        const hashedPassword = await bcrypt.hash("spiderman123", 10);

        await User.create({
            name: "Peter Parker",
            email: "peter@gmail.com",
            password: hashedPassword,
            role: "admin"
        });

        console.log("Peter's admin account created!");

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();