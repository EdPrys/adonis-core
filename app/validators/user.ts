import vine from '@vinejs/vine'

/**
 * Shared rules for email and password.
 */
const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)

/**
 * Validator to use when performing self-signup
 */
export const signupValidator = vine.create({
  fullName: vine.string().nullable(),
  email: email().unique({ table: 'users', column: 'email' }),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

/**
 * Validator to use before validating user credentials
 * during login
 */
export const loginValidator = vine.create({
  email: email(),
  password: vine.string(),
})

/** Refresh tokens are long random strings; the bound only rejects garbage early. */
const refreshToken = () => vine.string().trim().maxLength(512)

/**
 * Validator to use when exchanging a refresh token for a new pair
 */
export const refreshValidator = vine.create({
  refreshToken: refreshToken(),
})

/**
 * Validator to use on logout: the device's refresh token, when the client has it
 */
export const logoutValidator = vine.create({
  refreshToken: refreshToken().optional(),
})
