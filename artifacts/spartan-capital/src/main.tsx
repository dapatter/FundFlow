import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Initialize Facebook Pixels
async function initFacebookPixel() {
  try {
    const response = await fetch('/api/tracking-config');
    const config = await response.json();
    
    if (typeof window !== 'undefined' && (window as any).fbq) {
      // Initialize first pixel
      if (config.facebookPixelId) {
        (window as any).fbq('init', config.facebookPixelId);
        (window as any).fbq('track', 'PageView');
      }
      
      // Initialize second pixel
      if (config.facebookPixelId2) {
        (window as any).fbq('init', config.facebookPixelId2);
        (window as any).fbq('track', 'PageView');
      }
    }
  } catch (error) {
    console.error('Failed to initialize Facebook Pixel:', error);
  }
}

initFacebookPixel();

createRoot(document.getElementById("root")!).render(<App />);
