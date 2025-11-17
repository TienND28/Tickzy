export function sanitizeUser(user: any) {
  if (!user) return null;

  // Mongoose document → plain object
  const { password, googleId, __v, ...safeUser } = user.toObject ? user.toObject() : user;

  return safeUser;
}
