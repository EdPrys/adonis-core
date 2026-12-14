import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Who did what to which record. Rows are only ever inserted, in the same transaction as the change itself.
 */
export default class extends BaseSchema {
  protected tableName = 'activity_logs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('organization_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('organizations')
        .onDelete('CASCADE')
      table
        .integer('actor_id')
        .nullable()
        .unsigned()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.string('subject_type', 50).notNullable()
      table.integer('subject_id').notNullable().unsigned()
      table.string('action', 100).notNullable()
      table.jsonb('changes').notNullable().defaultTo('{}')
      table.timestamp('created_at').notNullable()

      table.index(['organization_id', 'id'])
      table.index(['organization_id', 'subject_type', 'subject_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
