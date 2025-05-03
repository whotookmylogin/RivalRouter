import { ModelChain } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { PlusIcon, CheckIcon } from "lucide-react";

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
  return (
    <div>
      <div className="model-line flex items-center justify-between mt-3 mb-6 space-x-2">
        {selectedModelChain?.models.map((model, index) => {
          // Extract model name for display (the part after the /)
          const displayName = model.split('/')[1]?.split('-')[0] || model;
          
          // Assign colors based on index
          let borderColorClass = "border-primary";
          let textColorClass = "text-primary-800";
          
          if (index === 1) {
            borderColorClass = "border-secondary";
            textColorClass = "text-secondary-800";
          } else if (index === 2) {
            borderColorClass = "border-accent";
            textColorClass = "text-accent-800";
          }
          
          return (
            <div key={model} className="bg-white z-10 flex-shrink-0 relative">
              <div className={`border-2 ${borderColorClass} bg-white rounded-full h-12 w-12 flex items-center justify-center`}>
                <span className={`text-xs font-medium ${textColorClass}`}>
                  {displayName}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      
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
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs rounded-full border-dashed border-gray-300 text-gray-500 bg-white hover:bg-gray-50"
        >
          <PlusIcon className="h-4 w-4 mr-1" />
          Custom Chain
        </Button>
      </div>
    </div>
  );
}
