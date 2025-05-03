import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { EyeIcon } from "lucide-react";

interface SettingsPanelProps {
  apiKey: string;
  setApiKey: (key: string) => void;
  maxTokens: number;
  setMaxTokens: (tokens: number) => void;
  disableLogging: boolean;
  setDisableLogging: (disable: boolean) => void;
}

export default function SettingsPanel({
  apiKey,
  setApiKey,
  maxTokens,
  setMaxTokens,
  disableLogging,
  setDisableLogging
}: SettingsPanelProps) {
  const { toast } = useToast();
  const [showApiKey, setShowApiKey] = useState(false);
  
  // Save settings to localStorage
  const saveSettings = () => {
    try {
      localStorage.setItem('openrouter_api_key', apiKey);
      localStorage.setItem('max_tokens', maxTokens.toString());
      localStorage.setItem('disable_logging', disableLogging.toString());
      
      toast({
        title: "Settings saved",
        description: "Your settings have been saved successfully",
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      });
    }
  };
  
  // Load settings from localStorage on mount
  useEffect(() => {
    const savedApiKey = localStorage.getItem('openrouter_api_key');
    const savedMaxTokens = localStorage.getItem('max_tokens');
    const savedDisableLogging = localStorage.getItem('disable_logging');
    
    if (savedApiKey) setApiKey(savedApiKey);
    if (savedMaxTokens) setMaxTokens(parseInt(savedMaxTokens));
    if (savedDisableLogging) setDisableLogging(savedDisableLogging === 'true');
  }, [setApiKey, setMaxTokens, setDisableLogging]);

  return (
    <Card className="mt-6">
      <CardHeader className="px-6 py-5 border-b border-gray-200">
        <CardTitle className="text-lg font-medium text-gray-900">
          Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="px-6 py-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="disableLogging" className="text-sm font-medium text-gray-700">
              OpenRouter Prompt Logging
            </Label>
            <Switch
              id="disableLogging"
              checked={!disableLogging}
              onCheckedChange={(checked) => setDisableLogging(!checked)}
              aria-label="Toggle OpenRouter prompt logging"
            />
          </div>
          
          <div>
            <Label htmlFor="maxTokens" className="block text-sm font-medium text-gray-700">
              Max Total Tokens
            </Label>
            <div className="mt-1">
              <Input
                type="number"
                id="maxTokens"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                className="shadow-sm focus:ring-primary focus:border-primary block w-full sm:text-sm border-gray-300 rounded-md"
              />
            </div>
            <p className="mt-1 text-xs text-gray-500">Higher limits increase model quality but also costs</p>
          </div>
          
          <div>
            <Label htmlFor="apiKey" className="block text-sm font-medium text-gray-700">
              OpenRouter API Key
            </Label>
            <div className="mt-1 mb-2">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-800 mb-3">
                <p><strong>Important:</strong> You need an OpenRouter API key to use this application.</p>
                <p className="mt-1">The key can be provided in two ways:</p>
                <ol className="list-decimal pl-5 mt-1 space-y-1">
                  <li>Enter your API key below and save the settings (stored in your browser only)</li>
                  <li>Or set the <code className="bg-amber-100 px-1 rounded">OPENROUTER_API_KEY</code> environment variable in Replit Secrets (more secure)</li>
                </ol>
                <p className="mt-2 text-xs"><strong className="text-red-600">⚠️ IMPORTANT:</strong> If you remix this project, you'll need to add your own API key from <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer" className="underline">OpenRouter.ai</a> to the project Secrets. The original creator's API key is not included in remixes.</p>
              </div>
            </div>
            <div className="mt-1 flex rounded-md shadow-sm">
              <div className="relative flex items-stretch flex-grow focus-within:z-10">
                <Input
                  type={showApiKey ? "text" : "password"}
                  id="apiKey"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk_or_..."
                  className="focus:ring-primary focus:border-primary block w-full rounded-none rounded-l-md sm:text-sm border-gray-300"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowApiKey(!showApiKey)}
                className="-ml-px relative inline-flex items-center space-x-2 px-4 py-2 border border-gray-300 text-sm font-medium rounded-r-md text-gray-700 bg-gray-50 hover:bg-gray-100"
              >
                <EyeIcon className="h-5 w-5 text-gray-400" />
              </Button>
            </div>
          </div>
          
          <div className="pt-3 flex justify-end">
            <Button
              onClick={saveSettings}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90"
            >
              Save Settings
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
