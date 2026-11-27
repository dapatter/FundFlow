import { Button } from "@/components/ui/button";
import { Download, Home, School, Coffee, Hotel, ShoppingCart, MapPin, TrendingUp, Building2 } from "lucide-react";
import html2canvas from "html2canvas";
import { useToast } from "@/hooks/use-toast";

export default function NorthNowraInfographic() {
  const { toast } = useToast();

  const downloadAsImage = async (elementId: string, filename: string) => {
    const element = document.getElementById(elementId);
    if (!element) {
      toast({
        title: "Error",
        description: "Could not find the infographic to download",
        variant: "destructive",
      });
      return;
    }
    
    try {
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
        onclone: (clonedDoc) => {
          const clonedElement = clonedDoc.getElementById(elementId);
          if (clonedElement) {
            clonedElement.className = '';
          }
        },
      });
      
      buttons.forEach(btn => (btn as HTMLElement).style.visibility = 'visible');
      
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Success!",
        description: "Your infographic has been downloaded",
      });
    } catch (error) {
      console.error('Download error:', error);
      const buttons = element.querySelectorAll('[data-download-button]');
      buttons.forEach(btn => (btn as HTMLElement).style.visibility = 'visible');
      
      toast({
        title: "Download failed",
        description: `Error: ${(error as Error).message || 'Unknown error'}`,
        variant: "destructive",
      });
    }
  };

  const packages = [
    {
      title: "Entry-Level Package",
      price: "$650,000 - $750,000",
      bedrooms: 3,
      bathrooms: 2,
      garage: 1,
      landSize: "450-550m²",
      image: "/attached_assets/stock_images/small_modern_austral_5d6ad146.jpg",
      features: ["Single storey", "Modern kitchen", "Energy efficient", "Landscaped front"]
    },
    {
      title: "Mid-Range Package",
      price: "$750,000 - $850,000",
      bedrooms: 4,
      bathrooms: 2,
      garage: 2,
      landSize: "500-650m²",
      image: "/attached_assets/stock_images/two_storey_family_ho_bef737e3.jpg",
      features: ["Family layout", "Walk-in robe", "Alfresco area", "Smart home ready"]
    },
    {
      title: "Premium Package",
      price: "$850,000+",
      bedrooms: 4,
      bathrooms: 2.5,
      garage: 2,
      landSize: "650-800m²",
      image: "/attached_assets/stock_images/luxury_executive_hom_632738a7.jpg",
      features: ["Luxury finishes", "Butler's pantry", "Home theatre", "$50k upgrades"]
    }
  ];

  const amenities = [
    { icon: School, name: "North Nowra Public School", distance: "1.5km", color: "#8B6914" },
    { icon: School, name: "Bomaderry High School", distance: "3km", color: "#8B6914" },
    { icon: Coffee, name: "Neck of the Woods Cafe", distance: "2km", color: "#A0826D" },
    { icon: Coffee, name: "Flame Woodfire Pizzeria", distance: "2km", color: "#A0826D" },
    { icon: Hotel, name: "Quest Nowra", distance: "4km", color: "#5A8FA8" },
    { icon: ShoppingCart, name: "Nowra CBD Shopping", distance: "3.5km", color: "#7BA8BC" },
    { icon: MapPin, name: "Shoalhaven Zoo", distance: "1km", color: "#4A7A8E" },
    { icon: MapPin, name: "Bomaderry Railway Station", distance: "3km", color: "#4A7A8E" }
  ];

  return (
    <div className="min-h-screen p-8" style={{ background: 'linear-gradient(to bottom, #A8D8E8, #B8E8F8)' }}>
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Page Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-2" style={{ color: '#8B6914' }}>SPARTAN CAPITAL</h1>
          <p className="text-2xl" style={{ color: '#A0826D' }}>North Nowra Investment Opportunity</p>
          <p className="text-lg mt-2" style={{ color: '#2C3E50' }}>NSW 2541 - Comparable Market Analysis</p>
        </div>

        {/* House & Land Packages Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold" style={{ color: '#8B6914' }}>House & Land Packages</h2>
            <Button 
              onClick={() => downloadAsImage('packages-infographic', 'north-nowra-house-land-packages.png')}
              style={{ backgroundColor: '#8B6914', color: 'white' }}
              className="hover:opacity-90"
              data-testid="button-download-packages"
              data-download-button="true"
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>

          <div 
            id="packages-infographic"
            className="rounded-lg shadow-2xl p-8"
            style={{ backgroundColor: 'white' }}
          >
            {/* Market Overview Stats */}
            <div className="mb-8 p-6 rounded-lg" style={{ backgroundColor: '#F8F9FA', border: '2px solid #8B6914' }}>
              <h3 className="text-2xl font-bold mb-4" style={{ color: '#8B6914' }}>North Nowra Market Overview 2025</h3>
              <div className="grid md:grid-cols-4 gap-6">
                <div className="text-center">
                  <TrendingUp className="h-8 w-8 mx-auto mb-2" style={{ color: '#8B6914' }} />
                  <div className="text-3xl font-bold" style={{ color: '#2C3E50' }}>$720,000</div>
                  <div className="text-sm" style={{ color: '#666' }}>Median House Price</div>
                </div>
                <div className="text-center">
                  <Building2 className="h-8 w-8 mx-auto mb-2" style={{ color: '#8B6914' }} />
                  <div className="text-3xl font-bold" style={{ color: '#2C3E50' }}>115</div>
                  <div className="text-sm" style={{ color: '#666' }}>Sales (12 months)</div>
                </div>
                <div className="text-center">
                  <Home className="h-8 w-8 mx-auto mb-2" style={{ color: '#8B6914' }} />
                  <div className="text-3xl font-bold" style={{ color: '#2C3E50' }}>51 days</div>
                  <div className="text-sm" style={{ color: '#666' }}>Average Days on Market</div>
                </div>
                <div className="text-center">
                  <TrendingUp className="h-8 w-8 mx-auto mb-2" style={{ color: '#8B6914' }} />
                  <div className="text-3xl font-bold" style={{ color: '#2C3E50' }}>+0.70%</div>
                  <div className="text-sm" style={{ color: '#666' }}>Annual Growth</div>
                </div>
              </div>
            </div>

            {/* Package Comparison */}
            <div className="grid md:grid-cols-3 gap-6">
              {packages.map((pkg, index) => (
                <div 
                  key={index}
                  className="rounded-lg border-2 overflow-hidden"
                  style={{ 
                    borderColor: index === 1 ? '#8B6914' : '#D4D4D4',
                    backgroundColor: index === 1 ? 'rgba(139, 105, 20, 0.05)' : 'white'
                  }}
                >
                  {/* Property Image */}
                  <div className="w-full h-48 overflow-hidden">
                    <img 
                      src={pkg.image}
                      alt={pkg.title}
                      className="w-full h-full object-cover"
                      style={{ display: 'block' }}
                    />
                  </div>

                  <div className="p-6">
                    <div className="mb-4">
                      <h3 className="text-xl font-bold mb-2" style={{ color: '#8B6914' }}>{pkg.title}</h3>
                      <div className="text-3xl font-bold" style={{ color: '#2C3E50' }}>{pkg.price}</div>
                    </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: '#E5E5E5' }}>
                      <span style={{ color: '#666' }}>Bedrooms</span>
                      <span className="font-bold" style={{ color: '#2C3E50' }}>{pkg.bedrooms}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: '#E5E5E5' }}>
                      <span style={{ color: '#666' }}>Bathrooms</span>
                      <span className="font-bold" style={{ color: '#2C3E50' }}>{pkg.bathrooms}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: '#E5E5E5' }}>
                      <span style={{ color: '#666' }}>Garage</span>
                      <span className="font-bold" style={{ color: '#2C3E50' }}>{pkg.garage} car</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: '#E5E5E5' }}>
                      <span style={{ color: '#666' }}>Land Size</span>
                      <span className="font-bold" style={{ color: '#2C3E50' }}>{pkg.landSize}</span>
                    </div>
                  </div>

                    <div>
                      <h4 className="font-bold mb-2" style={{ color: '#8B6914' }}>Key Features:</h4>
                      <ul className="space-y-1">
                        {pkg.features.map((feature, fIndex) => (
                          <li key={fIndex} className="text-sm" style={{ color: '#666' }}>
                            • {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Active Builders */}
            <div className="mt-8 p-6 rounded-lg" style={{ backgroundColor: '#F8F9FA' }}>
              <h3 className="text-xl font-bold mb-4" style={{ color: '#8B6914' }}>Active Builders in Area</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg" style={{ backgroundColor: 'white' }}>
                  <div className="font-bold" style={{ color: '#2C3E50' }}>G.J. Gardner Homes</div>
                  <div className="text-sm" style={{ color: '#666' }}>150+ designs • (02) 4422 9400</div>
                </div>
                <div className="p-4 rounded-lg" style={{ backgroundColor: 'white' }}>
                  <div className="font-bold" style={{ color: '#2C3E50' }}>Stroud Homes</div>
                  <div className="text-sm" style={{ color: '#666' }}>Award-winning designs</div>
                </div>
                <div className="p-4 rounded-lg" style={{ backgroundColor: 'white' }}>
                  <div className="font-bold" style={{ color: '#2C3E50' }}>McDonald Jones</div>
                  <div className="text-sm" style={{ color: '#666' }}>Turn-key packages</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Area Amenities Map Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold" style={{ color: '#8B6914' }}>Area Amenities & Location</h2>
            <Button 
              onClick={() => downloadAsImage('amenities-infographic', 'north-nowra-amenities-map.png')}
              style={{ backgroundColor: '#8B6914', color: 'white' }}
              className="hover:opacity-90"
              data-testid="button-download-amenities"
              data-download-button="true"
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>

          <div 
            id="amenities-infographic"
            className="rounded-lg shadow-2xl p-8"
            style={{ backgroundColor: 'white' }}
          >
            {/* Location Header */}
            <div className="mb-8 text-center p-6 rounded-lg" style={{ backgroundColor: '#F8F9FA' }}>
              <h3 className="text-2xl font-bold mb-2" style={{ color: '#8B6914' }}>North Nowra, NSW 2541</h3>
              <div className="flex items-center justify-center gap-8 text-lg" style={{ color: '#666' }}>
                <div>📍 160km from Sydney</div>
                <div>🌊 Shoalhaven River Location</div>
                <div>👨‍👩‍👧‍👦 Population: ~5,800</div>
              </div>
            </div>

            {/* Map Visualization */}
            <div className="grid md:grid-cols-2 gap-8 mb-8">
              {/* Left: Map Image */}
              <div 
                className="rounded-lg overflow-hidden"
                style={{ 
                  border: '3px solid #8B6914',
                  minHeight: '400px'
                }}
              >
                <img 
                  src="/attached_assets/image_1763354472326.png"
                  alt="Aerial view of North Nowra and Shoalhaven River"
                  className="w-full h-full object-cover"
                  style={{ display: 'block', minHeight: '400px' }}
                />
              </div>

              {/* Right: Amenities List */}
              <div className="space-y-3">
                <h4 className="text-xl font-bold mb-4" style={{ color: '#8B6914' }}>Nearby Facilities</h4>
                {amenities.map((amenity, index) => {
                  const Icon = amenity.icon;
                  return (
                    <div 
                      key={index}
                      className="flex items-center gap-4 p-4 rounded-lg"
                      style={{ backgroundColor: '#F8F9FA' }}
                    >
                      <div 
                        className="p-3 rounded-lg"
                        style={{ backgroundColor: amenity.color, color: 'white' }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="font-bold" style={{ color: '#2C3E50' }}>{amenity.name}</div>
                        <div className="text-sm" style={{ color: '#666' }}>{amenity.distance} away</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Additional Info Cards */}
            <div className="grid md:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#F8F9FA' }}>
                <School className="h-8 w-8 mx-auto mb-2" style={{ color: '#8B6914' }} />
                <div className="font-bold" style={{ color: '#2C3E50' }}>Education</div>
                <div className="text-sm" style={{ color: '#666' }}>K-12 schools nearby</div>
              </div>
              <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#F8F9FA' }}>
                <Coffee className="h-8 w-8 mx-auto mb-2" style={{ color: '#8B6914' }} />
                <div className="font-bold" style={{ color: '#2C3E50' }}>Dining</div>
                <div className="text-sm" style={{ color: '#666' }}>Cafes & restaurants</div>
              </div>
              <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#F8F9FA' }}>
                <ShoppingCart className="h-8 w-8 mx-auto mb-2" style={{ color: '#8B6914' }} />
                <div className="font-bold" style={{ color: '#2C3E50' }}>Shopping</div>
                <div className="text-sm" style={{ color: '#666' }}>Nowra CBD 3.5km</div>
              </div>
              <div className="p-4 rounded-lg text-center" style={{ backgroundColor: '#F8F9FA' }}>
                <MapPin className="h-8 w-8 mx-auto mb-2" style={{ color: '#8B6914' }} />
                <div className="font-bold" style={{ color: '#2C3E50' }}>Transport</div>
                <div className="text-sm" style={{ color: '#666' }}>Railway 3km</div>
              </div>
            </div>

            {/* Area Highlights */}
            <div className="mt-8 p-6 rounded-lg" style={{ backgroundColor: '#F8F9FA', border: '2px solid #8B6914' }}>
              <h3 className="text-xl font-bold mb-4" style={{ color: '#8B6914' }}>Why North Nowra?</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <div className="font-bold mb-2" style={{ color: '#2C3E50' }}>Family-Friendly</div>
                  <ul className="space-y-1 text-sm" style={{ color: '#666' }}>
                    <li>• 70% owner-occupied homes</li>
                    <li>• Safe, established community</li>
                    <li>• 25 parks & recreation areas</li>
                  </ul>
                </div>
                <div>
                  <div className="font-bold mb-2" style={{ color: '#2C3E50' }}>Strong Investment</div>
                  <ul className="space-y-1 text-sm" style={{ color: '#666' }}>
                    <li>• 10% premium over general Nowra</li>
                    <li>• Growing professional demographic</li>
                    <li>• Riverside location advantage</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
