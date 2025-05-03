import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { generateRequestSchema, RivalRouterResult, ModelChain, RivalryPrompt } from '@shared/schema';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export function useRivalRouter() {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<RivalRouterResult | null>(null);
  
  // Fetch model chains
  const {
    data: modelChains,
    isLoading: isLoadingModelChains,
    error: modelChainsError,
  } = useQuery({
    queryKey: ['/api/model-chains'],
    onError: (error: any) => {
      toast({
        title: 'Error fetching model chains',
        description: error.message || 'Please try again later',
        variant: 'destructive',
      });
    },
  });
  
  // Fetch rivalry prompts
  const {
    data: rivalryPrompts,
    isLoading: isLoadingRivalryPrompts,
    error: rivalryPromptsError,
  } = useQuery({
    queryKey: ['/api/rivalry-prompts'],
    onError: (error: any) => {
      toast({
        title: 'Error fetching rivalry prompts',
        description: error.message || 'Please try again later',
        variant: 'destructive',
      });
    },
  });
  
  // Fetch available models
  const {
    data: availableModels,
    isLoading: isLoadingAvailableModels,
    error: availableModelsError,
  } = useQuery({
    queryKey: ['/api/available-models'],
    onError: (error: any) => {
      toast({
        title: 'Error fetching available models',
        description: error.message || 'Please try again later',
        variant: 'destructive',
      });
    },
  });
  
  // Generate text mutation
  const generateMutation = useMutation({
    mutationFn: async (requestData: z.infer<typeof generateRequestSchema>) => {
      const response = await apiRequest('POST', '/api/generate', requestData);
      return response.json();
    },
    onSuccess: (data: RivalRouterResult) => {
      setResults(data);
      setIsProcessing(false);
    },
    onError: (error: any) => {
      setIsProcessing(false);
      toast({
        title: 'Error generating response',
        description: error.message || 'Please try again later',
        variant: 'destructive',
      });
    },
  });
  
  // Generate text
  const generateText = async (params: z.infer<typeof generateRequestSchema>) => {
    setIsProcessing(true);
    setResults(null);
    
    try {
      generateMutation.mutate(params);
    } catch (error: any) {
      setIsProcessing(false);
      toast({
        title: 'Error generating response',
        description: error.message || 'Please try again later',
        variant: 'destructive',
      });
    }
  };
  
  return {
    modelChains,
    rivalryPrompts,
    availableModels,
    isLoadingModelChains,
    isLoadingRivalryPrompts,
    isLoadingAvailableModels,
    isProcessing,
    results,
    generateText,
  };
}
