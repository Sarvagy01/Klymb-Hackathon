import { asyncHandler } from "../utils/asyncHandler.js";
import {
  changeOwnPassword,
  loginUser,
  registerPatient,
  updateOwnProfile,
} from "../services/authService.js";

export const register = asyncHandler(async (req, res) => {
  const result = await registerPatient(req.body, req.ip);
  res.status(201).json({
    success: true,
    message: "Account created successfully.",
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body, req.ip);
  res.status(200).json({
    success: true,
    message: "Logged in successfully.",
    data: result,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: {
        id: req.user.id,
        fullName: req.user.fullName,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        profile: req.user.profile,
      },
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateOwnProfile(req.user, req.body);
  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: { user },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  await changeOwnPassword(
    req.user.id,
    req.body.currentPassword,
    req.body.newPassword,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: "Password updated successfully.",
  });
});
