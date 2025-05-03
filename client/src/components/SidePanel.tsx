import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import RivalryPrompts from "@/components/RivalryPrompts";
import SettingsPanel from "@/components/SettingsPanel";
import { ModelChain, RivalryPrompt } from "@shared/schema";

interface SidePanelProps {
  className?: string;
  apiKey: string;
  setApiKey: (key: string) => void;
  maxTokens: number;
  setMaxTokens: (tokens: number) => void;
  disableLogging: boolean;
  setDisableLogging: (disable: boolean) => void;
  rivalryPrompts: RivalryPrompt[];
  setRivalryPrompts: (prompts: RivalryPrompt[]) => void;
  finalPrompt: string;
  setFinalPrompt: (prompt: string) => void;
  selectedModelChain: ModelChain | null;
}

export default function SidePanel({
  className,
  apiKey,
  setApiKey,
  maxTokens,
  setMaxTokens,
  disableLogging,
  setDisableLogging,
  rivalryPrompts,
  setRivalryPrompts,
  finalPrompt,
  setFinalPrompt,
  selectedModelChain
}: SidePanelProps) {
  return (
    <div className={className}>
      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">What is Rival-Router?</h2>
          <div className="prose prose-sm max-w-none text-gray-500">
            <p>Rival-Router leverages sibling rivalry between different AI models to improve output quality. It works by:</p>
            <ol>
              <li>Processing your prompt through the first AI model</li>
              <li>Sending that output + a rivalry prompt to the next model</li>
              <li>Continuing the chain through all selected models</li>
              <li>Optionally creating a final remix that combines the best elements</li>
            </ol>
            <p className="mt-4 text-sm text-gray-500">All routing, retries, logging, and cost tracking happen automatically behind the scenes.</p>
          </div>
        </CardContent>
      </Card>
      
      <RivalryPrompts
        rivalryPrompts={rivalryPrompts}
        setRivalryPrompts={setRivalryPrompts}
        finalPrompt={finalPrompt}
        setFinalPrompt={setFinalPrompt}
        selectedModelChain={selectedModelChain}
      />
      
      <SettingsPanel
        apiKey={apiKey}
        setApiKey={setApiKey}
        maxTokens={maxTokens}
        setMaxTokens={setMaxTokens}
        disableLogging={disableLogging}
        setDisableLogging={setDisableLogging}
      />
    </div>
  );
}
