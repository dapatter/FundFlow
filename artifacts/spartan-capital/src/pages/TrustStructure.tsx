import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import diagramImage from "@assets/trust-structure-original.png";

export default function TrustStructure() {
  const { toast } = useToast();

  const downloadAsImage = async () => {
    try {
      toast({
        title: "Downloading...",
        description: "Your diagram is being downloaded",
      });

      const response = await fetch(diagramImage);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = 'trust-structure-diagram.png';
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Success!",
        description: "Your diagram has been downloaded",
      });
    } catch (error) {
      toast({
        title: "Download failed",
        description: `Error: ${(error as Error).message || 'Unknown error'}`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen p-8" style={{ background: 'linear-gradient(to bottom, #F5F5F5, #FFFFFF)' }}>
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-2" style={{ color: '#8B6914' }}>SPARTAN CAPITAL</h1>
          <p className="text-2xl mb-6" style={{ color: '#A0826D' }}>Trust Structure Diagram</p>
          <Button 
            onClick={downloadAsImage}
            style={{ backgroundColor: '#8B6914', color: 'white' }}
            className="hover:opacity-90"
            data-testid="button-download-diagram"
          >
            <Download className="h-4 w-4 mr-2" />
            Download PNG
          </Button>
        </div>

        <div className="flex justify-center p-4">
          <img 
            src={diagramImage} 
            alt="Trust Structure Diagram showing Hachiko Ventures, Southern Highland Investment Trust, and unit holder distribution"
            className="max-w-full h-auto rounded-lg shadow-xl"
            data-testid="trust-structure-image"
          />
        </div>
      </div>
    </div>
  );
}
