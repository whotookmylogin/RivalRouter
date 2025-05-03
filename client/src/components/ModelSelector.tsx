import { useState, useEffect } from "react";
import { ModelChain } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { PlusIcon, CheckIcon, ChevronDownIcon, ArrowRightIcon } from "lucide-react";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";

interface ModelSelectorProps {
  availableModelChains: ModelChain[];
  selectedModelChain: ModelChain | null;
  setSelectedModelChain: (chain: ModelChain | null) => void;
}

export default function ModelSelector({
  availableModelChains,
  selectedModelChain,
  setSelectedModelChain
}: ModelSelectorProps) {
  const [customChain, setCustomChain] = useState<string[]>(selectedModelChain?.models || []);
  type AvailableModel = {id: string, name: string};
  const [availableModels, setAvailableModels] = useState<AvailableModel[]>([]);
  
  // Fetch all available models
  const { data: models } = useQuery<AvailableModel[]>({ 
    queryKey: ['/api/available-models'],
    queryFn: getQueryFn({ on401: "throw" }),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  
  useEffect(() => {
    if (models && Array.isArray(models)) {
      setAvailableModels(models);
    }
  }, [models]);
  
  // Update custom chain when a model is selected
  const updateModelInChain = (index: number, modelId: string) => {
    // If we have an existing selectedModelChain, use its models as a base
    let currentModels = selectedModelChain?.models || [];
    
    // Make a copy of the current models array
    const newChain = [...currentModels];
    
    // Update only the selected model at the specified index
    newChain[index] = modelId;
    
    // Update the custom chain state
    setCustomChain(newChain);
    
    // Create a custom chain object to update the selected chain
    // Preserve the original chain ID and name if possible
    const updatedChain: ModelChain = {
      id: selectedModelChain?.id || 'custom-chain',
      name: selectedModelChain?.name || 'Custom Chain',
      models: newChain,
      isDefault: false
    };
    
    setSelectedModelChain(updatedChain);
  };
  
  // Find the display name for a model ID
  const getModelDisplayName = (modelId: string) => {
    const model = availableModels.find(m => m.id === modelId);
    return model ? model.name : modelId.split('/')[1] || modelId;
  };
  
  return (
    <div>
      <div className="text-sm font-medium mb-2">Model Chain</div>
      
      <div className="model-chain flex flex-wrap items-center gap-2 mt-3 mb-6">
        {selectedModelChain?.models.map((model, index) => {
          // Assign colors based on index
          let colorClass = "border-primary text-primary-800";
          if (index === 1) colorClass = "border-secondary text-secondary-800";
          else if (index === 2) colorClass = "border-accent text-accent-800";
          
          // Get truncated model name for mobile displays
          const modelName = getModelDisplayName(model);
          const shortModelName = modelName.includes('claude') && modelName.length > 15 
            ? `${modelName.substring(0, 10)}...` // Truncate Claude long names
            : modelName;
            
          return (
            <div key={`${model}-${index}`} className="flex items-center">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="outline" 
                    className={`h-10 rounded-full border-2 ${colorClass} bg-white hover:bg-gray-50 max-w-[140px] sm:max-w-none`}
                  >
                    <span className="truncate">{shortModelName}</span>
                    <ChevronDownIcon className="h-4 w-4 ml-1 flex-shrink-0" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent 
                  align="center" 
                  className="w-48"
                >
                  {availableModels.map((availableModel) => (
                    <DropdownMenuItem 
                      key={availableModel.id}
                      onClick={() => updateModelInChain(index, availableModel.id)}
                      className={model === availableModel.id ? "bg-gray-100" : ""}
                    >
                      <span className="truncate">{availableModel.name}</span>
                      {model === availableModel.id && <CheckIcon className="h-4 w-4 ml-auto flex-shrink-0" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              
              {index < selectedModelChain.models.length - 1 && (
                <ArrowRightIcon className="h-4 w-4 mx-2 text-gray-400 flex-shrink-0" />
              )}
            </div>
          );
        })}
      </div>
      
      <div className="text-sm font-medium mb-2">Predefined Chains</div>
      <div className="flex flex-wrap gap-2">
        {availableModelChains.map((chain) => {
          // Get a simplified display name for the chain
          let displayName = chain.name;
          if (displayName.length > 32) {
            // Simplify long chain names for mobile
            displayName = displayName
              .replace("Claude 3.7 Sonnet", "Claude")
              .replace("20250219", "")
              .replace(/\s+→\s+/g, "→");
          }
          
          return (
            <Button
              key={chain.id}
              type="button"
              variant={selectedModelChain?.id === chain.id ? "default" : "outline"}
              size="sm"
              className={`text-xs rounded-full ${
                selectedModelChain?.id === chain.id 
                  ? "bg-primary-100 text-primary-800 hover:bg-primary-200"
                  : "border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
              }`}
              onClick={() => setSelectedModelChain(chain)}
            >
              <span className="max-w-[200px] truncate block">{displayName}</span>
              {selectedModelChain?.id === chain.id && (
                <CheckIcon className="h-4 w-4 ml-1.5 flex-shrink-0" />
              )}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
