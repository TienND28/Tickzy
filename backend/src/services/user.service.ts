import { User } from "../models/user.model";
import type { IUser } from "../models/user.model";

export interface GoogleUserData {
  sub: string; // Google ID
  email: string;
  name: string;
  picture?: string;
}

export async function findOrCreateGoogleUser(googleData: GoogleUserData): Promise<IUser> {
  try {
    // 1. Tìm user theo googleId hoặc email
    let user = await User.findOne({
      $or: [
        { googleId: googleData.sub },
        { email: googleData.email }
      ]
    });

    if (user) {
      // 2. Nếu user đã tồn tại, update thông tin từ Google
      user.fullName = googleData.name;
      user.avatar = googleData.picture;
      
      // Nếu user chưa có googleId (đăng ký bằng email/password trước đó)
      if (!user.googleId) {
        user.googleId = googleData.sub;
      }
      
      await user.save();
      console.log('Updated existing user:', user.email);
    } else {
      // 3. Nếu chưa có user, tạo mới
      user = new User({
        email: googleData.email,
        fullName: googleData.name,
        googleId: googleData.sub,
        avatar: googleData.picture,
        role: 'attendee', // Default role for Google users
        // password không cần vì đăng nhập bằng Google
      });
      
      await user.save();
      console.log('Created new Google user:', user.email);
    }

    return user;
  } catch (error) {
    console.error('Error in findOrCreateGoogleUser:', error);
    throw error;
  }
}

export async function findUserByGoogleId(googleId: string): Promise<IUser | null> {
  try {
    return await User.findOne({ googleId });
  } catch (error) {
    console.error('Error finding user by Google ID:', error);
    throw error;
  }
}

export async function findUserByEmail(email: string): Promise<IUser | null> {
  try {
    return await User.findOne({ email });
  } catch (error) {
    console.error('Error finding user by email:', error);
    throw error;
  }
}