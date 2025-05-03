import { pgTable, text, serial, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Original users table (kept for reference)
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Model definitions for OpenRouter integration
export const modelChainSchema = z.object({
  id: z.string(),
  name: z.string(),
  models: z.array(z.string()),
  isDefault: z.boolean().optional(),
});

export type ModelChain = z.infer<typeof modelChainSchema>;

export const rivalryPromptSchema = z.object({
  id: z.string(),
  fromModel: z.string(),
  toModel: z.string(),
  promptText: z.string(),
});

export type RivalryPrompt = z.infer<typeof rivalryPromptSchema>;

export const modelDraftSchema = z.object({
  model: z.string(),
  text: z.string(),
});

export type ModelDraft = z.infer<typeof modelDraftSchema>;

export const rivalRouterResultSchema = z.object({
  final_output: z.string().optional(),
  drafts: z.array(modelDraftSchema),
  cost_usd: z.number().optional(),
  tokens: z.number().optional(),
  pipeline_ms: z.number().optional(),
});

export type RivalRouterResult = z.infer<typeof rivalRouterResultSchema>;

export const generateRequestSchema = z.object({
  prompt: z.string(),
  modelChain: z.array(z.string()),
  rivalryPrompts: z.array(rivalryPromptSchema).optional(),
  finalRemix: z.boolean().default(true),
  finalPrompt: z.string().optional(),
  maxTokens: z.number().optional(),
  disableLogging: z.boolean().optional(),
  apiKey: z.string().optional(),
});

export type GenerateRequest = z.infer<typeof generateRequestSchema>;

// Settings schema
export const settingsSchema = z.object({
  apiKey: z.string().optional(),
  maxTokens: z.number().default(4000),
  disableLogging: z.boolean().default(true),
});

export type Settings = z.infer<typeof settingsSchema>;
