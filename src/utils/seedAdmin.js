import bcrypt from "bcryptjs";
import { User } from "../models/User.js";

export async function seedAdmin() {
  console.log("Creating admin")
  try {
    const email = "admin@acquisition-navigator.com";
    const adminExists = await User.exists({ email });
    if (!adminExists) {
      const password = "adminpassword123";

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      await User.create({
        email,
        passwordHash,
        role: "admin",
        profile: {
          fullName: "System Admin",
        }
      });
      console.log(`✅ Admin account created successfully! Email: ${email} | Password: ${password}`);
    }
  } catch (error) {
    console.error("❌ Failed to seed admin account:", error);
  }
}
