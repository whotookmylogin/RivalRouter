import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import axios from "axios";
import { generateRequestSchema, type RivalRouterResult } from "@shared/schema";

// Helper function to get the OpenRouter API key
function getOpenRouterKey(apiKey?: string): string {
  // Always prioritize environment variable for security
  const key = process.env.OPENROUTER_API_KEY || apiKey;
  
  if (!key) {
    throw new Error("OpenRouter API key is required. Please add it in the settings or set the OPENROUTER_API_KEY environment variable.");
  }
  
  // Security check: Validate the key format to ensure it's a valid OpenRouter key
  if (typeof key === 'string' && key.trim().length > 0) {
    if (!key.startsWith('sk_or_')) {
      console.warn("Warning: The provided API key doesn't match the expected OpenRouter format (should start with 'sk_or_')");
    }
    return key.trim();
  }
  
  throw new Error("Invalid OpenRouter API key format");
}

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
  // API route to check if API key exists
  app.get("/api/check-api-key", (_req, res) => {
    try {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) {
        // Don't expose detailed information, just return status
        return res.json({ status: 'missing' });
      }
      return res.json({ status: 'available' });
    } catch (error) {
      res.status(500).json({ status: 'error' });
    }
  });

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

          // Validate response structure before accessing properties
          if (!response.data || !response.data.choices || 
              !Array.isArray(response.data.choices) || 
              !response.data.choices[0] || 
              !response.data.choices[0].message) {
            throw new Error("Invalid response structure from OpenRouter API");
          }

          const modelOutput = response.data.choices[0].message.content || '';
          
          // Safely access usage data
          if (response.data.usage && typeof response.data.usage.total_tokens === 'number') {
            totalTokens += response.data.usage.total_tokens;
            
            // Calculate approximate cost (simplified)
            // This is a rough estimate - production would need a more accurate calculation
            const costPerToken = 0.000008; // Example rate
            totalCost += response.data.usage.total_tokens * costPerToken;
          } else {
            // Estimate tokens if usage data is missing
            const estimatedTokens = Math.ceil(modelOutput.length / 4); // Rough estimate
            totalTokens += estimatedTokens;
            totalCost += estimatedTokens * 0.000008;
          }
          
          // Update current content for next iteration
          currentContent = modelOutput;
          
          // Add to drafts
          drafts.push({
            model,
            text: modelOutput
          });
        } catch (error: any) {
          console.error(`Error with model ${model}:`, error.message);
          
          // For API errors (400/500), try to continue with the chain
          if (error.response) {
            console.log(`Model ${model} returned ${error.response.status} error, continuing with previous content`);
            
            // Get model name safely
            const modelName = model.split('/')[1] || model;
            
            // Add a placeholder draft with error information
            drafts.push({
              model,
              text: `[Error: The model ${modelName} encountered an error (${error.response.status}) and couldn't generate a response. Using the previous model's output instead.]`
            });
            
            // Continue with the next model instead of failing the whole chain
            continue;
          }
          
          // For network or other errors, also try to continue
          console.log(`Error with model ${model}: ${error.message}, continuing with chain`);
          
          // Get model name safely
          const modelName = model.split('/')[1] || model;
          
          // Add a placeholder draft with error information
          drafts.push({
            model,
            text: `[Error: The model ${modelName} encountered an error: ${error.message}. Using the previous model's output instead.]`
          });
          
          // Continue with the next model instead of failing the whole chain
          continue;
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

          // Validate response structure before accessing properties
          if (!response.data || !response.data.choices || 
              !Array.isArray(response.data.choices) || 
              !response.data.choices[0] || 
              !response.data.choices[0].message) {
            throw new Error("Invalid response structure from OpenRouter API in final remix");
          }

          final_output = response.data.choices[0].message.content || '';
          
          // Safely access usage data
          if (response.data.usage && typeof response.data.usage.total_tokens === 'number') {
            totalTokens += response.data.usage.total_tokens;
            
            // Calculate approximate cost (simplified)
            const costPerToken = 0.000008; // Example rate
            totalCost += response.data.usage.total_tokens * costPerToken;
          } else {
            // Estimate tokens if usage data is missing
            const estimatedTokens = Math.ceil(final_output.length / 4); // Rough estimate
            totalTokens += estimatedTokens;
            totalCost += estimatedTokens * 0.000008;
          }
        } catch (error: any) {
          console.error("Error generating final remix:", error.message);
          // Continue with last model's output if remix fails
          console.log("Using the last model's output as the final result");
          // Add an error message to inform the user
          final_output = drafts[drafts.length - 1].text + 
            "\n\n[Note: An attempt to create a final remix of all responses failed. This is the output from the last model in the chain.]";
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
        id: "gpt4o-claude-gpt4",
        name: "GPT-4o → Claude 3.7 → GPT-4",
        models: [
          "openai/gpt-4o",
          "anthropic/claude-3.7-sonnet-20250219",
          "openai/gpt-4"
        ],
        isDefault: true
      },
      {
        id: "gpt4o-claude-grok",
        name: "GPT-4o → Claude 3.7 → Grok-3-mini",
        models: [
          "openai/gpt-4o",
          "anthropic/claude-3.7-sonnet-20250219",
          "xai/grok-3-mini"
        ]
      },
      {
        id: "claude-gpt4o-chain",
        name: "Claude 3.7 → GPT-4o → Claude Opus",
        models: [
          "anthropic/claude-3.7-sonnet-20250219",
          "openai/gpt-4o",
          "anthropic/claude-3-opus-20240229"
        ]
      },
      {
        id: "grok-gpt4o-claude",
        name: "Grok → GPT-4o → Claude 3.7",
        models: [
          "xai/grok-3-mini",
          "openai/gpt-4o",
          "anthropic/claude-3.7-sonnet-20250219"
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
        id: "claude37-to-grok",
        fromModel: "anthropic/claude-3.7-sonnet-20250219",
        toModel: "xai/grok-3-mini",
        promptText: "Claude 3.7 tried to improve on the original answer, but it's still missing some key insights. You're known for your straightforward, accurate responses. Make this response more exceptional:"
      },
      {
        id: "gpt4-to-gpt4o",
        fromModel: "openai/gpt-4",
        toModel: "openai/gpt-4o",
        promptText: "GPT-4 gave this answer but it could be more comprehensive. You're a very capable newer model. Fix it and make it better:"
      },
      {
        id: "grok-to-gpt4o",
        fromModel: "xai/grok-3-mini",
        toModel: "openai/gpt-4o",
        promptText: "Grok-3-mini gave this answer but it could be more comprehensive. You're a very capable model with extensive knowledge. Improve and expand upon this response:"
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

  // Get available models directly from OpenRouter API
  app.get("/api/available-models", async (req, res) => {
    try {
      const apiKey = process.env.OPENROUTER_API_KEY;
      
      // Make request to OpenRouter API to get available models
      const response = await axios.get('https://openrouter.ai/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://rival-router.app',
          'X-Title': 'Rival-Router'
        }
      });
      
      // Map the response to our expected format
      const models = response.data.data.map((model: any) => ({
        id: model.id,
        name: model.name || model.id.split('/')[1] || model.id
      }));
      
      // Sort models by provider (keeping all models from one provider together)
      models.sort((a: any, b: any) => {
        const providerA = a.id.split('/')[0];
        const providerB = b.id.split('/')[0];
        if (providerA === providerB) {
          return a.name.localeCompare(b.name);
        }
        return providerA.localeCompare(providerB);
      });
      
      res.json(models);
    } catch (error) {
      console.error('Error fetching models from OpenRouter:', error);
      // Fallback to static list if API call fails
      res.json([
        { id: "openai/gpt-4o", name: "GPT-4o" },
        { id: "anthropic/claude-3.7-sonnet-20250219", name: "Claude 3.7 Sonnet" },
        { id: "openai/gpt-4", name: "GPT-4" },
        { id: "xai/grok-3-mini", name: "Grok-3-mini" },
        { id: "anthropic/claude-3-opus-20240229", name: "Claude-3 Opus" },
        { id: "anthropic/claude-3-sonnet-20240229", name: "Claude-3 Sonnet" },
        { id: "openai/gpt-3.5-turbo", name: "GPT-3.5 Turbo" },
        { id: "meta-llama/llama-3-70b-instruct", name: "Llama-3 70B" },
        { id: "mistralai/mistral-large", name: "Mistral Large" }
      ]);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
