import User from '#models/user'
import { Secret } from '@adonisjs/core/helpers'

export interface TokenPair {
  accessToken: string
  accessTokenExpiresAt: Date | null
  refreshToken: string
  refreshTokenExpiresAt: Date | null
}

export default class AuthTokensService {
  async issue(user: User): Promise<TokenPair> {
    const access = await User.accessTokens.create(user)
    const refresh = await User.refreshTokens.create(user)
    return {
      accessToken: access.value!.release(),
      accessTokenExpiresAt: access.expiresAt,
      refreshToken: refresh.value!.release(),
      refreshTokenExpiresAt: refresh.expiresAt,
    }
  }

  /**
   * Rotation: the used refresh token is deleted, and only the request whose delete removed the row gets a new pair —
   * two parallel refreshes with one token cannot both succeed. Null — invalid, expired or already used.
   */
  async refresh(refreshToken: string): Promise<{ user: User; tokens: TokenPair } | null> {
    const token = await User.refreshTokens.verify(new Secret(refreshToken))
    if (!token) return null

    const user = await User.find(token.tokenableId)
    if (!user) return null

    const deleted = await User.refreshTokens.delete(user, token.identifier)
    if (deleted === 0) return null

    return { user, tokens: await this.issue(user) }
  }

  /** Ends this device's session: its access token and, when given and it is the user's, its refresh token. */
  async revoke(user: User, refreshToken?: string): Promise<void> {
    if (user.currentAccessToken) {
      await User.accessTokens.delete(user, user.currentAccessToken.identifier)
    }
    if (!refreshToken) return

    const token = await User.refreshTokens.verify(new Secret(refreshToken))
    if (token && String(token.tokenableId) === String(user.id)) {
      await User.refreshTokens.delete(user, token.identifier)
    }
  }
}
