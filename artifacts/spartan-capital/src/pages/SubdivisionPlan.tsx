import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import html2canvas from "html2canvas";
import { useToast } from "@/hooks/use-toast";

export default function SubdivisionPlan() {
  const { toast } = useToast();

  const downloadAsImage = async () => {
    const element = document.getElementById('subdivision-plan');
    if (!element) {
      toast({
        title: "Error",
        description: "Could not find the plan to download",
        variant: "destructive",
      });
      return;
    }
    
    try {
      console.log('Starting download for subdivision plan');
      toast({
        title: "Generating image...",
        description: "Please wait while we create your download",
      });

      const buttons = element.querySelectorAll('[data-download-button]');
      buttons.forEach(btn => (btn as HTMLElement).style.visibility = 'hidden');
      
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: '#FFFFFF',
        logging: false,
        useCORS: true,
        allowTaint: true,
        foreignObjectRendering: false,
        ignoreElements: (element) => {
          return element.hasAttribute('data-download-button');
        },
      });
      
      buttons.forEach(btn => (btn as HTMLElement).style.visibility = 'visible');
      
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'pitt-street-subdivision-plan.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Success!",
        description: "Your subdivision plan has been downloaded",
      });
    } catch (error) {
      console.error('DETAILED ERROR:', error);
      const buttons = element.querySelectorAll('[data-download-button]');
      buttons.forEach(btn => (btn as HTMLElement).style.visibility = 'visible');
      
      toast({
        title: "Download failed",
        description: `Error: ${(error as Error).message || 'Unknown error'}`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen p-8" style={{ background: 'linear-gradient(to bottom, #A8D8E8, #B8E8F8)' }}>
      <div className="max-w-7xl mx-auto">
        {/* Header with Download Button */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-5xl font-bold mb-2" style={{ color: '#8B6914' }}>SPARTAN CAPITAL</h1>
            <p className="text-2xl" style={{ color: '#A0826D' }}>Pitt Street Land Subdivision - North Nowra</p>
            <p className="text-lg mt-1" style={{ color: '#2C3E50' }}>Master Plan with Lot Details</p>
          </div>
          <Button 
            onClick={downloadAsImage}
            style={{ backgroundColor: '#8B6914', color: 'white' }}
            className="hover:opacity-90"
            data-testid="button-download-subdivision"
            data-download-button="true"
          >
            <Download className="h-4 w-4 mr-2" />
            Download Plan
          </Button>
        </div>

        {/* Subdivision Plan Container */}
        <div 
          id="subdivision-plan" 
          className="rounded-lg overflow-hidden shadow-2xl p-8"
          style={{ backgroundColor: 'white' }}
        >
          {/* Plan Title */}
          <div className="mb-6 text-center p-6 rounded-lg" style={{ backgroundColor: '#F8F9FA' }}>
            <h2 className="text-3xl font-bold mb-2" style={{ color: '#8B6914' }}>
              North Nowra Land Subdivision Plan
            </h2>
            <p className="text-lg" style={{ color: '#666' }}>
              Detailed lot layout with dimensions and zoning information
            </p>
          </div>

          {/* Subdivision Map with enhanced border */}
          <div 
            className="rounded-lg overflow-hidden"
            style={{ 
              borderWidth: '4px',
              borderStyle: 'solid',
              borderColor: '#8B6914',
              backgroundColor: 'white'
            }}
          >
            <img 
              src="/attached_assets/subdivision-plan.png"
              alt="Pitt Street Land Subdivision Plan - North Nowra" 
              className="w-full h-auto"
              style={{ display: 'block' }}
            />
          </div>

          {/* Plan Details Footer */}
          <div className="mt-6 grid md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#F8F9FA' }}>
              <div className="text-2xl font-bold mb-1" style={{ color: '#8B6914' }}>R1 & RU2</div>
              <div className="text-sm" style={{ color: '#666' }}>Zoning Classifications</div>
            </div>
            <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#F8F9FA' }}>
              <div className="text-2xl font-bold mb-1" style={{ color: '#8B6914' }}>16m Wide</div>
              <div className="text-sm" style={{ color: '#666' }}>Road Access (existing reserve)</div>
            </div>
            <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#F8F9FA' }}>
              <div className="text-2xl font-bold mb-1" style={{ color: '#8B6914' }}>510-722m²</div>
              <div className="text-sm" style={{ color: '#666' }}>Lot Size Range</div>
            </div>
          </div>
        </div>

        {/* Key Information Panel */}
        <div className="mt-8 rounded-lg shadow-lg p-6" style={{ backgroundColor: 'white' }}>
          <h3 className="text-2xl font-bold mb-4" style={{ color: '#8B6914' }}>Plan Features</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-bold mb-2" style={{ color: '#2C3E50' }}>Location Details</h4>
              <ul className="space-y-1 text-sm" style={{ color: '#666' }}>
                <li>• Pitt Street, North Nowra NSW 2541</li>
                <li>• Connected to existing road network</li>
                <li>• Access via Road 16 Wide and Road 18 Wide</li>
                <li>• Adjacent to Nellore Place and Page Avenue</li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-2" style={{ color: '#2C3E50' }}>Development Features</h4>
              <ul className="space-y-1 text-sm" style={{ color: '#666' }}>
                <li>• Multiple lot sizes for different budgets</li>
                <li>• R1 General Residential and RU2 Rural Landscape zones</li>
                <li>• Green reserve space included in plan</li>
                <li>• Infrastructure ready for development</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
