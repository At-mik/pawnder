import asyncHandler from '../middleware/asyncHandler.js';
import authService from '../services/authService.js';

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json(result);
});

const socialLogin = asyncHandler(async (req, res) => {
  const result = await authService.socialLogin(req.body);
  res.status(200).json(result);
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  res.status(200).json({ user });
});

export default {
  register,
  login,
  socialLogin,
  me,
};
