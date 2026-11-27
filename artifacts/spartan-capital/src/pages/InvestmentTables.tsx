import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download } from "lucide-react";
import html2canvas from "html2canvas";
import { useToast } from "@/hooks/use-toast";

export default function InvestmentTables() {
  const { toast } = useToast();

  const downloadAsImage = async (elementId: string, filename: string) => {
    const element = document.getElementById(elementId);
    if (!element) {
      toast({
        title: "Error",
        description: "Could not find the table to download",
        variant: "destructive",
      });
      return;
    }
    
    try {
      console.log('Starting download for:', filename);
      toast({
        title: "Generating image...",
        description: "Please wait while we create your download",
      });

      // Hide all download buttons temporarily
      const buttons = element.querySelectorAll('[data-download-button]');
      buttons.forEach(btn => (btn as HTMLElement).style.visibility = 'hidden');
      
      console.log('Calling html2canvas...');
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: '#A8D8E8',
        logging: true,
        useCORS: true,
        allowTaint: true,
        foreignObjectRendering: false,
        ignoreElements: (element) => {
          return element.hasAttribute('data-download-button');
        },
        onclone: (clonedDoc) => {
          console.log('In onclone callback');
          const clonedElement = clonedDoc.getElementById(elementId);
          if (clonedElement) {
            // Remove download buttons
            const downloadButtons = clonedElement.querySelectorAll('[data-download-button]');
            downloadButtons.forEach(btn => btn.remove());
            console.log('Removed', downloadButtons.length, 'buttons');
          }
        },
      });
      
      console.log('Canvas created:', canvas.width, 'x', canvas.height);
      
      // Show buttons again
      buttons.forEach(btn => (btn as HTMLElement).style.visibility = 'visible');
      
      console.log('Creating download link...');
      const dataUrl = canvas.toDataURL('image/png');
      console.log('Data URL created, length:', dataUrl.length);
      
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      console.log('Download triggered');

      toast({
        title: "Success!",
        description: "Your image has been downloaded",
      });
    } catch (error) {
      console.error('DETAILED ERROR:', error);
      console.error('Error name:', (error as Error).name);
      console.error('Error message:', (error as Error).message);
      console.error('Error stack:', (error as Error).stack);
      
      // Show buttons again even on error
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
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-2" style={{ color: '#8B6914' }}>SPARTAN CAPITAL</h1>
          <p className="text-2xl" style={{ color: '#A0826D' }}>Investment Presentation Tables</p>
        </div>

        {/* Cash Flow Table */}
        <Card 
          id="cash-flow-table" 
          className="overflow-hidden border-0 shadow-xl" 
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
        >
          <CardHeader style={{ background: 'linear-gradient(to right, #A8D8E8, #C8E8F8)', borderBottom: '3px solid #8B6914' }}>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl" style={{ color: '#8B6914' }}>36-Month Investment Cash Flow</CardTitle>
              <Button 
                onClick={() => downloadAsImage('cash-flow-table', '36-month-cash-flow')}
                style={{ backgroundColor: '#8B6914', color: 'white' }}
                className="hover:opacity-90"
                data-testid="button-download-cashflow"
                data-download-button="true"
              >
                <Download className="h-4 w-4 mr-2" />
                Download PNG
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#8B6914', color: 'white' }}>
                    <th className="px-4 py-3 text-center font-bold border border-gray-300">Month</th>
                    <th className="px-4 py-3 text-center font-bold border border-gray-300">Date</th>
                    <th className="px-4 py-3 text-center font-bold border border-gray-300">Flow of Money</th>
                    <th className="px-4 py-3 text-center font-bold border border-gray-300">Action</th>
                    <th className="px-4 py-3 text-center font-bold border border-gray-300">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Month 1-5 */}
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">1</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Feb-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold" style={{ color: '#2C5F2D' }}>$2,500,000</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Initial Subscription</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">2</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Mar-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">3</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Apr-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">4</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">May-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Preliminaries</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">5</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jun-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>

                  {/* Month 6-12 */}
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">6</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jul-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$100,000</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Interest 6 mths</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">7</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Aug-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">8%pa</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">8</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Sep-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">9</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Oct-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">10</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Nov-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">11</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Dec-26</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">12</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jan-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$100,000</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Interest 6 months</td>
                  </tr>

                  {/* Month 13-19 (Construction Stage 1) */}
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">13</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Feb-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Construction Stage 1</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">14</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Mar-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">15</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Apr-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>

                  {/* Month 16-19 (Settlement Stage 1) */}
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">16</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">May-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Settlement Stage 1</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">17</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jun-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">18</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jul-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$100,000</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Interest 6 Mths</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">19</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Aug-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$483,811</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Profit Share Stage 1</td>
                  </tr>

                  {/* Month 20-23 (Construction Stage 2) */}
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">20</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Sep-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Construction Stage 2</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">21</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Oct-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">22</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Nov-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">23</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Dec-27</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>

                  {/* Month 24-26 (Final Payments) */}
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">24</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jan-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$100,000</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Interest Final</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">25</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Feb-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$135,709</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Profit Share Stage 2</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">26</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Mar-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$2,500,000</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Return of Capital</td>
                  </tr>

                  {/* Month 27-32 (Construction Stage 3) */}
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">27</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Apr-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">28</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">May-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">29</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jun-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Construction Stage 3</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">30</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jul-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">31</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Aug-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">32</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Sep-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>

                  {/* Month 33-36 (Settlement Stage 3) */}
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">33</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Oct-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">34</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Nov-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">35</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Dec-28</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Settlement Stage 3</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 text-center">36</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">Jan-29</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$693,709</td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2">Profit Share Final</td>
                  </tr>

                  {/* IRR Row */}
                  <tr style={{ backgroundColor: '#8B6914', color: 'white' }}>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2"></td>
                    <td className="border border-gray-300 px-4 py-2 text-center font-bold">IRR</td>
                    <td className="border border-gray-300 px-4 py-2 text-center font-bold text-xl">26.81%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Investment Details */}
        <Card 
          id="investment-details-table" 
          className="overflow-hidden border-0 shadow-xl" 
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
        >
          <CardHeader style={{ background: 'linear-gradient(to right, #A8D8E8, #C8E8F8)', borderBottom: '3px solid #8B6914' }}>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl" style={{ color: '#8B6914' }}>Investment Details & Returns</CardTitle>
              <Button 
                onClick={() => downloadAsImage('investment-details-table', 'investment-details')}
                style={{ backgroundColor: '#8B6914', color: 'white' }}
                className="hover:opacity-90"
                data-testid="button-download-details"
                data-download-button="true"
              >
                <Download className="h-4 w-4 mr-2" />
                Download PNG
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <h3 className="font-bold text-xl mb-4" style={{ color: '#8B6914' }}>Revenue ($'000)</h3>
                  <table className="w-full text-sm">
                    <tbody>
                      <tr className="border-b border-gray-300">
                        <td className="py-3 font-medium">Gross Revenue Less</td>
                        <td className="text-right py-3 font-semibold">26,650</td>
                      </tr>
                      <tr className="border-b border-gray-300">
                        <td className="py-3 font-medium">GST & Commission</td>
                        <td className="text-right py-3 font-semibold text-red-700">(3,222)</td>
                      </tr>
                      <tr className="border-b-2" style={{ borderColor: '#8B6914' }}>
                        <td className="py-3 font-bold" style={{ color: '#8B6914' }}>Net Revenue</td>
                        <td className="text-right py-3 font-bold text-lg" style={{ color: '#8B6914' }}>23,427</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="font-bold text-xl mb-4" style={{ color: '#8B6914' }}>Equity Use of Funds</h3>
                  <table className="w-full text-sm">
                    <tbody>
                      <tr className="border-b border-gray-300">
                        <td className="py-3 font-medium">DA & Opp Works</td>
                        <td className="text-right py-3 font-semibold">920</td>
                      </tr>
                      <tr className="border-b border-gray-300">
                        <td className="py-3 font-medium">Land Deposit @ 35%</td>
                        <td className="text-right py-3 font-semibold">796</td>
                      </tr>
                      <tr className="border-b border-gray-300">
                        <td className="py-3 font-medium">Stamp Duty</td>
                        <td className="text-right py-3 font-semibold">216</td>
                      </tr>
                      <tr className="border-b border-gray-300">
                        <td className="py-3 font-medium">GST</td>
                        <td className="text-right py-3 font-semibold">227</td>
                      </tr>
                      <tr className="border-b border-gray-300">
                        <td className="py-3 font-medium">Initial Pre-Purchase DD Capital</td>
                        <td className="text-right py-3 font-semibold">165</td>
                      </tr>
                      <tr className="border-b border-gray-300">
                        <td className="py-3 font-medium">Professional Fees @ 7%</td>
                        <td className="text-right py-3 font-semibold">175</td>
                      </tr>
                      <tr className="border-b-2" style={{ borderColor: '#8B6914' }}>
                        <td className="py-3 font-bold" style={{ color: '#8B6914' }}>Equity Unit Holders Contribution</td>
                        <td className="text-right py-3 font-bold text-lg" style={{ color: '#8B6914' }}>2,500</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-xl mb-4" style={{ color: '#8B6914' }}>Equity Unit Holder Distribution</h3>
                <p className="text-sm leading-relaxed text-gray-700">
                  This is an outstanding opportunity to invest and hold real estate securely, with security and achieve
                  an excellent return on invested capital. The Trust returns your initial invested capital at the
                  completion of sales in stage 2 approximately 24-36 months, plus you receive a profit share over the
                  entire three stages of the development.
                </p>
                <div className="space-y-2 text-sm bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-lg border-2" style={{ borderColor: '#8B6914' }}>
                  <p className="font-medium">Invest $200k in month 6 receive $8,000</p>
                  <p className="font-medium">In month 12 receive $8,000</p>
                  <p className="font-medium">In month 18 receive $8,000</p>
                  <p className="font-medium">In month 19 receive $38,705</p>
                  <p className="font-medium">In month 24 receive $8,000</p>
                  <p className="font-medium">In month 25 receive $10,856</p>
                  <p className="font-medium">In month 24 receive $200,000 (capital returned)</p>
                  <p className="font-medium">In month 36 receive $58,500</p>
                </div>
                <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#8B6914', color: 'white' }}>
                  <p className="font-bold text-2xl">IRR: 26.81%</p>
                  <p className="text-sm mt-1">Mortgage backed secured investment</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pitt Street Land Subdivision Table */}
        <Card 
          id="pitt-street-table" 
          className="overflow-hidden border-0 shadow-xl" 
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
        >
          <CardHeader style={{ background: 'linear-gradient(to right, #A8D8E8, #C8E8F8)', borderBottom: '3px solid #8B6914' }}>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl" style={{ color: '#8B6914' }}>Pitt Street LAND SUBDIVISION</CardTitle>
                <p className="text-sm mt-1" style={{ color: '#A0826D' }}>Southern Highland Investment Trust</p>
              </div>
              <Button 
                onClick={() => downloadAsImage('pitt-street-table', 'pitt-street-subdivision')}
                style={{ backgroundColor: '#8B6914', color: 'white' }}
                className="hover:opacity-90"
                data-testid="button-download-pittstreet"
                data-download-button="true"
              >
                <Download className="h-4 w-4 mr-2" />
                Download PNG
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#8B6914', color: 'white' }}>
                    <th className="border border-gray-300 px-4 py-3 text-left font-bold"></th>
                    <th className="border border-gray-300 px-4 py-3 text-center font-bold">Stage 1</th>
                    <th className="border border-gray-300 px-4 py-3 text-center font-bold">Stage 2</th>
                    <th className="border border-gray-300 px-4 py-3 text-center font-bold">Stage 3</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Income Section */}
                  <tr style={{ backgroundColor: '#A8D8E8', color: '#2C3E50' }}>
                    <td colSpan={4} className="border border-gray-300 px-4 py-2 font-bold text-lg">Income</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Land Sales</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$10,375,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$8,400,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$8,500,000</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Sales Commission</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$342,375</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$277,200</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$280,500</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">GST</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$912,057</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$738,436</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$747,227</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8', fontWeight: 'bold' }}>
                    <td className="border-2 px-4 py-3 font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>Net Sales Income</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$9,120,568</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$7,384,364</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$7,472,273</td>
                  </tr>
                  
                  {/* Costs Section */}
                  <tr style={{ backgroundColor: '#A8D8E8', color: '#2C3E50' }}>
                    <td colSpan={4} className="border border-gray-300 px-4 py-2 font-bold text-lg">Costs</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Total Development Costs</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$4,750,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$3,800,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$4,000,000</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Senior Debt Interest</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$632,300</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$380,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$380,000</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Equity Interest</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$250,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$0</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$0</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8', fontWeight: 'bold' }}>
                    <td className="border-2 px-4 py-3 font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>Total Costs</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$5,632,300</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$4,180,000</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$4,380,000</td>
                  </tr>

                  {/* Pre Tax Profit and Distribution */}
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 font-bold">Pre Tax Profit</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-bold">$3,488,268</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-bold">$3,204,364</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-bold">$3,092,273</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Repay bal senior debt</td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$2,500,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right"></td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Return Equity</td>
                    <td className="border border-gray-300 px-4 py-2 text-right"></td>
                    <td className="border border-gray-300 px-4 py-2 text-right text-red-700 font-semibold">-$1,573,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">$0</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8', fontWeight: 'bold' }}>
                    <td className="border-2 px-4 py-3 font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>Available for distribution</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$988,268</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$1,631,364</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$3,092,273</td>
                  </tr>

                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border-2 px-4 py-3 font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>Distribute to Equity Unit Holders</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$197,654</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$326,273</td>
                    <td className="border-2 px-4 py-3 text-right font-bold" style={{ borderColor: '#8B6914', color: '#8B6914' }}>$618,455</td>
                  </tr>

                  {/* Total Income to Equity Unitholders */}
                  <tr style={{ backgroundColor: '#A8D8E8', color: '#2C3E50' }}>
                    <td colSpan={4} className="border border-gray-300 px-4 py-2 font-bold text-lg">Total Income to Equity Unitholders</td>
                  </tr>
                  <tr style={{ backgroundColor: '#E8F4F8' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Interest</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$250,000</td>
                    <td className="border border-gray-300 px-4 py-2 text-right"></td>
                    <td className="border border-gray-300 px-4 py-2 text-right"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FCFE' }}>
                    <td className="border border-gray-300 px-4 py-2 font-medium">Pre tax Profit</td>
                    <td className="border border-gray-300 px-4 py-2 text-right font-semibold">$1,142,381</td>
                    <td className="border border-gray-300 px-4 py-2 text-right"></td>
                    <td className="border border-gray-300 px-4 py-2 text-right"></td>
                  </tr>
                  <tr style={{ backgroundColor: '#8B6914', color: 'white' }}>
                    <td className="border border-gray-300 px-4 py-3"></td>
                    <td className="border border-gray-300 px-4 py-3 text-right font-bold text-xl">$1,392,381</td>
                    <td className="border border-gray-300 px-4 py-3 text-right"></td>
                    <td className="border border-gray-300 px-4 py-3 text-right"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Trust Structure Diagram */}
        <Card 
          id="trust-structure" 
          className="overflow-hidden border-0 shadow-xl" 
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
        >
          <CardHeader style={{ background: 'linear-gradient(to right, #A8D8E8, #C8E8F8)', borderBottom: '3px solid #8B6914' }}>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl" style={{ color: '#8B6914' }}>Investment Trust Structure</CardTitle>
              <Button 
                onClick={() => downloadAsImage('trust-structure', 'trust-structure-diagram')}
                style={{ backgroundColor: '#8B6914', color: 'white' }}
                className="hover:opacity-90"
                data-testid="button-download-structure"
                data-download-button="true"
              >
                <Download className="h-4 w-4 mr-2" />
                Download PNG
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="space-y-6">
              {/* Trust Header */}
              <div className="text-center p-6 rounded-lg" style={{ backgroundColor: '#8B6914', color: 'white' }}>
                <h3 className="text-2xl font-bold mb-2">Southern Highland Investment Trust</h3>
                <p className="text-sm">Pitt Street Land Subdivision - North Nowra</p>
              </div>

              {/* Structure Diagram */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Left Column - Equity Unit Holders */}
                <div className="space-y-4">
                  <div className="p-6 rounded-lg border-2" style={{ backgroundColor: '#E8F4F8', borderColor: '#8B6914' }}>
                    <h4 className="text-xl font-bold mb-4 text-center" style={{ color: '#8B6914' }}>Equity Unit Holders</h4>
                    <div className="space-y-3">
                      <div className="p-4 rounded-lg" style={{ backgroundColor: 'white' }}>
                        <p className="font-bold text-lg" style={{ color: '#2C3E50' }}>Investment Amount</p>
                        <p className="text-2xl font-bold" style={{ color: '#8B6914' }}>$2,500,000</p>
                      </div>
                      <div className="p-4 rounded-lg" style={{ backgroundColor: 'white' }}>
                        <p className="font-semibold mb-2" style={{ color: '#2C3E50' }}>Returns:</p>
                        <ul className="text-sm space-y-1" style={{ color: '#666' }}>
                          <li>• 8% p.a. interest (paid 6-monthly)</li>
                          <li>• Profit share: 20% of available distribution</li>
                          <li>• Capital returned after Stage 2</li>
                          <li>• IRR: 26.81%</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Developer Units */}
                <div className="space-y-4">
                  <div className="p-6 rounded-lg border-2" style={{ backgroundColor: '#F8F9FA', borderColor: '#A0826D' }}>
                    <h4 className="text-xl font-bold mb-4 text-center" style={{ color: '#A0826D' }}>Developer Units</h4>
                    <div className="space-y-3">
                      <div className="p-4 rounded-lg" style={{ backgroundColor: 'white', border: '2px solid #A0826D' }}>
                        <p className="font-bold text-sm mb-2" style={{ color: '#A0826D' }}>Developer Entity:</p>
                        <p className="font-bold text-base leading-tight" style={{ color: '#2C3E50' }}>
                          Black Cobra Capital and Investments Pty Ltd ATF The Black Cobra Trust
                        </p>
                        <p className="text-sm mt-2" style={{ color: '#666' }}>ACN 616 153 407</p>
                      </div>
                      <div className="p-4 rounded-lg" style={{ backgroundColor: 'white' }}>
                        <p className="font-semibold mb-2" style={{ color: '#2C3E50' }}>Responsibilities:</p>
                        <ul className="text-sm space-y-1" style={{ color: '#666' }}>
                          <li>• Project management & execution</li>
                          <li>• Development approvals & works</li>
                          <li>• Construction oversight</li>
                          <li>• Profit share: 80% of available distribution</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Distribution Summary */}
              <div className="p-6 rounded-lg" style={{ backgroundColor: '#E8F4F8', border: '2px solid #8B6914' }}>
                <h4 className="text-lg font-bold mb-4 text-center" style={{ color: '#8B6914' }}>Profit Distribution Model</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="text-center p-4 rounded-lg" style={{ backgroundColor: 'white' }}>
                    <p className="text-sm mb-1" style={{ color: '#666' }}>Equity Unit Holders</p>
                    <p className="text-3xl font-bold" style={{ color: '#8B6914' }}>20%</p>
                    <p className="text-xs mt-1" style={{ color: '#666' }}>of profit distribution</p>
                  </div>
                  <div className="text-center p-4 rounded-lg" style={{ backgroundColor: 'white' }}>
                    <p className="text-sm mb-1" style={{ color: '#666' }}>Developer Units</p>
                    <p className="text-3xl font-bold" style={{ color: '#A0826D' }}>80%</p>
                    <p className="text-xs mt-1" style={{ color: '#666' }}>of profit distribution</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
