import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RivalRouterResult } from "@shared/schema";
import { ClockIcon, DollarSignIcon, TagIcon, DownloadIcon, CopyIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ResultsPanelProps {
  results: RivalRouterResult;
}

export default function ResultsPanel({ results }: ResultsPanelProps) {
  const { toast } = useToast();
  
  // Log results for debugging
  console.log("Rendering ResultsPanel with results:", results);
  
  // Safeguard against missing or invalid results
  if (!results || !results.drafts || results.drafts.length === 0) {
    console.error("Invalid results data:", results);
    return (
      <Card className="mt-6 p-6">
        <div className="text-red-500">
          <p className="font-medium">Error displaying results</p>
          <p>The AI model response data is invalid or incomplete.</p>
        </div>
      </Card>
    );
  }
  
  const handleCopy = () => {
    try {
      const textToCopy = results.final_output || results.drafts[results.drafts.length - 1].text;
      navigator.clipboard.writeText(textToCopy);
      toast({
        title: "Copied to clipboard",
        description: "The output has been copied to your clipboard",
      });
    } catch (err) {
      console.error("Error copying to clipboard:", err);
      toast({
        title: "Copy Error",
        description: "Failed to copy text to clipboard",
        variant: "destructive"
      });
    }
  };
  
  const handleSave = () => {
    try {
      const textToSave = results.final_output || results.drafts[results.drafts.length - 1].text;
      const blob = new Blob([textToSave], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement("a");
      a.href = url;
      a.download = "rival-router-output.txt";
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Saved",
        description: "The output has been saved as a text file",
      });
    } catch (err) {
      console.error("Error saving file:", err);
      toast({
        title: "Save Error",
        description: "Failed to save output as a file",
        variant: "destructive"
      });
    }
  };
  
  return (
    <Card className="mt-6">
      <Tabs defaultValue="finalOutput">
        <div className="border-b border-gray-200">
          <TabsList className="h-auto bg-transparent border-b-0">
            <TabsTrigger 
              value="finalOutput"
              className="data-[state=active]:text-primary-600 data-[state=active]:border-primary-500 whitespace-nowrap py-4 px-4 border-b-2 data-[state=inactive]:border-transparent font-medium text-sm data-[state=inactive]:text-gray-500 data-[state=inactive]:hover:text-gray-700 data-[state=inactive]:hover:border-gray-300 rounded-none"
            >
              Final Output
            </TabsTrigger>
            <TabsTrigger 
              value="modelDrafts"
              className="data-[state=active]:text-primary-600 data-[state=active]:border-primary-500 whitespace-nowrap py-4 px-4 border-b-2 data-[state=inactive]:border-transparent font-medium text-sm data-[state=inactive]:text-gray-500 data-[state=inactive]:hover:text-gray-700 data-[state=inactive]:hover:border-gray-300 rounded-none"
            >
              Model Drafts
            </TabsTrigger>
            <TabsTrigger 
              value="performance"
              className="data-[state=active]:text-primary-600 data-[state=active]:border-primary-500 whitespace-nowrap py-4 px-4 border-b-2 data-[state=inactive]:border-transparent font-medium text-sm data-[state=inactive]:text-gray-500 data-[state=inactive]:hover:text-gray-700 data-[state=inactive]:hover:border-gray-300 rounded-none"
            >
              Performance
            </TabsTrigger>
          </TabsList>
        </div>
        
        <CardContent className="p-6">
          <TabsContent value="finalOutput" className="m-0">
            <div className="prose prose-sm max-w-none break-words">
              {results.final_output ? (
                <div 
                  dangerouslySetInnerHTML={{ 
                    __html: results.final_output
                      .replace(/\n/g, '<br />')
                  }}
                  className="break-words overflow-hidden"
                  style={{ 
                    maxWidth: '100%', 
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    wordBreak: 'break-word'
                  }}
                />
              ) : (
                <div 
                  dangerouslySetInnerHTML={{ 
                    __html: results.drafts[results.drafts.length - 1].text
                      .replace(/\n/g, '<br />')
                  }} 
                  className="break-words overflow-hidden"
                  style={{ 
                    maxWidth: '100%', 
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    wordBreak: 'break-word'
                  }}
                />
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="modelDrafts" className="m-0 space-y-6">
            {results.drafts.map((draft, index) => (
              <div key={index} className="border rounded-md p-4">
                <h3 className="font-medium text-gray-900 mb-2">
                  {draft.model.includes('/') ? draft.model.split('/')[1] : draft.model}
                </h3>
                <div className="prose prose-sm max-w-none break-words">
                  <div 
                    dangerouslySetInnerHTML={{ 
                      __html: draft.text
                        .replace(/\n/g, '<br />')
                    }} 
                    className="break-words overflow-hidden"
                    style={{ 
                      maxWidth: '100%', 
                      wordWrap: 'break-word',
                      overflowWrap: 'break-word',
                      wordBreak: 'break-word'
                    }}
                  />
                </div>
              </div>
            ))}
          </TabsContent>
          
          <TabsContent value="performance" className="m-0">
            <div className="space-y-6">
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Processing Metrics</h3>
                <ul className="space-y-2">
                  <li className="flex items-center">
                    <ClockIcon className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-gray-600">Total time: <span className="font-medium">{(results.pipeline_ms! / 1000).toFixed(1)} seconds</span></span>
                  </li>
                  <li className="flex items-center">
                    <TagIcon className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-gray-600">Total tokens: <span className="font-medium">{results.tokens?.toLocaleString()}</span></span>
                  </li>
                  <li className="flex items-center">
                    <DollarSignIcon className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-gray-600">Estimated cost: <span className="font-medium">${results.cost_usd?.toFixed(5)}</span></span>
                  </li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Model Performance</h3>
                <div className="rounded-md border overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Model</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tokens</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Response Time</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {results.drafts.map((draft, index) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {draft.model.includes('/') ? draft.model.split('/')[1] : draft.model}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {/* This is an estimate since we don't have per-model token counts */}
                            ~{Math.floor((results.tokens || 3000) / results.drafts.length).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {/* This is an estimate since we don't have per-model times */}
                            ~{Math.floor((results.pipeline_ms || 30000) / results.drafts.length / 1000).toFixed(1)}s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </TabsContent>
          
          <div className="mt-6 pt-4 border-t border-gray-200 flex justify-between items-center">
            <div className="flex flex-col sm:flex-row sm:space-x-4 text-sm">
              <div className="flex items-center text-gray-500">
                <ClockIcon className="h-4 w-4 mr-1" />
                Total time: <span className="font-medium ml-1">{(results.pipeline_ms! / 1000).toFixed(1)}s</span>
              </div>
              <div className="flex items-center text-gray-500 mt-1 sm:mt-0">
                <DollarSignIcon className="h-4 w-4 mr-1" />
                Cost: <span className="font-medium ml-1">${results.cost_usd?.toFixed(5)}</span>
              </div>
              <div className="flex items-center text-gray-500 mt-1 sm:mt-0">
                <TagIcon className="h-4 w-4 mr-1" />
                Tokens: <span className="font-medium ml-1">{results.tokens?.toLocaleString()}</span>
              </div>
            </div>
            
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <DownloadIcon className="h-4 w-4 mr-1" />
                Save
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <CopyIcon className="h-4 w-4 mr-1" />
                Copy
              </Button>
            </div>
          </div>
        </CardContent>
      </Tabs>
    </Card>
  );
}
