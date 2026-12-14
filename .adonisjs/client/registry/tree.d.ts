/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  auth: {
    newAccount: {
      store: typeof routes['auth.new_account.store']
    }
    accessTokens: {
      store: typeof routes['auth.access_tokens.store']
    }
    refreshTokens: {
      store: typeof routes['auth.refresh_tokens.store']
    }
  }
  profile: {
    profile: {
      show: typeof routes['profile.profile.show']
      update: typeof routes['profile.profile.update']
      destroy: typeof routes['profile.profile.destroy']
    }
    accessTokens: {
      destroy: typeof routes['profile.access_tokens.destroy']
    }
  }
  organizations: {
    index: typeof routes['organizations.index']
    store: typeof routes['organizations.store']
    show: typeof routes['organizations.show']
    update: typeof routes['organizations.update']
  }
  invitations: {
    accept: typeof routes['invitations.accept']
    index: typeof routes['invitations.index']
    store: typeof routes['invitations.store']
    destroy: typeof routes['invitations.destroy']
  }
  users: {
    index: typeof routes['users.index']
    show: typeof routes['users.show']
  }
  members: {
    index: typeof routes['members.index']
    update: typeof routes['members.update']
    destroy: typeof routes['members.destroy']
  }
  activityLogs: {
    index: typeof routes['activity_logs.index']
  }
  shipments: {
    shipments: {
      index: typeof routes['shipments.shipments.index']
      store: typeof routes['shipments.shipments.store']
      show: typeof routes['shipments.shipments.show']
      assign: typeof routes['shipments.shipments.assign']
      start: typeof routes['shipments.shipments.start']
      deliver: typeof routes['shipments.shipments.deliver']
    }
  }
}
