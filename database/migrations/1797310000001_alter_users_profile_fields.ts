import { BaseSchema } from '@adonisjs/lucid/schema'

/** full_name is split into name and second_name; contacts and social media are added. */
export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('name', 100).nullable()
      table.string('second_name', 100).nullable()
      table.jsonb('contacts').notNullable().defaultTo('{}')
      table.jsonb('social_media').notNullable().defaultTo('{}')
    })

    /** "Ivan Petrenko" -> "Ivan" + "Petrenko". Users without a name get the first part of their email. */
    this.schema.raw(`
      UPDATE users SET
        name = left(coalesce(nullif(split_part(trim(full_name), ' ', 1), ''), split_part(email, '@', 1)), 100),
        second_name = left(nullif(trim(substr(trim(full_name), length(split_part(trim(full_name), ' ', 1)) + 1)), ''), 100)
    `)

    this.schema.alterTable(this.tableName, (table) => {
      table.dropNullable('name')
      table.dropColumn('full_name')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('full_name').nullable()
    })
    this.schema.raw(`UPDATE users SET full_name = concat_ws(' ', name, second_name)`)
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumns('name', 'second_name', 'contacts', 'social_media')
    })
  }
}
