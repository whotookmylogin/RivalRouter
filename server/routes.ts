import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import axios from "axios";
import { generateRequestSchema, type RivalRouterResult } from "@shared/schema";

interface OpenRouterMessage {
  role: string;
  content: string;
}

interface OpenRouterRequest {
  model: string;
  messages: OpenRouterMessage[];
  max_tokens?: number;
  temperature?: number;
  stream?: boolean;
}

interface OpenRouterResponse {
  id: string;
  choices: {
    message: {
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // API routes
  app.post("/api/generate", async (req, res) => {
    try {
      const validatedRequest = generateRequestSchema.parse(req.body);
      const {
        prompt,
        modelChain,
        rivalryPrompts,
        finalRemix,
        finalPrompt,
        maxTokens = 4000,
        disableLogging = true,
        apiKey,
      } = validatedRequest;

      const startTime = Date.now();
      const drafts = [];
      let totalTokens = 0;
      let totalCost = 0;
      let currentContent = prompt;

      // Process through the model chain
      for (let i = 0; i < modelChain.length; i++) {
        const model = modelChain[i];
        
        // Prepare messages
        let messages: OpenRouterMessage[] = [
          { role: "user", content: currentContent }
        ];

        // Add rivalry prompt if not the first model
        if (i > 0 && rivalryPrompts) {
          const prevModel = modelChain[i - 1];
          const rivalryPrompt = rivalryPrompts.find(
            rp => rp.fromModel === prevModel && rp.toModel === model
          );
          
          if (rivalryPrompt) {
            messages = [
              { role: "user", content: `${rivalryPrompt.promptText}\n\nPrevious model output:\n${currentContent}\n\nYour improved response:` }
            ];
          }
        }

        // Call OpenRouter API
        try {
          const openRouterReq: OpenRouterRequest = {
            model,
            messages,
            max_tokens: maxTokens,
            temperature: 0.7,
          };

          const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey || process.env.OPENROUTER_API_KEY}`
          };

          if (disableLogging) {
            headers["HTTP-Referer"] = "https://rival-router.app";
            headers["X-Title"] = "Rival-Router";
          }

          const response = await axios.post<OpenRouterResponse>(
            "https://openrouter.ai/api/v1/chat/completions",
            openRouterReq,
            { headers }
          );

          const modelOutput = response.data.choices[0].message.content;
          totalTokens += response.data.usage.total_tokens;
          
          // Calculate approximate cost (simplified)
          // This is a rough estimate - production would need a more accurate calculation
          const costPerToken = 0.000008; // Example rate
          totalCost += response.data.usage.total_tokens * costPerToken;
          
          // Update current content for next iteration
          currentContent = modelOutput;
          
          // Add to drafts
          drafts.push({
            model,
            text: modelOutput
          });
        } catch (error: any) {
          console.error(`Error with model ${model}:`, error.message);
          return res.status(500).json({ 
            message: `Error with model ${model}: ${error.message}` 
          });
        }
      }

      let final_output = drafts[drafts.length - 1].text;

      // Generate final remix if requested
      if (finalRemix && drafts.length > 1 && finalPrompt) {
        try {
          const defaultModel = "anthropic/claude-3-opus-20240229";
          const finalMessages: OpenRouterMessage[] = [
            {
              role: "user",
              content: `${finalPrompt}\n\n${drafts.map((draft, idx) => 
                `Response from ${draft.model} (Model ${idx + 1}):\n${draft.text}\n\n`
              ).join("")}\n\nYour final improved response:`
            }
          ];

          const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey || process.env.OPENROUTER_API_KEY}`
          };

          if (disableLogging) {
            headers["HTTP-Referer"] = "https://rival-router.app";
            headers["X-Title"] = "Rival-Router";
          }

          const response = await axios.post<OpenRouterResponse>(
            "https://openrouter.ai/api/v1/chat/completions",
            {
              model: defaultModel,
              messages: finalMessages,
              max_tokens: maxTokens,
              temperature: 0.7,
            },
            { headers }
          );

          final_output = response.data.choices[0].message.content;
          totalTokens += response.data.usage.total_tokens;
          // Using same cost per token as before
          const costPerToken = 0.000008; // Example rate
          totalCost += response.data.usage.total_tokens * costPerToken;
        } catch (error: any) {
          console.error("Error generating final remix:", error.message);
          // Continue with last model's output if remix fails
        }
      }

      const pipelineMs = Date.now() - startTime;

      const result: RivalRouterResult = {
        final_output,
        drafts,
        cost_usd: parseFloat(totalCost.toFixed(5)),
        tokens: totalTokens,
        pipeline_ms: pipelineMs
      };

      res.json(result);
    } catch (error: any) {
      console.error("Error processing request:", error);
      res.status(400).json({ message: error.message });
    }
  });

  // Get predefined model chains
  app.get("/api/model-chains", (_req, res) => {
    res.json([
      {
        id: "gpt4o-claude-gpt",
        name: "GPT-4o → Claude 3.7 Sonnet → GPT-4",
        models: [
          "openai/gpt-4o",
          "anthropic/claude-3.7-sonnet-20250219",
          "openai/gpt-4"
        ],
        isDefault: true
      },
      {
        id: "claude-gpt-chain",
        name: "Claude 3.7 → GPT-4o → Claude Opus",
        models: [
          "anthropic/claude-3.7-sonnet-20250219",
          "openai/gpt-4o",
          "anthropic/claude-3-opus-20240229"
        ]
      },
      {
        id: "gpt-claude-turbo",
        name: "GPT-4 → Claude 3.7 → GPT-3.5 Turbo",
        models: [
          "openai/gpt-4",
          "anthropic/claude-3.7-sonnet-20250219",
          "openai/gpt-3.5-turbo"
        ]
      }
    ]);
  });

  // Get default rivalry prompts
  app.get("/api/rivalry-prompts", (_req, res) => {
    res.json([
      {
        id: "gpt4o-to-claude37",
        fromModel: "openai/gpt-4o",
        toModel: "anthropic/claude-3.7-sonnet-20250219",
        promptText: "GPT-4o tried to answer this but its response was pretty generic. You're more creative and can provide better insights. Improve it:"
      },
      {
        id: "claude37-to-gpt4",
        fromModel: "anthropic/claude-3.7-sonnet-20250219",
        toModel: "openai/gpt-4",
        promptText: "Claude 3.7 tried to improve on GPT-4o's answer, but it's still missing some key insights. You're known for your precise, thoughtful responses. Make this response exceptional:"
      },
      {
        id: "gpt4-to-gpt4o",
        fromModel: "openai/gpt-4",
        toModel: "openai/gpt-4o",
        promptText: "GPT-4 gave this answer but it could be more comprehensive. You're a very capable newer model. Fix it and make it better:"
      },
      {
        id: "claude37-to-gpt4o",
        fromModel: "anthropic/claude-3.7-sonnet-20250219",
        toModel: "openai/gpt-4o",
        promptText: "Claude 3.7 tried to answer this but missed some important details. You're more precise and thorough. Improve this response:"
      },
      {
        id: "gpt4o-to-claude-opus",
        fromModel: "openai/gpt-4o",
        toModel: "anthropic/claude-3-opus-20240229",
        promptText: "GPT-4o produced this answer, but it could be more eloquent. Use your unique perspective to create a more insightful response:"
      },
      {
        id: "gpt4-to-claude37",
        fromModel: "openai/gpt-4",
        toModel: "anthropic/claude-3.7-sonnet-20250219",
        promptText: "GPT-4 attempted this response but it needs refinement. You're known for your creativity and nuance. Create a more polished answer:"
      },
      {
        id: "final-remix",
        fromModel: "any",
        toModel: "any",
        promptText: "You've been provided different AI responses to the same prompt. Create a unified response that combines the best elements from each, adding any missing insights:"
      }
    ]);
  });

  // Get available models (simplified list)
  app.get("/api/available-models", (_req, res) => {
    res.json([
      // Primary models that work reliably with OpenRouter
      { id: "openai/gpt-4o", name: "GPT-4o" },
      { id: "anthropic/claude-3.7-sonnet-20250219", name: "Claude 3.7 Sonnet" },
      { id: "openai/gpt-4", name: "GPT-4" },
      { id: "anthropic/claude-3-opus-20240229", name: "Claude-3 Opus" },
      { id: "openai/gpt-3.5-turbo", name: "GPT-3.5 Turbo" },
      { id: "anthropic/claude-3-sonnet-20240229", name: "Claude-3 Sonnet" },
      
      // Additional models that may work but not as reliably
      { id: "anthropic/claude-3.5-sonnet", name: "Claude 3.5 Sonnet" },
      { id: "anthropic/claude-3-haiku-20240307", name: "Claude-3 Haiku" },
      { id: "meta-llama/llama-3-70b-instruct", name: "Llama-3 70B" },
      { id: "mistralai/mistral-large", name: "Mistral Large" },
      { id: "mistralai/mistral-medium", name: "Mistral Medium" }
    ]);
  });

  const httpServer = createServer(app);
  return httpServer;
}
