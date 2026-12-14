import Membership from '#models/membership'
import { hasMany } from '@adonisjs/lucid/orm'
import { UserSchema } from '#database/schema'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { type AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'

/** A short-lived access token keeps a stolen one useful only briefly; the client renews it with the refresh token. */
export const ACCESS_TOKEN_TTL = '15 minutes'
export const REFRESH_TOKEN_TTL = '30 days'

export interface UserContacts {
  phone?: string
  telegram?: string
  whatsapp?: string
}

export interface UserSocialMedia {
  facebook?: string
  instagram?: string
  linkedin?: string
}

export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  static accessTokens = DbAccessTokensProvider.forModel(User, {
    expiresIn: ACCESS_TOKEN_TTL,
    prefix: 'oat_',
  })

  static refreshTokens = DbAccessTokensProvider.forModel(User, {
    table: 'auth_refresh_tokens',
    type: 'refresh_token',
    expiresIn: REFRESH_TOKEN_TTL,
    prefix: 'ort_',
  })

  declare currentAccessToken?: AccessToken
  declare contacts: UserContacts
  declare socialMedia: UserSocialMedia

  @hasMany(() => Membership)
  declare memberships: HasMany<typeof Membership>

  get fullName(): string {
    return [this.name, this.secondName].filter(Boolean).join(' ')
  }

  get initials() {
    const initials = this.secondName
      ? this.name.charAt(0) + this.secondName.charAt(0)
      : this.name.slice(0, 2)
    return initials.toUpperCase()
  }
}
