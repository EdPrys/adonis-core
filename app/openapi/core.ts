import {
  acceptInvitationValidator,
  activityListValidator,
  invitationValidator,
  memberRoleValidator,
  organizationValidator,
} from '#validators/organization'
import {
  listUsersValidator,
  loginValidator,
  logoutValidator,
  refreshValidator,
  signupValidator,
  updateUserValidator,
} from '#validators/user'
import {
  arrayOf,
  data,
  dateTime,
  integer,
  nullable,
  object,
  page,
  ref,
  string,
  transformed,
  type ApiDocs,
  type Schema,
} from '#openapi/define'
import { roleNames } from '#config/access'
import type UserTransformer from '#transformers/user_transformer'
import type InvitationTransformer from '#transformers/invitation_transformer'
import type MembershipTransformer from '#transformers/membership_transformer'
import type ActivityLogTransformer from '#transformers/activity_log_transformer'
import type OrganizationTransformer from '#transformers/organization_transformer'

const profile = signupValidator.toJSONSchema().properties as Record<string, Schema>
const person = object({ id: integer, fullName: string, email: string })

export const coreDocs: ApiDocs = {
  schemas: {
    Role: { type: 'string', enum: roleNames },
    User: transformed<UserTransformer>({
      id: integer,
      name: string,
      secondName: nullable(string),
      email: string,
      contacts: profile.contacts,
      socialMedia: profile.socialMedia,
      createdAt: dateTime,
      updatedAt: nullable(dateTime),
      initials: string,
    }),
    Session: object({
      user: ref('User'),
      accessToken: string,
      accessTokenExpiresAt: nullable(dateTime),
      refreshToken: string,
      refreshTokenExpiresAt: nullable(dateTime),
    }),
    Organization: transformed<OrganizationTransformer>({
      id: integer,
      name: string,
      createdAt: dateTime,
      myRole: ref('Role'),
    }),
    Member: transformed<MembershipTransformer>({
      id: integer,
      role: ref('Role'),
      createdAt: dateTime,
      user: person,
    }),
    Invitation: transformed<InvitationTransformer>({
      id: integer,
      email: string,
      role: ref('Role'),
      expiresAt: dateTime,
      createdAt: dateTime,
    }),
    ActivityLog: transformed<ActivityLogTransformer>({
      id: integer,
      action: string,
      subjectType: string,
      subjectId: integer,
      changes: {
        type: 'object',
        additionalProperties: object({ from: {}, to: {} }),
        example: { name: { from: 'Old name', to: 'New name' } },
      },
      createdAt: dateTime,
      actor: nullable(person),
    }),
    PaginationMeta: object({
      total: integer,
      perPage: integer,
      currentPage: integer,
      pageName: string,
      lastPage: integer,
      firstPage: integer,
      firstPageUrl: string,
      lastPageUrl: string,
      nextPageUrl: nullable(string),
      previousPageUrl: nullable(string),
    }),
  },

  operations: {
    'auth.new_account.store': {
      tag: 'Auth',
      summary: 'Sign up',
      body: signupValidator,
      status: 201,
      response: data(ref('Session')),
    },
    'auth.access_tokens.store': {
      tag: 'Auth',
      summary: 'Log in',
      body: loginValidator,
      response: data(ref('Session')),
      errors: { 400: 'Wrong email or password' },
    },
    'auth.refresh_tokens.store': {
      tag: 'Auth',
      summary: 'Exchange a refresh token for a new pair',
      description: 'A refresh token works once: save the new one from the response.',
      body: refreshValidator,
      response: data(ref('Session')),
      errors: { 401: 'The refresh token is invalid, expired or already used' },
    },
    'profile.access_tokens.destroy': {
      tag: 'Auth',
      summary: 'Log out on this device',
      description: 'Send the refresh token too, otherwise it stays valid until it expires.',
      body: logoutValidator,
      response: object({ message: string }),
    },

    'profile.profile.show': {
      tag: 'Profile',
      summary: 'Get your own profile',
      response: data(ref('User')),
    },
    'profile.profile.update': {
      tag: 'Profile',
      summary: 'Edit your own profile',
      description:
        'Only the sent fields change. `contacts` and `socialMedia` are replaced as a whole.',
      body: updateUserValidator,
      response: data(ref('User')),
    },
    'profile.profile.destroy': {
      tag: 'Profile',
      summary: 'Delete your own account',
      status: 204,
      errors: { 409: 'You are the last owner of an organization' },
    },

    'organizations.index': {
      tag: 'Organizations',
      summary: 'List your organizations',
      response: data(arrayOf(ref('Organization'))),
    },
    'organizations.store': {
      tag: 'Organizations',
      summary: 'Create an organization',
      description: 'You become its owner.',
      body: organizationValidator,
      status: 201,
      response: data(ref('Organization')),
    },
    'organizations.show': {
      tag: 'Organizations',
      summary: 'Get an organization',
      response: data(ref('Organization')),
    },
    'organizations.update': {
      tag: 'Organizations',
      summary: 'Rename an organization',
      body: organizationValidator,
      response: data(ref('Organization')),
    },

    'users.index': {
      tag: 'Users',
      summary: 'List users of an organization',
      description: '`search` looks in the name, second name and email.',
      query: listUsersValidator,
      response: page(ref('User')),
    },
    'users.show': {
      tag: 'Users',
      summary: 'Get a user of an organization',
      response: data(ref('User')),
    },

    'members.index': {
      tag: 'Members',
      summary: 'List members and their roles',
      response: data(arrayOf(ref('Member'))),
    },
    'members.update': {
      tag: 'Members',
      summary: 'Change the role of a member',
      description: '`id` is the id of the membership, not of the user.',
      body: memberRoleValidator,
      response: data(ref('Member')),
      errors: {
        403: 'The old or the new role is stronger than yours',
        409: 'This is the last owner',
      },
    },
    'members.destroy': {
      tag: 'Members',
      summary: 'Remove a member',
      description: '`id` is the id of the membership, not of the user.',
      status: 204,
      errors: {
        403: 'The role of the member is stronger than yours',
        409: 'This is the last owner',
      },
    },

    'invitations.index': {
      tag: 'Invitations',
      summary: 'List invitations that are not accepted yet',
      response: data(arrayOf(ref('Invitation'))),
    },
    'invitations.store': {
      tag: 'Invitations',
      summary: 'Invite a person by email',
      description:
        'The token is shown only once and no email is sent: pass the token on yourself. ' +
        'Inviting the same email again replaces the previous invitation.',
      body: invitationValidator,
      status: 201,
      response: data(object({ invitation: ref('Invitation'), token: string })),
      errors: { 403: 'The role is stronger than yours', 409: 'This user is already a member' },
    },
    'invitations.destroy': {
      tag: 'Invitations',
      summary: 'Revoke an invitation',
      status: 204,
    },
    'invitations.accept': {
      tag: 'Invitations',
      summary: 'Accept an invitation',
      description: 'The email of your account must be the invited one.',
      body: acceptInvitationValidator,
      response: data(ref('Organization')),
      errors: { 404: 'The invitation is unknown, expired, used or for another email' },
    },

    'activity_logs.index': {
      tag: 'Activity',
      summary: 'History of changes, the newest first',
      query: activityListValidator,
      response: page(ref('ActivityLog')),
    },
  },
}
