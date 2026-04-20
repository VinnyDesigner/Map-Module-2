import React, { useEffect, useRef } from 'react';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';

/**
 * MapComponent - Renders a full-height ArcGIS Map
 * centered on Bahrain.
 * Calls `onViewReady(view)` once the MapView is ready,
 * so parent components can attach tool interactions.
 */
const MapComponent = ({ onViewReady }) => {
  const mapDiv = useRef(null);

  useEffect(() => {
    if (mapDiv.current) {
      // 1. Initialize Map
      const map = new Map({
        basemap: "streets-vector"
      });

      // 2. Initialize view inside the div
      const view = new MapView({
        container: mapDiv.current,
        map: map,
        center: [50.5577, 26.0667], // Bahrain
        zoom: 10,
        ui: {
          components: ["zoom", "navigation-toggle"]
        }
      });

      // 3. Notify parent once view is ready
      view.when(() => {
        if (onViewReady) onViewReady(view);
      });

      // 4. Cleanup on unmount
      return () => {
        if (view) {
          view.destroy();
        }
      };
    }
  }, []);

  return (
    <div id="viewDiv" className="map-container" ref={mapDiv}></div>
  );
};

export default MapComponent;
