import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckIcon, ClockIcon, LoaderIcon } from "lucide-react";

interface ProcessingStep {
  model: string;
  status: 'completed' | 'processing' | 'waiting';
  time?: number;
  tokens?: number;
}

interface ProcessingStatusProps {
  steps: ProcessingStep[];
  estimatedTimeRemaining: number;
  onCancel: () => void;
}

export default function ProcessingStatus({
  steps,
  estimatedTimeRemaining,
  onCancel
}: ProcessingStatusProps) {
  // Format model name for display (remove vendor prefix)
  const formatModelName = (model: string) => {
    if (model === "Final remix") return model;
    return model.includes('/') ? model.split('/')[1] : model;
  };

  return (
    <Card className="mt-6">
      <CardContent className="p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
          Processing
          <div className="ml-3 flex space-x-1">
            <div className="loading-dot w-2 h-2 bg-primary rounded-full"></div>
            <div className="loading-dot w-2 h-2 bg-primary rounded-full"></div>
            <div className="loading-dot w-2 h-2 bg-primary rounded-full"></div>
          </div>
        </h2>
        
        <div className="space-y-4">
          {steps.map((step, index) => (
            <div key={index} className="flex items-center">
              <div className={`flex-shrink-0 h-8 w-8 rounded-full ${
                step.status === 'completed' 
                  ? 'bg-primary-100' 
                  : step.status === 'processing' 
                    ? 'bg-primary-100 animate-pulse' 
                    : 'bg-gray-100'
              } flex items-center justify-center`}>
                {step.status === 'completed' ? (
                  <CheckIcon className="h-5 w-5 text-primary" />
                ) : step.status === 'processing' ? (
                  <LoaderIcon className="h-5 w-5 text-primary animate-spin" />
                ) : (
                  <ClockIcon className="h-5 w-5 text-gray-400" />
                )}
              </div>
              <div className="ml-3">
                <h3 className={`text-sm font-medium ${
                  step.status === 'waiting' ? 'text-gray-500' : 'text-gray-900'
                }`}>
                  {formatModelName(step.model)} processing
                </h3>
                <p className="text-xs text-gray-500">
                  {step.status === 'completed' 
                    ? `Completed in ${step.time}s${step.tokens ? ` (${step.tokens.toLocaleString()} tokens)` : ''}`
                    : step.status === 'processing'
                      ? 'In progress...'
                      : 'Waiting...'}
                </p>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-200 flex justify-between items-center">
          <div className="text-sm text-gray-500">
            Estimated completion: <span className="font-medium">~{estimatedTimeRemaining} seconds</span>
          </div>
          <Button 
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="text-primary-700 bg-primary-100 hover:bg-primary-200 text-xs"
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
