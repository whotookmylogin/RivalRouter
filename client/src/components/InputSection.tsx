import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import ProcessingStatus from "@/components/ProcessingStatus";
import ResultsPanel from "@/components/ResultsPanel";
import ModelSelector from "@/components/ModelSelector";
import { ModelChain, RivalRouterResult, RivalryPrompt } from "@shared/schema";

const formSchema = z.object({
  userPrompt: z.string().min(10, {
    message: "Prompt must be at least 10 characters",
  }),
  finalRemix: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

interface InputSectionProps {
  className?: string;
  isProcessing: boolean;
  setIsProcessing: (value: boolean) => void;
  results: RivalRouterResult | null;
  setResults: (value: RivalRouterResult | null) => void;
  processingSteps: {
    model: string;
    status: 'completed' | 'processing' | 'waiting';
    time?: number;
    tokens?: number;
  }[];
  setProcessingSteps: (steps: {
    model: string;
    status: 'completed' | 'processing' | 'waiting';
    time?: number;
    tokens?: number;
  }[]) => void;
  apiKey: string;
  maxTokens: number;
  disableLogging: boolean;
  rivalryPrompts: RivalryPrompt[];
  finalPrompt: string;
  availableModelChains: ModelChain[];
  setAvailableModelChains: (chains: ModelChain[]) => void;
  selectedModelChain: ModelChain | null;
  setSelectedModelChain: (chain: ModelChain | null) => void;
}

export default function InputSection({
  className,
  isProcessing,
  setIsProcessing,
  results,
  setResults,
  processingSteps,
  setProcessingSteps,
  apiKey,
  maxTokens,
  disableLogging,
  rivalryPrompts,
  finalPrompt,
  availableModelChains,
  setAvailableModelChains,
  selectedModelChain,
  setSelectedModelChain
}: InputSectionProps) {
  const { toast } = useToast();
  const [estimatedTimeRemaining, setEstimatedTimeRemaining] = useState<number>(60);
  const [promptsUsed, setPromptsUsed] = useState<number>(0);
  const [showSubscriptionMessage, setShowSubscriptionMessage] = useState<boolean>(false);
  
  // Initialize form
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userPrompt: "",
      finalRemix: true,
    },
  });

  // Fetch model chains on mount
  useEffect(() => {
    async function fetchModelChains() {
      try {
        const response = await fetch("/api/model-chains");
        const data = await response.json();
        setAvailableModelChains(data);
        
        // Set the default chain
        const defaultChain = data.find((chain: ModelChain) => chain.isDefault);
        if (defaultChain) {
          setSelectedModelChain(defaultChain);
        } else if (data.length > 0) {
          setSelectedModelChain(data[0]);
        }
      } catch (error) {
        console.error("Failed to fetch model chains:", error);
        toast({
          title: "Error",
          description: "Failed to fetch available model chains",
          variant: "destructive",
        });
      }
    }
    
    fetchModelChains();
  }, [setAvailableModelChains, setSelectedModelChain, toast]);

  // Update processing steps when model chain changes
  useEffect(() => {
    if (selectedModelChain) {
      const steps = selectedModelChain.models.map(model => ({
        model,
        status: 'waiting' as const,
      }));
      
      // Add final remix step if enabled
      if (form.watch("finalRemix")) {
        steps.push({
          model: "Final remix",
          status: 'waiting' as const,
        });
      }
      
      setProcessingSteps(steps);
    }
  }, [selectedModelChain, form.watch("finalRemix"), setProcessingSteps]);

  // Countdown timer for estimated completion
  useEffect(() => {
    if (!isProcessing) return;
    
    let timeLeft = 60; // Start with 60 seconds
    const timer = setInterval(() => {
      timeLeft -= 1;
      setEstimatedTimeRemaining(timeLeft);
      
      if (timeLeft <= 0) {
        clearInterval(timer);
      }
    }, 1000);
    
    return () => clearInterval(timer);
  }, [isProcessing]);

  // Process the user's prompt through the model chain
  const simulateProcessing = async (formData: FormValues) => {
    if (!selectedModelChain) {
      toast({
        title: "Error",
        description: "Please select a model chain",
        variant: "destructive",
      });
      return;
    }
    
    setIsProcessing(true);
    setResults(null);
    
    try {
      // Update steps to show first model is processing
      const updatedSteps = [...processingSteps];
      updatedSteps[0] = { ...updatedSteps[0], status: 'processing' };
      setProcessingSteps(updatedSteps);
      
      console.log("Making API request with:", {
        prompt: formData.userPrompt,
        modelChain: selectedModelChain.models,
        finalRemix: formData.finalRemix
      });
      
      // Make the actual API request
      const data = await apiRequest<RivalRouterResult>("/api/generate", {
        method: "POST",
        body: JSON.stringify({
          prompt: formData.userPrompt,
          modelChain: selectedModelChain.models,
          rivalryPrompts,
          finalRemix: formData.finalRemix,
          finalPrompt,
          maxTokens,
          disableLogging,
          apiKey: apiKey || undefined,
        })
      });
      console.log("Received API response:", data);
      
      if (!data || !data.drafts) {
        throw new Error("Invalid response from server. Missing drafts data.");
      }
      
      // Update processing steps to show completion
      const finalSteps = selectedModelChain.models.map((model, index) => {
        // Safely calculate tokens per model
        let tokensPerModel: number | undefined = undefined;
        if (typeof data.tokens === 'number' && data.drafts[index]) {
          tokensPerModel = Math.floor(data.tokens / selectedModelChain.models.length);
        }
        
        return {
          model,
          status: 'completed' as const,
          time: data.pipeline_ms ? Math.floor(data.pipeline_ms / selectedModelChain.models.length / 1000) : 10,
          tokens: tokensPerModel,
        };
      });
      
      // Add final remix step if enabled
      if (formData.finalRemix) {
        finalSteps.push({
          model: "Final remix",
          status: 'completed' as const,
          time: 5,
          tokens: (data.tokens !== undefined) ? Math.floor(data.tokens * 0.2) : 500, // Estimate 20% of total tokens
        });
      }
      
      setProcessingSteps(finalSteps);
      
      // Set results and show a success message
      setResults(data);
      
      toast({
        title: "Processing Complete",
        description: "Your results are ready to view below",
      });
      
    } catch (error: any) {
      console.error("Error processing request:", error);
      
      // Check if the error is about missing API key
      if (error.message && (
        error.message.includes("API key is required") || 
        error.message.includes("Unauthorized") ||
        error.message.includes("Invalid API key")
      )) {
        toast({
          title: "API Key Error",
          description: "An OpenRouter API key is required. Please add your API key in the settings panel or set the OPENROUTER_API_KEY environment variable.",
          variant: "destructive",
          duration: 8000,
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to process your request",
          variant: "destructive",
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Load promptsUsed from localStorage on component mount
  useEffect(() => {
    const savedPromptsUsed = localStorage.getItem('promptsUsed');
    if (savedPromptsUsed) {
      setPromptsUsed(parseInt(savedPromptsUsed));
    }
  }, []);

  // Handle form submission with limit
  const onSubmit = async (formData: FormValues) => {
    // Check if the user has used their one free prompt
    if (promptsUsed >= 1) {
      setShowSubscriptionMessage(true);
      toast({
        title: "Free Trial Limit Reached",
        description: "Please visit rivalprompt.com for a paid subscription to continue using this service.",
        variant: "destructive",
        duration: 8000,
      });
      return;
    }

    // Process the prompt
    await simulateProcessing(formData);
    
    // Update prompt count
    const newCount = promptsUsed + 1;
    setPromptsUsed(newCount);
    localStorage.setItem('promptsUsed', newCount.toString());
  };

  return (
    <div className={className}>
      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Enter your prompt</h2>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="userPrompt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="sr-only">Your prompt</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter your prompt here..."
                        className="resize-none shadow-sm focus:ring-primary focus:border-primary sm:text-sm border border-gray-300 rounded-md"
                        rows={6}
                        {...field}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Model Chain</h3>
                <ModelSelector 
                  availableModelChains={availableModelChains}
                  selectedModelChain={selectedModelChain}
                  setSelectedModelChain={setSelectedModelChain}
                />
              </div>
              
              <div className="flex justify-between items-center pt-2">
                <div className="flex items-center">
                  <FormField
                    control={form.control}
                    name="finalRemix"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            id="finalRemix"
                          />
                        </FormControl>
                        <FormLabel htmlFor="finalRemix" className="text-sm cursor-pointer">
                          Generate final remix
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                  <span 
                    className="ml-2 cursor-pointer text-gray-400 hover:text-gray-500"
                    title="The final output will combine the best parts from all models"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </span>
                </div>
                
                <Button 
                  type="submit"
                  disabled={isProcessing}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                >
                  Start Rivalry
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                  </svg>
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      {isProcessing && (
        <ProcessingStatus
          steps={processingSteps}
          estimatedTimeRemaining={estimatedTimeRemaining}
          onCancel={() => setIsProcessing(false)}
        />
      )}
      
      {/* Show subscription message if limit reached */}
      {showSubscriptionMessage && (
        <Card className="mt-6 border-2 border-amber-300">
          <CardContent className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-red-600 mb-2">Free Trial Limit Reached</h3>
              <p className="mb-4">You've used your one free prompt with Rival Prompt.</p>
              <div className="p-4 bg-amber-50 rounded-lg mb-4">
                <p className="font-medium">For unlimited access:</p>
                <ul className="list-disc pl-6 mt-2 text-left">
                  <li>Visit <a href="https://www.rivalprompt.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">www.rivalprompt.com</a> for a paid subscription</li>
                  <li>Remix this project and add your own OpenRouter API key</li>
                </ul>
              </div>
              <Button 
                onClick={() => window.open('https://www.rivalprompt.com', '_blank')}
                className="bg-gradient-to-r from-amber-500 to-amber-600 text-white hover:from-amber-600 hover:to-amber-700"
              >
                Get Unlimited Access
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* More explicit condition to ensure results are displayed */}
      {!isProcessing && results && !showSubscriptionMessage ? (
        <ResultsPanel results={results} />
      ) : !isProcessing && !showSubscriptionMessage && (
        <div className="mt-6 text-center text-gray-500">
          {results === null ? 
            "Enter a prompt above to start the rivalry process" : 
            "Processing results, please wait..."}
        </div>
      )}
    </div>
  );
}
