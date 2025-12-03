import React, { useEffect, useRef, useState } from 'react';

interface GoogleMapProps {
  address: string;
  height?: string;
  className?: string;
}

declare global {
  interface Window {
    google: any;
    initMap: () => void;
  }
}

const GoogleMap: React.FC<GoogleMapProps> = ({ address, height = '400px', className = '' }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [marker, setMarker] = useState<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [iframeError, setIframeError] = useState(false);

  // Load Google Maps script
  useEffect(() => {
    // Check if script is already loaded
    if (window.google && window.google.maps) {
      setIsLoaded(true);
      return;
    }

    // Check if script is already in the document
    const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
    if (existingScript) {
      existingScript.addEventListener('load', () => setIsLoaded(true));
      return;
    }

    // Get API key from environment variable or use a default
    const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || '';
    
    if (!apiKey) {
      console.warn('Google Maps API key not found. Please set REACT_APP_GOOGLE_MAPS_API_KEY in your .env file');
      setError('Google Maps API key chưa được cấu hình');
      return;
    }

    // Create and append script
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&language=vi`;
    script.async = true;
    script.defer = true;
    script.onload = () => setIsLoaded(true);
    script.onerror = () => {
      setError('Không thể tải Google Maps');
    };
    document.head.appendChild(script);

    return () => {
      // Cleanup: remove script if component unmounts
      // Note: We don't remove it to avoid reloading on remount
    };
  }, []);

  // Initialize map
  useEffect(() => {
    if (!isLoaded || !mapRef.current || !window.google) return;

    // Initialize map centered on Vietnam
    const defaultCenter = { lat: 10.8231, lng: 106.6297 }; // Ho Chi Minh City
    const newMap = new window.google.maps.Map(mapRef.current, {
      center: defaultCenter,
      zoom: 13,
      mapTypeControl: true,
      streetViewControl: true,
      fullscreenControl: true,
    });

    setMap(newMap);
  }, [isLoaded]);

  // Geocode address and update map
  useEffect(() => {
    if (!map || !address.trim() || !window.google) return;

    const geocoder = new window.google.maps.Geocoder();
    
    geocoder.geocode({ address: address, region: 'VN' }, (results: any[], status: string) => {
      if (status === 'OK' && results && results.length > 0) {
        const location = results[0].geometry.location;
        
        // Center map on the location
        map.setCenter(location);
        map.setZoom(15);

        // Remove existing marker
        if (marker) {
          marker.setMap(null);
        }

        // Create new marker
        const newMarker = new window.google.maps.Marker({
          position: location,
          map: map,
          title: address,
          animation: window.google.maps.Animation.DROP,
        });

        // Add info window
        const infoWindow = new window.google.maps.InfoWindow({
          content: `<div style="padding: 8px;"><strong>${address}</strong></div>`,
        });

        newMarker.addListener('click', () => {
          infoWindow.open(map, newMarker);
        });

        setMarker(newMarker);
        setError(null);
      } else {
        setError('Không tìm thấy địa điểm trên bản đồ');
        // Reset to default center if geocoding fails
        map.setCenter({ lat: 10.8231, lng: 106.6297 });
        map.setZoom(13);
      }
    });
  }, [map, address]);

  // Show interactive map preview with link to Google Maps
  if (address && address.trim()) {
    const encodedAddress = encodeURIComponent(address);
    const googleMapsLink = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
    const mapUrl = `https://maps.google.com/maps?q=${encodedAddress}&hl=vi&z=15&output=embed`;
    
    return (
      <div 
        className={`google-map-embed ${className}`}
        style={{ 
          height, 
          width: '100%',
          borderRadius: '8px',
          overflow: 'hidden',
          border: '1px solid #ddd',
          position: 'relative',
          backgroundColor: '#f5f5f5'
        }}
      >
        {/* Try iframe first */}
        {!iframeError && (
          <iframe
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            src={mapUrl}
            title="Bản đồ địa điểm"
            onError={() => setIframeError(true)}
          />
        )}
        
        {/* Fallback preview if iframe fails */}
        {iframeError && (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              textAlign: 'center',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white'
            }}
          >
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📍</div>
            <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '8px' }}>
              {address}
            </div>
            <div style={{ fontSize: '14px', marginBottom: '20px', opacity: 0.9 }}>
              Nhấn nút bên dưới để xem trên Google Maps
            </div>
            <a 
              href={googleMapsLink}
              target="_blank"
              rel="noopener noreferrer"
              style={{ 
                color: 'white', 
                textDecoration: 'none', 
                fontWeight: '600',
                padding: '12px 24px',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                border: '2px solid white',
                display: 'inline-block',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)';
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              Mở trong Google Maps →
            </a>
          </div>
        )}
        
        {/* Always show link button overlay */}
        <div style={{
          position: 'absolute',
          bottom: '10px',
          right: '10px',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          padding: '8px 12px',
          borderRadius: '4px',
          fontSize: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          zIndex: 10
        }}>
          <a 
            href={googleMapsLink}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#1976d2', textDecoration: 'none', fontWeight: '500' }}
          >
            Mở trong Google Maps →
          </a>
        </div>
      </div>
    );
  }

  // Show error message if no address provided
  if (!address || !address.trim()) {
    return (
      <div 
        className={`google-map-error ${className}`}
        style={{ 
          height, 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center',
          backgroundColor: '#f5f5f5',
          border: '1px solid #ddd',
          borderRadius: '8px',
          color: '#666',
          padding: '20px',
          textAlign: 'center'
        }}
      >
        <div style={{ marginBottom: '10px', fontSize: '14px' }}>📍 Nhập địa chỉ để xem bản đồ</div>
      </div>
    );
  }

  // Fallback: Show loading or error state
  return (
    <div 
      ref={mapRef} 
      className={`google-map ${className}`}
      style={{ 
        height, 
        width: '100%',
        borderRadius: '8px',
        overflow: 'hidden',
        border: '1px solid #ddd',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f5f5f5'
      }} 
    >
      {error ? (
        <div style={{ color: '#666', fontSize: '14px' }}>⚠️ {error}</div>
      ) : (
        <div style={{ color: '#666', fontSize: '14px' }}>Đang tải bản đồ...</div>
      )}
    </div>
  );
};

export default GoogleMap;

