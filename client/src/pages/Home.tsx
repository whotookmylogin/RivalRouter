import { useState, useEffect } from "react";
import Header from "@/components/Header";
import InputSection from "@/components/InputSection";
import SidePanel from "@/components/SidePanel";
import { ModelChain, ModelDraft, RivalRouterResult, RivalryPrompt } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { InfoIcon } from "lucide-react";

export default function Home() {
  const [results, setResults] = useState<RivalRouterResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingSteps, setProcessingSteps] = useState<{
    model: string;
    status: 'completed' | 'processing' | 'waiting';
    time?: number;
    tokens?: number;
  }[]>([]);
  
  // Settings state
  const [apiKey, setApiKey] = useState<string>(() => {
    const savedKey = localStorage.getItem('openrouter_api_key');
    return savedKey || '';
  });
  const [maxTokens, setMaxTokens] = useState<number>(4000);
  const [disableLogging, setDisableLogging] = useState<boolean>(true);
  
  // Rivalry prompts state (will be populated from API)
  const [rivalryPrompts, setRivalryPrompts] = useState<RivalryPrompt[]>([]);
  const [finalPrompt, setFinalPrompt] = useState<string>(
    "You've been provided different AI responses to the same prompt. Create a unified response that combines the best elements from each, adding any missing insights:"
  );
  
  // Available model chains
  const [availableModelChains, setAvailableModelChains] = useState<ModelChain[]>([]);
  
  // Selected model chain
  const [selectedModelChain, setSelectedModelChain] = useState<ModelChain | null>(null);
  
  // Toast notification
  const { toast } = useToast();
  
  // Check for API key on load
  useEffect(() => {
    // Give a few seconds to let the app load before showing the message
    const timer = setTimeout(() => {
      if (!apiKey || apiKey.trim() === '') {
        toast({
          title: "API Key Required",
          description: "Please set your OpenRouter API key in the settings panel to use this application.",
          duration: 10000,
          action: (
            <div className="flex items-center text-amber-600">
              <InfoIcon className="h-4 w-4 mr-1" />
              <span>See settings panel →</span>
            </div>
          ),
        });
      }
    }, 2000);
    
    return () => clearTimeout(timer);
  }, [apiKey, toast]);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <InputSection 
          className="lg:col-span-7 space-y-6"
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
          results={results}
          setResults={setResults}
          processingSteps={processingSteps}
          setProcessingSteps={setProcessingSteps}
          apiKey={apiKey}
          maxTokens={maxTokens}
          disableLogging={disableLogging}
          rivalryPrompts={rivalryPrompts}
          finalPrompt={finalPrompt}
          availableModelChains={availableModelChains}
          setAvailableModelChains={setAvailableModelChains}
          selectedModelChain={selectedModelChain}
          setSelectedModelChain={setSelectedModelChain}
        />
        
        <SidePanel
          className="lg:col-span-5 space-y-6"
          apiKey={apiKey}
          setApiKey={setApiKey}
          maxTokens={maxTokens}
          setMaxTokens={setMaxTokens}
          disableLogging={disableLogging}
          setDisableLogging={setDisableLogging}
          rivalryPrompts={rivalryPrompts}
          setRivalryPrompts={setRivalryPrompts}
          finalPrompt={finalPrompt}
          setFinalPrompt={setFinalPrompt}
          selectedModelChain={selectedModelChain}
        />
      </main>
    </div>
  );
}
