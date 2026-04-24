import React, { useEffect, useRef, useState } from 'react';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import SceneView from '@arcgis/core/views/SceneView';
import ScaleBar from '@arcgis/core/widgets/ScaleBar';
import { useLanguage } from '../App';
import { Box, Map as MapIcon } from 'lucide-react';

/**
 * MapComponent - Renders a full-height ArcGIS Map
 * centered on Bahrain. Supports true 2D <-> 3D switching.
 */
const MapComponent = ({ onViewReady }) => {
  const { language, t } = useLanguage();
  const mapDiv = useRef(null);
  
  const mapRef = useRef(null);
  const mapViewRef = useRef(null);
  const sceneViewRef = useRef(null);
  const activeViewRef = useRef(null);
  const toggleBtnRef = useRef(null);
  
  const [mapInfo, setMapInfo] = useState({ x: "0.000", y: "0.000", scale: 0 });
  const [is3D, setIs3D] = useState(false);
  const isAR = language === 'ar';

  // 1. Initialize Map and Views exactly once
  useEffect(() => {
    if (!mapDiv.current) return;

    // Create Map with 3D Ground Elevation
    const map = new Map({
      basemap: "streets-vector",
      ground: "world-elevation" // Enables 3D terrain
    });
    mapRef.current = map;

    // Create 2D MapView (Active by default)
    const mapView = new MapView({
      container: mapDiv.current,
      map: map,
      center: [50.5577, 26.0667],
      zoom: 10,
      ui: { components: ["zoom", "compass"] }
    });

    // Create 3D SceneView (Detached initially)
    const sceneView = new SceneView({
      container: null,
      map: map,
      ui: { components: ["zoom", "compass"] }
    });

    mapViewRef.current = mapView;
    sceneViewRef.current = sceneView;
    activeViewRef.current = mapView;

    // ScaleBar widget for 2D
    const scaleBar = new ScaleBar({
      view: mapView,
      unit: "metric",
      container: document.createElement("div")
    });

    mapView.when(() => {
      const container = document.getElementById("scale-bar-widget-container");
      if (container) {
        container.innerHTML = '';
        container.appendChild(scaleBar.container);
      }
      
      // Inject Toggle Button into 2D UI stack
      if (toggleBtnRef.current) {
        mapView.ui.add(toggleBtnRef.current, isAR ? "top-right" : "top-left");
      }
      
      if (onViewReady) onViewReady(mapView);
    });

    // Coordinate tracking for both views
    const updateCoords = (view, event) => {
      const point = view.toMap({ x: event.x, y: event.y });
      if (point) setMapInfo(prev => ({ ...prev, x: point.x.toFixed(3), y: point.y.toFixed(3) }));
    };
    
    const updateScale = (scale) => {
      if (scale) setMapInfo(prev => ({ ...prev, scale: Math.round(scale) }));
    };

    mapView.on("pointer-move", (e) => updateCoords(mapView, e));
    sceneView.on("pointer-move", (e) => updateCoords(sceneView, e));
    
    mapView.watch("scale", updateScale);
    sceneView.watch("scale", updateScale);

    return () => {
      if (mapViewRef.current) mapViewRef.current.destroy();
      if (sceneViewRef.current) sceneViewRef.current.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Handle True View Switching (2D <-> 3D)
  useEffect(() => {
    if (!mapViewRef.current || !sceneViewRef.current) return;

    const currentView = is3D ? mapViewRef.current : sceneViewRef.current; // The view we are leaving
    const nextView = is3D ? sceneViewRef.current : mapViewRef.current;    // The view we are entering

    // Prevent redundant switches
    if (activeViewRef.current === nextView) return;

    // Sync viewpoint
    const viewpoint = currentView.viewpoint.clone();
    
    // Detach current view from DOM
    currentView.container = null;
    
    // Attach next view to DOM
    nextView.viewpoint = viewpoint;
    nextView.container = mapDiv.current;
    activeViewRef.current = nextView;

    // Move UI custom toggle button
    if (toggleBtnRef.current) {
      nextView.ui.add(toggleBtnRef.current, isAR ? "top-right" : "top-left");
    }

    // Apply Camera Tilt if entering 3D
    if (is3D) {
      nextView.when(() => {
        nextView.goTo({
          tilt: 55 // Beautiful 3D tilt
        }, { animate: true, duration: 800 });
      });
    }

    // Notify application that active view changed
    if (onViewReady) onViewReady(nextView);

  }, [is3D, isAR, onViewReady]);

  // 3. Sync RTL/LTR widgets
  useEffect(() => {
    const views = [mapViewRef.current, sceneViewRef.current];
    views.forEach(v => {
      if (v && v.ui) {
        v.ui.move("zoom", isAR ? "top-right" : "top-left");
        v.ui.move("compass", isAR ? "top-right" : "top-left");
      }
    });
    if (activeViewRef.current && toggleBtnRef.current) {
       activeViewRef.current.ui.move(toggleBtnRef.current, isAR ? "top-right" : "top-left");
    }
  }, [isAR]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div id="viewDiv" className="map-container" ref={mapDiv} style={{ width: '100%', height: '100%' }}></div>
      
      {/* ── 3D TOGGLE BUTTON (Managed by ArcGIS UI) ── */}
      <div 
        ref={toggleBtnRef}
        onClick={() => setIs3D(!is3D)}
        className="esri-widget--button esri-widget esri-interactive"
        title={is3D ? (t.mapInfo?.view2D || "2D View") : (t.mapInfo?.view3D || "3D View")}
        style={{ 
          width: '32px', 
          height: '32px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          background: '#fff',
          marginTop: '0px',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.3)',
          cursor: 'pointer'
        }}
      >
        <span style={{ fontSize: '13px', fontWeight: 700, color: '#333' }}>
          {is3D ? '2D' : '3D'}
        </span>
      </div>

      {/* ── BOTTOM TOOLBAR AREA ── */}
      <div style={{
        position: 'absolute',
        bottom: '24px',
        left: isAR ? 'auto' : '20px',
        right: isAR ? '20px' : 'auto',
        display: 'flex',
        gap: '12px',
        alignItems: 'flex-end',
        zIndex: 50,
        direction: isAR ? 'rtl' : 'ltr'
      }}>
        
        {/* ── COORDINATE & SCALE OVERLAY ── */}
        <div 
          className="map-info-overlay" 
          style={{ 
            position: 'relative', 
            bottom: 'auto', 
            left: 'auto', 
            right: 'auto',
            margin: 0,
            direction: isAR ? 'rtl' : 'ltr' 
          }}
        >
          <div className="map-info-row">
            <span className="map-info-label">X:</span> {mapInfo.x}, 
            <span className="map-info-label" style={{ marginLeft: isAR ? '0' : '4px', marginRight: isAR ? '4px' : '0' }}>Y:</span> {mapInfo.y}
          </div>
          <div className="map-info-row scale-text">
            <span className="map-info-label">{t.mapInfo?.scale || "Scale"}</span> 1: {mapInfo.scale}
          </div>
          <div id="scale-bar-widget-container" className="scale-bar-container"></div>
        </div>
      </div>

    </div>
  );
};

export default MapComponent;
