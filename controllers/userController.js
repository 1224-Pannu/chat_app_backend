import { generateToken } from "../lib/utils.js";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import cloudinary from "../lib/cloudinary.js";

// SIGNUP a new user
export const signup = async (req, res) => {
  const { fullName, email, password, bio } = req.body;

  try {
    console.log("Signup Request Received:", req.body);

    if (!fullName || !email || !password || !bio) {
      return res
        .status(400)
        .json({ success: false, message: "Missing details" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(409)
        .json({ success: false, message: "Account already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      fullName,
      email,
      password: hashedPassword,
      bio,
    });

    const token = generateToken(newUser._id);
    console.log("Signup Successful:", newUser);

    res.status(201).json({
      success: true,
      token,
      userData: {
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        bio: newUser.bio,
        profilePic: newUser.profilePic,
      },
      message: "Account created successfully",
    });
  } catch (error) {
    console.error("Signup Error:", error.message);
    res
      .status(500)
      .json({ success: false, message: "Server error during signup" });
  }
};

// LOGIN a user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("Login Request Received:", req.body);

    const userData = await User.findOne({ email });
    if (!userData) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, userData.password);
    if (!isPasswordCorrect) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const token = generateToken(userData._id);
    console.log("Login Successful:", userData.email);

    res.status(200).json({
      success: true,
      token,
      userData: {
        _id: userData._id,
        fullName: userData.fullName,
        email: userData.email,
        bio: userData.bio,
        profilePic: userData.profilePic,
      },
      message: "Login successful",
    });
  } catch (error) {
    console.error("Login Error:", error.message);
    res
      .status(500)
      .json({ success: false, message: "Server error during login" });
  }
};

// CHECK if user is authenticated
export const checkAuth = (req, res) => {
  try {
    // Guard: if middleware didn't attach req.user, return 401
    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: "Not authenticated" });
    }

    console.log("Auth Check Request:", req.user);
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (err) {
    console.error("Auth Check Error:", err.message);
    res
      .status(500)
      .json({ success: false, message: "Authentication check failed" });
  }
};

// UPDATE user profile
export const updateProfile = async (req, res) => {
  try {
    const { profilePic, bio, fullName } = req.body;

    // Guard: ensure req.user exists before reading _id
    if (!req.user || !req.user._id) {
      return res
        .status(401)
        .json({ success: false, message: "Not authenticated" });
    }

    const userId = req.user._id;

    console.log("Update Profile Request:", req.body);

    let updateData = { bio, fullName };

    if (profilePic) {
      const upload = await cloudinary.uploader.upload(profilePic, {
        folder: "chat-app/profilePics",
      });
      updateData.profilePic = upload.secure_url;
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    }).select("-password");

    console.log("Profile Updated:", updatedUser);

    res.status(200).json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("Update Profile Error:", error.message);
    res.status(500).json({ success: false, message: "Profile update failed" });
  }
};
