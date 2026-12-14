import vine from '@vinejs/vine'
import { roleNames } from '#config/access'

export const organizationValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(120),
})

export const memberRoleValidator = vine.create({
  role: vine.enum(roleNames),
})

export const invitationValidator = vine.create({
  email: vine.string().trim().email().maxLength(254),
  role: vine.enum(roleNames),
})

export const acceptInvitationValidator = vine.create({
  token: vine.string().trim().maxLength(128),
})

export const activityListValidator = vine.create({
  page: vine.number().withoutDecimals().min(1).max(10_000).optional(),
  perPage: vine.number().withoutDecimals().min(1).max(100).optional(),
  subjectType: vine.string().maxLength(50).optional(),
  subjectId: vine.number().withoutDecimals().min(1).max(2_147_483_647).optional(),
})
