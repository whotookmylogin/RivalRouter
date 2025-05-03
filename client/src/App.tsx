import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { apiRequest } from "./lib/queryClient";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";

// Component to check for API key and show warning if missing
function ApiKeyCheck() {
  const { toast } = useToast();

  useEffect(() => {
    const checkApiKey = async () => {
      try {
        // Try to fetch a simple API endpoint
        const response = await apiRequest<{ status: string }>('/api/check-api-key');
        
        // If we have a "missing" message, show a warning
        if (response && response.status === 'missing') {
          toast({
            title: "OpenRouter API Key Required",
            description: "Please add your OpenRouter API key in Settings or as a Replit Secret to use this application.",
            variant: "destructive",
            duration: 10000, // 10 seconds
          });
        }
      } catch (error: any) {
        // Show a message for any error
        toast({
          title: "OpenRouter API Key Required",
          description: "Please add your OpenRouter API key in Settings or as a Replit Secret to use this application.",
          variant: "destructive",
          duration: 10000, // 10 seconds
        });
      }
    };

    // Check localStorage first
    const savedApiKey = localStorage.getItem('openrouter_api_key');
    if (!savedApiKey) {
      // If no API key in localStorage, check if the environment has one
      checkApiKey();
    }
  }, [toast]);

  return null; // This component doesn't render anything
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <ApiKeyCheck />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
