import React, { useEffect, useRef, useState } from 'react';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import ScaleBar from '@arcgis/core/widgets/ScaleBar';
import { useLanguage } from '../App';

/**
 * MapComponent - Renders a full-height ArcGIS Map
 * centered on Bahrain.
 * Now includes a custom Scale and Coordinate overlay.
 */
const MapComponent = ({ onViewReady }) => {
  const { language, t } = useLanguage();
  const mapDiv = useRef(null);
  const [mapInfo, setMapInfo] = useState({
    x: "0.000",
    y: "0.000",
    scale: 0
  });
  const [view, setView] = useState(null);

  const isAR = language === 'ar';

  useEffect(() => {
    if (mapDiv.current) {
      // 1. Initialize Map
      const map = new Map({
        basemap: "streets-vector"
      });

      // 2. Initialize view inside the div
      const mapView = new MapView({
        container: mapDiv.current,
        map: map,
        center: [50.5577, 26.0667], // Bahrain
        zoom: 10,
        ui: {
          components: ["zoom", "navigation-toggle"]
        }
      });

      setView(mapView);

      // 3. Add ScaleBar Widget
      const scaleBar = new ScaleBar({
        view: mapView,
        unit: "metric",
        container: document.createElement("div") // We will manually place the container in our overlay
      });

      // 4. Tracking logic
      mapView.on("pointer-move", (event) => {
        const point = mapView.toMap({ x: event.x, y: event.y });
        if (point) {
          setMapInfo(prev => ({
            ...prev,
            x: point.x.toFixed(3),
            y: point.y.toFixed(3)
          }));
        }
      });

      mapView.watch("scale", (newScale) => {
        setMapInfo(prev => ({ ...prev, scale: Math.round(newScale) }));
      });

      // Initial scale
      mapView.when(() => {
        setMapInfo(prev => ({ ...prev, scale: Math.round(mapView.scale) }));
        
        // Append scale bar to our custom container once ready
        const scaleBarContainer = document.getElementById("scale-bar-widget-container");
        if (scaleBarContainer) {
          scaleBarContainer.appendChild(scaleBar.container);
        }
      });

      // 5. Notify parent once view is ready
      mapView.when(() => {
        if (onViewReady) onViewReady(mapView);
      });

      // 6. Cleanup on unmount
      return () => {
        if (mapView) {
          mapView.destroy();
        }
      };
    }
  }, []);

  // Sync widgets position on language change
  useEffect(() => {
    if (view) {
      view.ui.move("zoom", isAR ? "top-right" : "top-left");
      view.ui.move("navigation-toggle", isAR ? "top-right" : "top-left");
    }
  }, [isAR, view]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div id="viewDiv" className="map-container" ref={mapDiv} style={{ width: '100%', height: '100%' }}></div>
      
      {/* ── COORDINATE & SCALE OVERLAY ── */}
      <div className="map-info-overlay" style={{ direction: isAR ? 'rtl' : 'ltr' }}>
        <div className="map-info-row">
          <span className="map-info-label">X:</span> {mapInfo.x}, 
          <span className="map-info-label" style={{ marginLeft: isAR ? '0' : '4px', marginRight: isAR ? '4px' : '0' }}>Y:</span> {mapInfo.y}
        </div>
        <div className="map-info-row scale-text">
          <span className="map-info-label">{t.mapInfo.scale}</span> 1: {mapInfo.scale}
        </div>
        <div id="scale-bar-widget-container" className="scale-bar-container"></div>
      </div>
    </div>
  );
};

export default MapComponent;
