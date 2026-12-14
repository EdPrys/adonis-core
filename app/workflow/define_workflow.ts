import type { Permission } from '#config/access'

export interface Transition<State extends string = string> {
  from: State | readonly State[]
  to: State
  permission: Permission
  /** Model fields that must be filled by the time of the transition, e.g. ['proofPhoto'] */
  requires?: readonly string[]
}

export interface Workflow<State extends string = string, Name extends string = string> {
  /** Goes to activity_logs.subject_type, e.g. 'shipment' */
  subject: string
  initial: State
  states: readonly State[]
  transitions: Record<Name, Transition<State>>
}

/**
 * Only describes the process. The states are checked by the compiler: a typo in "from" or "to" does not build.
 *
 *   export const shipmentWorkflow = defineWorkflow({
 *     subject: 'shipment',
 *     states: ['draft', 'assigned', 'delivered'],
 *     initial: 'draft',
 *     transitions: {
 *       assign: { from: 'draft', to: 'assigned', permission: 'shipments.assign' },
 *     },
 *   })
 */
export function defineWorkflow<const State extends string, Name extends string>(config: {
  subject: string
  states: readonly State[]
  initial: NoInfer<State>
  transitions: Record<Name, Transition<NoInfer<State>>>
}): Workflow<State, Name> {
  return config
}
