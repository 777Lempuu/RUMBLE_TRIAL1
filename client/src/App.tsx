import { useState } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import Analyzer from "@/pages/analyzer";
import Explorer from "@/pages/explorer";

function App() {
  const [activeTab, setActiveTab] = useState<'analyzer' | 'explorer'>('analyzer');

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-background">
          <nav className="border-b">
            <div className="container mx-auto px-4">
              <div className="flex gap-2 py-4">
                <Button
                  variant={activeTab === 'analyzer' ? 'default' : 'ghost'}
                  onClick={() => setActiveTab('analyzer')}
                  data-testid="button-tab-analyzer"
                >
                  Analyzer
                </Button>
                <Button
                  variant={activeTab === 'explorer' ? 'default' : 'ghost'}
                  onClick={() => setActiveTab('explorer')}
                  data-testid="button-tab-explorer"
                >
                  Explorer
                </Button>
              </div>
            </div>
          </nav>

          <main className="py-8">
            {activeTab === 'analyzer' ? <Analyzer /> : <Explorer />}
          </main>

          <footer className="border-t py-6 mt-12">
            <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
              Built with computational gastronomy | Data from Monash FODMAP & USDA
            </div>
          </footer>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
