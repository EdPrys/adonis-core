import { inject } from '@adonisjs/core'
import type Membership from '#models/membership'
import { Exception } from '@adonisjs/core/exceptions'
import ActivityService from '#services/activity_service'
import type { LucidRow } from '@adonisjs/lucid/types/model'
import type { Transition, Workflow } from '#workflow/define_workflow'

/** Any model with these three columns can be driven by a workflow. */
export interface WorkflowSubject extends LucidRow {
  id: number
  organizationId: number
  status: string
}

@inject()
export default class WorkflowEngine {
  constructor(private activity: ActivityService) {}

  /** Names of the transitions this member can run now. The client draws its buttons from this list. */
  available<Name extends string>(
    workflow: Workflow<string, Name>,
    subject: WorkflowSubject,
    actor: Membership
  ): Name[] {
    if (subject.organizationId !== actor.organizationId) return []
    return (Object.keys(workflow.transitions) as Name[]).filter((name) => {
      const transition = workflow.transitions[name]
      return this.startsFrom(transition, subject.status) && actor.can(transition.permission)
    })
  }

  /**
   * The only place that changes a status: locks the row, checks the rules and saves the change together with its
   * history. `data` is extra fields to save in the same step.
   */
  async apply<Subject extends WorkflowSubject, Name extends string>(
    workflow: Workflow<string, Name>,
    subject: Subject,
    name: NoInfer<Name>,
    actor: Membership,
    data: Record<string, unknown> = {}
  ): Promise<Subject> {
    const transition = workflow.transitions[name]

    return subject.lockForUpdate(async (row) => {
      this.check(transition, name, row, actor)

      row.merge({ ...data, status: transition.to } as never)
      this.checkRequired(transition, row)

      const changes = this.activity.diff(row)
      await row.save()
      await this.activity.record(row.$trx!, {
        organizationId: row.organizationId,
        actorId: actor.userId,
        subjectType: workflow.subject,
        subjectId: row.id,
        action: name,
        changes,
      })
      return row
    })
  }

  private startsFrom(transition: Transition, status: string): boolean {
    return [transition.from].flat().includes(status)
  }

  private check(transition: Transition, name: string, row: WorkflowSubject, actor: Membership) {
    if (row.organizationId !== actor.organizationId || !actor.can(transition.permission)) {
      throw new Exception('You do not have permission for this action', {
        status: 403,
        code: 'E_FORBIDDEN',
      })
    }
    if (!this.startsFrom(transition, row.status)) {
      throw new Exception(`Cannot run "${name}" from status "${row.status}"`, {
        status: 409,
        code: 'E_INVALID_TRANSITION',
      })
    }
  }

  private checkRequired(transition: Transition, row: WorkflowSubject) {
    const missing = (transition.requires ?? []).filter((field) => {
      const value = row.$attributes[field]
      return value === null || value === undefined || value === ''
    })
    if (missing.length > 0) {
      throw new Exception(`Required fields are empty: ${missing.join(', ')}`, {
        status: 422,
        code: 'E_TRANSITION_REQUIREMENTS',
      })
    }
  }
}
