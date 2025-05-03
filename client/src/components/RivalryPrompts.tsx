import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RivalryPrompt, ModelChain } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface RivalryPromptsProps {
  rivalryPrompts: RivalryPrompt[];
  setRivalryPrompts: (prompts: RivalryPrompt[]) => void;
  finalPrompt: string;
  setFinalPrompt: (prompt: string) => void;
  selectedModelChain: ModelChain | null;
}

export default function RivalryPrompts({
  rivalryPrompts,
  setRivalryPrompts,
  finalPrompt,
  setFinalPrompt,
  selectedModelChain
}: RivalryPromptsProps) {
  const { toast } = useToast();

  // Fetch rivalry prompts on mount
  useEffect(() => {
    async function fetchRivalryPrompts() {
      try {
        const response = await fetch("/api/rivalry-prompts");
        const data = await response.json();
        setRivalryPrompts(data);
        
        // Set final prompt from the data
        const finalPromptData = data.find((p: RivalryPrompt) => p.fromModel === "any" && p.toModel === "any");
        if (finalPromptData) {
          setFinalPrompt(finalPromptData.promptText);
        }
      } catch (error) {
        console.error("Failed to fetch rivalry prompts:", error);
        toast({
          title: "Error",
          description: "Failed to fetch rivalry prompts",
          variant: "destructive",
        });
      }
    }
    
    fetchRivalryPrompts();
  }, [setRivalryPrompts, setFinalPrompt, toast]);

  // Reset prompts to defaults
  const handleResetToDefaults = async () => {
    try {
      const response = await fetch("/api/rivalry-prompts");
      const data = await response.json();
      setRivalryPrompts(data);
      
      const finalPromptData = data.find((p: RivalryPrompt) => p.fromModel === "any" && p.toModel === "any");
      if (finalPromptData) {
        setFinalPrompt(finalPromptData.promptText);
      }
      
      toast({
        title: "Reset successful",
        description: "Rivalry prompts have been reset to defaults",
      });
    } catch (error) {
      console.error("Failed to reset rivalry prompts:", error);
      toast({
        title: "Error",
        description: "Failed to reset rivalry prompts",
        variant: "destructive",
      });
    }
  };

  // Get model display name (without vendor prefix)
  const getModelDisplayName = (modelId: string) => {
    if (!modelId) return '';
    return typeof modelId === 'string' && modelId.includes('/') ? modelId.split('/')[1] : modelId;
  };

  // Find the relevant prompts for the selected model chain
  const getRelevantPrompts = () => {
    if (!selectedModelChain) return [];
    
    const models = selectedModelChain.models;
    const relevantPrompts = [];
    
    for (let i = 0; i < models.length - 1; i++) {
      const fromModel = models[i];
      const toModel = models[i + 1];
      
      // Find the exact prompt
      const exactPrompt = rivalryPrompts.find(
        p => p.fromModel === fromModel && p.toModel === toModel
      );
      
      if (exactPrompt) {
        relevantPrompts.push({
          ...exactPrompt,
          fromModelDisplay: getModelDisplayName(fromModel),
          toModelDisplay: getModelDisplayName(toModel),
        });
      } else {
        // If no exact match, create a placeholder
        relevantPrompts.push({
          id: `${fromModel}-to-${toModel}`,
          fromModel,
          toModel,
          fromModelDisplay: getModelDisplayName(fromModel),
          toModelDisplay: getModelDisplayName(toModel),
          promptText: `The previous model (${getModelDisplayName(fromModel)}) tried to answer this but missed some key insights. You (${getModelDisplayName(toModel)}) can do better. Improve this response:`,
        });
      }
    }
    
    return relevantPrompts;
  };

  // Update a specific rivalry prompt
  const updateRivalryPrompt = (id: string, newText: string) => {
    const updatedPrompts = rivalryPrompts.map(prompt => 
      prompt.id === id ? { ...prompt, promptText: newText } : prompt
    );
    setRivalryPrompts(updatedPrompts);
  };

  const relevantPrompts = getRelevantPrompts();

  return (
    <Card className="mt-6">
      <CardHeader className="px-6 py-5 border-b border-gray-200">
        <CardTitle className="text-lg font-medium text-gray-900">
          Rivalry Prompts
        </CardTitle>
        <CardDescription className="mt-1 text-sm text-gray-500">
          Customizable taunts injected between models
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 py-4">
        <div className="space-y-4">
          {relevantPrompts.map((prompt, index) => (
            <div key={prompt.id}>
              <Label htmlFor={prompt.id} className="block text-sm font-medium text-gray-700">
                {prompt.fromModelDisplay} → {prompt.toModelDisplay}
              </Label>
              <div className="mt-1">
                <Textarea
                  id={prompt.id}
                  rows={2}
                  value={prompt.promptText}
                  onChange={(e) => updateRivalryPrompt(prompt.id, e.target.value)}
                  className="shadow-sm focus:ring-primary focus:border-primary block w-full sm:text-sm border border-gray-300 rounded-md"
                />
              </div>
            </div>
          ))}
          
          <div>
            <Label htmlFor="finalPrompt" className="block text-sm font-medium text-gray-700">
              Final Remix Prompt
            </Label>
            <div className="mt-1">
              <Textarea
                id="finalPrompt"
                rows={2}
                value={finalPrompt}
                onChange={(e) => setFinalPrompt(e.target.value)}
                className="shadow-sm focus:ring-primary focus:border-primary block w-full sm:text-sm border border-gray-300 rounded-md"
              />
            </div>
          </div>
          
          <div className="pt-3 flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetToDefaults}
              className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              Reset to Defaults
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
