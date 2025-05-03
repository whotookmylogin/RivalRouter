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
          Processing with AI Models
          <div className="ml-3 flex space-x-1">
            <div className="loading-dot w-2 h-2 bg-primary rounded-full"></div>
            <div className="loading-dot w-2 h-2 bg-primary rounded-full"></div>
            <div className="loading-dot w-2 h-2 bg-primary rounded-full"></div>
          </div>
        </h2>
        
        <div className="bg-amber-50 border border-amber-200 rounded-md p-4 mb-6">
          <p className="text-sm text-amber-800">
            <span className="font-medium">Please wait:</span> Your prompt is being processed through multiple AI models. This typically takes 60-90 seconds to complete for optimal results.
          </p>
        </div>
        
        <div className="space-y-4">
          {steps.map((step, index) => (
            <div key={index} className="flex items-center">
              <div className={`flex-shrink-0 h-8 w-8 rounded-full ${
                step.status === 'completed' 
                  ? 'bg-green-100' 
                  : step.status === 'processing' 
                    ? 'bg-blue-100 animate-pulse' 
                    : 'bg-gray-100'
              } flex items-center justify-center`}>
                {step.status === 'completed' ? (
                  <CheckIcon className="h-5 w-5 text-green-600" />
                ) : step.status === 'processing' ? (
                  <LoaderIcon className="h-5 w-5 text-blue-600 animate-spin" />
                ) : (
                  <ClockIcon className="h-5 w-5 text-gray-400" />
                )}
              </div>
              <div className="ml-3 flex-grow">
                <h3 className={`text-sm font-medium ${
                  step.status === 'waiting' ? 'text-gray-500' : 'text-gray-900'
                }`}>
                  {formatModelName(step.model)}
                </h3>
                <p className="text-xs text-gray-500">
                  {step.status === 'completed' 
                    ? `Completed in ${step.time}s${step.tokens ? ` (${step.tokens.toLocaleString()} tokens)` : ''}`
                    : step.status === 'processing'
                      ? 'In progress...'
                      : 'Waiting...'}
                </p>
              </div>
              <div className="ml-2">
                {step.status === 'completed' && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Done
                  </span>
                )}
                {step.status === 'processing' && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 animate-pulse">
                    Active
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex justify-between items-center mb-2">
            <div className="text-sm text-gray-500 flex items-center">
              <ClockIcon className="h-4 w-4 mr-1" />
              Estimated completion: <span className="font-medium ml-1">~{estimatedTimeRemaining} seconds</span>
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
          <p className="text-xs text-gray-500 mt-1">
            The process is using multiple AI models to improve your result through competitive improvement. 
            When complete, you'll see the output from each model and a final combined result.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
