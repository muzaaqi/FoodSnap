import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const recipes = sqliteTable('recipes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  category: text('category').notNull(),
  area: text('area'),
  cookingTime: integer('cooking_time').notNull(),
  servings: integer('servings').notNull().default(1),
  ingredients: text('ingredients').notNull(),
  steps: text('steps').notNull(),
  imageUri: text('image_uri'),
  source: text('source', { enum: ['local', 'themealdb'] })
    .notNull()
    .default('local'),
  externalId: text('external_id'),
  sourceUrl: text('source_url'),
  youtubeUrl: text('youtube_url'),
  isFavorite: integer('is_favorite', { mode: 'boolean' })
    .notNull()
    .default(false),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export type RecipeRow = typeof recipes.$inferSelect;
export type NewRecipeRow = typeof recipes.$inferInsert;
