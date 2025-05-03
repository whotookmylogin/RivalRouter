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
  const [availableModels, setAvailableModels] = useState<{id: string, name: string}[]>([]);
  
  // Fetch all available models
  const { data: models } = useQuery({ 
    queryKey: ['/api/available-models'],
    queryFn: getQueryFn({ on401: "throw" }),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  
  useEffect(() => {
    if (models) {
      setAvailableModels(models);
    }
  }, [models]);
  
  // Update custom chain when a model is selected
  const updateModelInChain = (index: number, modelId: string) => {
    const newChain = [...customChain];
    newChain[index] = modelId;
    setCustomChain(newChain);
    
    // Create a custom chain object to update the selected chain
    const updatedChain: ModelChain = {
      id: 'custom-chain',
      name: 'Custom Chain',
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
      
      <div className="model-chain flex items-center justify-between mt-3 mb-6">
        {selectedModelChain?.models.map((model, index) => {
          // Assign colors based on index
          let colorClass = "border-primary text-primary-800";
          if (index === 1) colorClass = "border-secondary text-secondary-800";
          else if (index === 2) colorClass = "border-accent text-accent-800";
          
          return (
            <div key={`${model}-${index}`} className="flex items-center">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="outline" 
                    className={`h-10 rounded-full border-2 ${colorClass} bg-white hover:bg-gray-50`}
                  >
                    {getModelDisplayName(model)}
                    <ChevronDownIcon className="h-4 w-4 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="w-48">
                  {availableModels.map((availableModel) => (
                    <DropdownMenuItem 
                      key={availableModel.id}
                      onClick={() => updateModelInChain(index, availableModel.id)}
                      className={model === availableModel.id ? "bg-gray-100" : ""}
                    >
                      {availableModel.name}
                      {model === availableModel.id && <CheckIcon className="h-4 w-4 ml-auto" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              
              {index < selectedModelChain.models.length - 1 && (
                <ArrowRightIcon className="h-4 w-4 mx-2 text-gray-400" />
              )}
            </div>
          );
        })}
      </div>
      
      <div className="text-sm font-medium mb-2">Predefined Chains</div>
      <div className="flex flex-wrap gap-2">
        {availableModelChains.map((chain) => (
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
            {chain.name}
            {selectedModelChain?.id === chain.id && (
              <CheckIcon className="h-4 w-4 ml-1.5" />
            )}
          </Button>
        ))}
      </div>
    </div>
  );
}
