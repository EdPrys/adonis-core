import User from '#models/user'
import type { Role } from '#config/access'
import Membership from '#models/membership'
import Organization from '#models/organization'

export const createUser = (email: string) =>
  User.create({ name: 'Test', secondName: 'User', email, password: 'secret-pass-1' })

export async function createMember(organization: Organization, role: Role, email: string) {
  const user = await createUser(email)
  const membership = await Membership.create({
    organizationId: organization.id,
    userId: user.id,
    role,
  })
  return { user, membership }
}

export async function createOrganization(name: string) {
  const organization = await Organization.create({ name })
  const owner = await createMember(organization, 'owner', `owner@${name.toLowerCase()}.test`)
  return { organization, owner }
}

/** The typed test client cannot infer a response for URLs built at runtime, so the type is dropped here. */
export const dataOf = (response: { body(): unknown }) => (response.body() as { data: any }).data
