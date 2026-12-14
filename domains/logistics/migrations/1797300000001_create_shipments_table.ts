import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'shipments'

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
        .integer('driver_id')
        .nullable()
        .unsigned()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.string('status', 30).notNullable()
      table.string('pickup_address', 255).notNullable()
      table.string('delivery_address', 255).notNullable()
      table.string('received_by', 120).nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.index(['organization_id', 'id'])
      table.index(['organization_id', 'driver_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
