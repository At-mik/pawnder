import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import authRepository from '../repositories/authRepository.js';
import guardianRepository from '../repositories/guardianRepository.js';
import guardianService from './guardianService.js';

const buildError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const signToken = (user) =>
  jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

const SOCIAL_PROVIDER_COLUMN = {
  google: 'google_id',
  facebook: 'facebook_id',
};

const buildSessionUser = (user, guardian) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  created_at: user.created_at,
  guardian,
});

const buildAuthResponse = (user, guardian, token) => ({
  token,
  guardian,
  user: buildSessionUser(user, guardian),
});

const register = async ({ name, email, password }) => {
  if (!name || !email || !password) {
    throw buildError(400, 'Name, email, and password are required.');
  }

  const existingUser = await authRepository.findUserByEmail(email);
  if (existingUser) {
    throw buildError(409, 'Email is already in use.');
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await authRepository.createUser({
    name: name.trim(),
    email: email.trim(),
    password: hashedPassword,
  });

  const guardian = await guardianRepository.createGuardianForUser({
    userId: user.id,
    name: name.trim(),
    email: email.trim(),
    verifiedStatus: false,
  });

  const token = signToken(user);
  const normalizedGuardian = guardianService.normalizeGuardian(guardian);

  return buildAuthResponse(user, normalizedGuardian, token);
};

const login = async ({ email, password }) => {
  if (!email || !password) {
    throw buildError(400, 'Email and password are required.');
  }

  const user = await authRepository.findUserByEmail(email);
  if (!user) {
    throw buildError(401, 'Invalid credentials.');
  }

  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    throw buildError(401, 'Invalid credentials.');
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
  };

  const guardian = await guardianRepository.getGuardianByUserId(user.id);

  const token = signToken(safeUser);
  const normalizedGuardian = guardianService.normalizeGuardian(guardian);

  return buildAuthResponse(safeUser, normalizedGuardian, token);
};

const getCurrentUser = async (userId) => {
  const user = await authRepository.findUserById(userId);

  if (!user) {
    throw buildError(404, 'User not found.');
  }

  const guardian = await guardianRepository.getGuardianByUserId(user.id);

  return {
    ...user,
    guardian: guardianService.normalizeGuardian(guardian),
  };
};

const verifyGoogleToken = async (idToken) => {
  const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
  let response;

  try {
    response = await fetch(url);
  } catch (error) {
    throw buildError(502, 'Google authentication service unavailable.');
  }

  if (!response.ok) {
    throw buildError(401, 'Google authentication failed.');
  }

  const data = await response.json();

  if (!data?.sub) {
    throw buildError(401, 'Google authentication failed.');
  }

  return {
    providerId: data.sub,
    name: data.name || null,
    email: data.email || null,
    profilePhoto: data.picture || null,
  };
};

const verifyFacebookToken = async (accessToken) => {
  const url = `https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${encodeURIComponent(accessToken)}`;
  let response;

  try {
    response = await fetch(url);
  } catch (error) {
    throw buildError(502, 'Facebook authentication service unavailable.');
  }

  if (!response.ok) {
    throw buildError(401, 'Facebook authentication failed.');
  }

  const data = await response.json();

  if (!data?.id) {
    throw buildError(401, 'Facebook authentication failed.');
  }

  return {
    providerId: data.id,
    name: data.name || null,
    email: data.email || null,
    profilePhoto: data.picture?.data?.url || null,
  };
};

const verifySocialIdentity = async ({
  provider,
  token,
  fallbackName,
  fallbackEmail,
  fallbackPhoto,
}) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const allowMockSocial = !isProduction && process.env.ALLOW_MOCK_SOCIAL_LOGIN !== 'false';

  if (allowMockSocial && token?.startsWith('mock_')) {
    return {
      providerId: token,
      name: fallbackName || `${provider} guardian`,
      email: fallbackEmail || null,
      profilePhoto: fallbackPhoto || null,
    };
  }

  if (!token) {
    throw buildError(400, 'provider token is required.');
  }

  if (provider === 'google') {
    return verifyGoogleToken(token);
  }

  if (provider === 'facebook') {
    return verifyFacebookToken(token);
  }

  throw buildError(400, 'provider must be google or facebook.');
};

const socialLogin = async ({
  provider,
  providerToken,
  name,
  email,
  profilePhoto,
}) => {
  const normalizedProvider = String(provider || '').trim().toLowerCase();
  const socialColumn = SOCIAL_PROVIDER_COLUMN[normalizedProvider];

  if (!socialColumn) {
    throw buildError(400, 'provider must be google or facebook.');
  }

  const verifiedIdentity = await verifySocialIdentity({
    provider: normalizedProvider,
    token: providerToken ? String(providerToken).trim() : '',
    fallbackName: name ? String(name).trim() : null,
    fallbackEmail: email ? String(email).trim().toLowerCase() : null,
    fallbackPhoto: profilePhoto ? String(profilePhoto).trim() : null,
  });

  const socialValue = verifiedIdentity.providerId;

  const normalizedEmail = verifiedIdentity.email || (email ? String(email).trim().toLowerCase() : null);
  const normalizedName = verifiedIdentity.name || (name ? String(name).trim() : `${normalizedProvider} guardian`);
  const normalizedProfilePhoto = verifiedIdentity.profilePhoto || (profilePhoto ? String(profilePhoto).trim() : null);

  let guardianBySocial = await guardianRepository.getGuardianBySocialId({
    provider: normalizedProvider,
    socialId: socialValue,
  });

  let user = null;

  if (guardianBySocial) {
    user = {
      id: guardianBySocial.user_id,
      name: guardianBySocial.user_name,
      email: guardianBySocial.user_email,
      created_at: guardianBySocial.user_created_at,
    };
  } else {
    user = await authRepository.findUserByEmail(normalizedEmail);

    if (!user) {
      if (!normalizedEmail) {
        throw buildError(400, 'email is required for first-time social login.');
      }

      const generatedPassword = await bcrypt.hash(
        `${normalizedProvider}:${socialValue}:${Date.now()}`,
        10,
      );

      user = await authRepository.createUser({
        name: normalizedName,
        email: normalizedEmail,
        password: generatedPassword,
      });
    } else if (normalizedName || normalizedEmail) {
      user = await authRepository.updateUserById({
        userId: user.id,
        fields: {
          name: normalizedName || user.name,
          email: normalizedEmail || user.email,
        },
      });
    }
  }

  const socialFields = {
    [socialColumn]: socialValue,
  };

  const guardian = await guardianRepository.upsertGuardianForUser({
    userId: user.id,
    name: normalizedName || user.name,
    email: normalizedEmail || user.email,
    profilePhoto: normalizedProfilePhoto,
    googleId: socialFields.google_id || null,
    facebookId: socialFields.facebook_id || null,
    verifiedStatus: false,
  });

  const token = signToken(user);
  const normalizedGuardian = guardianService.normalizeGuardian(guardian);

  return buildAuthResponse(user, normalizedGuardian, token);
};

export default {
  register,
  login,
  getCurrentUser,
  socialLogin,
};
