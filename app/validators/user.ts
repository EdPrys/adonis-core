import vine from '@vinejs/vine'

/**
 * Shared rules for email and password.
 */
const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)

const name = () => vine.string().trim().minLength(1).maxLength(100)
const phone = () =>
  vine
    .string()
    .trim()
    .regex(/^\+\d{8,15}$/)
const telegram = () =>
  vine
    .string()
    .trim()
    .regex(/^@\w{5,32}$/)
/** Only http(s): these links are shown to colleagues, so "javascript:" must not get through. */
const link = () =>
  vine
    .string()
    .trim()
    .url({ protocols: ['http', 'https'], require_protocol: true })
    .maxLength(255)

/** Optional profile fields, shared by signup and update. */
const profile = () => ({
  secondName: name().nullable().optional(),
  contacts: vine
    .object({
      phone: phone().optional(),
      telegram: telegram().optional(),
      whatsapp: phone().optional(),
    })
    .optional(),
  socialMedia: vine
    .object({
      facebook: link().optional(),
      instagram: link().optional(),
      linkedin: link().optional(),
    })
    .optional(),
})

/**
 * Validator to use when performing self-signup
 */
export const signupValidator = vine.create({
  name: name(),
  ...profile(),
  email: email().unique({ table: 'users', column: 'email' }),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

/**
 * Validator to use when a user edits their own profile. Only the sent fields change;
 * contacts and socialMedia are replaced as a whole.
 */
export const updateUserValidator = vine.withMetaData<{ userId: number }>().create({
  name: name().optional(),
  email: email()
    .unique({
      table: 'users',
      column: 'email',
      filter: (query, _value, field) => {
        query.whereNot('id', field.meta.userId)
      },
    })
    .optional(),
  ...profile(),
})

export const listUsersValidator = vine.create({
  page: vine.number().withoutDecimals().min(1).max(10_000).optional(),
  perPage: vine.number().withoutDecimals().min(1).max(100).optional(),
  search: vine.string().trim().minLength(1).maxLength(100).optional(),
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
