import React, { useState, useRef, createContext, useContext } from 'react';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import RightPanel from './components/RightPanel';
import MapComponent from './components/MapComponent';
import SearchViewModel from '@arcgis/core/widgets/Search/SearchViewModel';
import { translations } from './translations';

// Create Language Context
const LanguageContext = createContext();

export const useLanguage = () => useContext(LanguageContext);

/**
 * App Component - Professional GIS Layout with Top Header, Left Toolbar and Right Glass Panel
 */
function App() {
  const [language, setLanguage] = useState('en');
  const t = translations[language];

  const [activePanel, setActivePanel] = useState('layers');
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const initialLayersRef = useRef(null);
  const [mapView, setMapView] = useState(null);
  const searchVMRef = useRef(null);

  const layersList = [
    { id: 'healthservices', name: 'Healthservices', visible: true },
    { id: 'pois', name: 'Pois', visible: true },
    { id: 'mips_exact', name: 'Mips_exact', visible: true },
    { id: 'zain', name: 'Zain', visible: true },
    { id: 'viva', name: 'Viva', visible: true },
    { id: 'bix', name: 'Bix', visible: true },
    { id: 'mena', name: 'Mena', visible: true },
    { 
      id: 'addresses_group', name: 'Addresses', 
      children: [ { id: 'addresses', name: 'ADDRESSES', visible: true } ] 
    },
    { id: 'streetcenterlines', name: 'Streetcenterlines', visible: true },
    { id: 'tse_network', name: 'Tse_network', visible: true },
    { id: 'district_cooling', name: 'District_cooling', visible: true },
    { 
      id: 'ewa_wdd', name: 'Ewa_wdd',
      children: [
        {
          id: 'water_distribution_dataset', name: 'WaterDistributionDataset',
          children: [
            {
              id: 'system_valve', name: 'SystemValve',
              children: [
                { id: 'ball_float', name: 'BallFloat', visible: false },
                { id: 'butterfly', name: 'Butterfly', visible: false },
                { id: 'non_return_flap_double', name: 'NonReturnFlapDouble', visible: false },
                { id: 'non_return_flap_single_action', name: 'NonReturnFlapSingleAction', visible: false },
                { id: 'non_return_swing', name: 'NonReturnSwing', visible: false },
                { id: 'sluice', name: 'Sluice', visible: false },
                { id: 'washout', name: 'Washout', visible: false }
              ]
            },
            {
              id: 'air_valve', name: 'AirValve',
              children: [
                { id: 'air_vacuum', name: 'Air Vacuum', visible: false },
                { id: 'double_orifice', name: 'Double Orifice', visible: false },
                { id: 'single_orifice', name: 'Single Orifice', visible: false },
                { id: 'threaded_air_valve', name: 'Threaded Air Valve', visible: false }
              ]
            },
            {
              id: 'service_valve', name: 'ServiceValve',
              children: [
                { id: 'ball_valve', name: 'Ball Valve', visible: false },
                { id: 'float_valve', name: 'Float Valve', visible: false },
                { id: 'gate_valve', name: 'Gate Valve', visible: false },
                { id: 'non_return_valve', name: 'Non Return Valve', visible: false },
                { id: 'stop_cock', name: 'Stop Cock', visible: false }
              ]
            },
            {
              id: 'fitting', name: 'Fitting',
              children: [
                { id: 'tee', name: 'Tee', visible: false },
                { id: 'blank_saddle', name: 'Blank Saddle', visible: false },
                { id: 'horizontal_bend', name: 'Horizontal Bend', visible: false },
                { id: 'vertical_bend', name: 'Vertical Bend', visible: false },
                { id: 'end_cap', name: 'End Cap', visible: false },
                { id: 'blank_flange', name: 'Blank Flange', visible: false },
                { id: 'puddle_flange', name: 'Puddle Flange', visible: false },
                { id: 'hydrant_duck_foot', name: 'Hydrant Duck Foot', visible: false },
                { id: 'flange_adapter', name: 'Flange Adapter', visible: false },
                { id: 'service_bend', name: 'Service Bend', visible: false },
                { id: 'reducer', name: 'Reducer', visible: false },
                { id: 'tap', name: 'Tap', visible: false }
              ]
            },
            {
              id: 'wservice_point', name: 'WServicePoint',
              children: [
                { id: 'service_point', name: 'Service Point', visible: false },
                { id: 'bulk_service_point', name: 'Bulk Service Point', visible: false }
              ]
            },
            {
              id: 'meter', name: 'Meter',
              children: [
                { id: 'district', name: 'District', visible: false },
                { id: 'measurement_point', name: 'Measurement Point', visible: false },
                { id: 'pump_station_meter', name: 'Pump Station', visible: false },
                { id: 'tank_zone', name: 'Tank Zone', visible: false },
                { id: 'tanker_filling_station', name: 'Tanker Filling Station', visible: false },
                { id: 'waste_zone', name: 'Waste Zone', visible: false }
              ]
            },
            {
              id: 'casing_protection', name: 'CasingProtection',
              children: [
                { id: 'access_tunnel', name: 'Access Tunnel', visible: false },
                { id: 'casement', name: 'Casement', visible: false },
                { id: 'duct', name: 'Duct', visible: false },
                { id: 'geotextile', name: 'GeoTextile', visible: false },
                { id: 'protective_tunnel', name: 'Protective Tunnel', visible: false },
                { id: 'slab', name: 'Slab', visible: false },
                { id: 'sleeve', name: 'Sleeve', visible: false }
              ]
            },
            {
              id: 'service_pipe', name: 'ServicePipe',
              children: [
                { id: 'sp_active', name: 'Active', visible: false },
                { id: 'sp_proposed', name: 'Proposed', visible: false }
              ]
            },
            {
              id: 'main_pipe', name: 'MainPipe',
              children: [
                { id: 'mp_active', name: 'Active', visible: false },
                { id: 'mp_proposed', name: 'Proposed', visible: false },
                { id: 'mp_temporary', name: 'Temporary', visible: false },
                { id: 'mp_under_construction', name: 'Under Construction', visible: false },
                { id: 'mp_standby', name: 'StandBy', visible: false },
                { id: 'mp_abandoned', name: 'Abandoned', visible: false },
                { id: 'mp_removed', name: 'Removed', visible: false }
              ]
            },
            { id: 'chamber', name: 'Chamber', visible: false },
            {
              id: 'water_structure', name: 'WaterStructure',
              children: [
                { id: 'desalination_plant', name: 'Desalination Plant', visible: false },
                { id: 'ws_pump_station', name: 'Pump Station', visible: false }
              ]
            }
          ]
        }
      ]
    },
    { id: 'ewa_etd', name: 'Ewa_etd', visible: true },
    { id: 'ewa_edd', name: 'Ewa_edd', visible: true },
    { id: 'muharraq_dgs_route', name: 'Muharraq_dgs_route', visible: true },
    { id: 'ewa_utilitiesttrialhole', name: 'Ewa_utilitiesttrialhole', visible: true },
    { id: 'ewa_sld', name: 'Ewa_sld', visible: true },
    { id: 'road_ducts', name: 'Road_ducts', visible: true },
    { id: 'ewa_wtd', name: 'Ewa_wtd', visible: true },
    { id: 'tatweer', name: 'Tatweer', visible: true },
    { id: 'moic_industrial_area', name: 'Moic_industrial_area', visible: true },
    { id: 'bbu', name: 'Bbu', visible: true },
    { id: 'moh', name: 'Moh', visible: true },
    { id: 'baca', name: 'Baca', visible: true },
    { id: 'telecom', name: 'Telecom', visible: true },
    { id: 'sewerageanddrainage', name: 'Sewerageanddrainage', visible: true },
    { id: 'pavements', name: 'Pavements', visible: true },
    { id: 'cadastral', name: 'Cadastral', visible: true },
    { id: 'caa', name: 'Caa', visible: true },
    { id: 'oil_gas', name: 'Oil_gas', visible: true },
    { id: 'buildings', name: 'Buildings', visible: true },
    { id: 'moic_parcels', name: 'Moic_parcels', visible: true },
    { id: 'topographic', name: 'Topographic', visible: true },
    { id: 'botanical_atlas', name: 'Botanical_atlas', visible: true },
    { id: 'gated_community', name: 'Gated_community', visible: true },
    { id: 'sce', name: 'Sce', visible: true }
  ];

  const [layersData, setLayersData] = useState(layersList);

  React.useEffect(() => {
    if (!initialLayersRef.current) {
      initialLayersRef.current = JSON.parse(JSON.stringify(layersData));
    }
  }, []);

  const handleResetLayers = () => {
    if (initialLayersRef.current) {
      setLayersData(JSON.parse(JSON.stringify(initialLayersRef.current)));
    }
  };

  // Initialize SearchViewModel
  React.useEffect(() => {
    if (mapView) {
      searchVMRef.current = new SearchViewModel({
        view: mapView
      });
    }
    return () => {
      if (searchVMRef.current) {
        searchVMRef.current.destroy();
        searchVMRef.current = null;
      }
    };
  }, [mapView]);

  const handleGlobalSearch = (text) => {
    if (searchVMRef.current && text) {
      searchVMRef.current.search(text);
    }
  };

  const handleToggleLayer = (id, visible) => {
    const setAllChildrenVisible = (nodes, isVisible) => {
      return nodes.map(node => ({
        ...node,
        visible: isVisible,
        ...(node.children && { children: setAllChildrenVisible(node.children, isVisible) })
      }));
    };

    const toggleInTree = (nodes) => {
      return nodes.map(node => {
        if (node.id === id) {
          return { 
            ...node, 
            visible,
            ...(node.children && { children: setAllChildrenVisible(node.children, visible) })
          };
        }
        if (node.children) {
          return { ...node, children: toggleInTree(node.children) };
        }
        return node;
      });
    };
    setLayersData(prev => toggleInTree(prev));
  };

  const handleTogglePanel = (panelId) => {
    if (panelId === 'download') {
      setShowDownloadModal(true);
      setActivePanel('download');
      return;
    }
    setActivePanel(prev => prev === panelId ? null : panelId);
  };

  const isRTL = language === 'ar';

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      <div className="app-container" dir={isRTL ? 'rtl' : 'ltr'} style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
        <div className="layout-container">
          <Header onSearch={handleGlobalSearch} />
          
          <div className="inner-layout">
            {/* Sidebar Area */}
            <aside className="sidebar">
              <Toolbar 
                activePanel={activePanel} 
                onTogglePanel={handleTogglePanel} 
              />
            </aside>

            {/* Main Area (Map) */}
            <main className="main-content">
              <MapComponent onViewReady={(v) => setMapView(v)} />
              
              {/* Floating Glassmorphism Right Panel */}
              <RightPanel 
                activePanel={activePanel} 
                onClose={() => setActivePanel(null)}
                layers={layersData}
                onToggleLayer={handleToggleLayer}
                onResetLayers={handleResetLayers}
                isDirty={JSON.stringify(layersData) !== JSON.stringify(initialLayersRef.current)}
                mapView={mapView}
              />
            </main>
          </div>
        </div>

        {/* ── DATA DOWNLOAD RESTRICTION MODAL ── */}
        {showDownloadModal && (
          <div style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            background: 'rgba(0,0,0,0.4)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(4px)'
          }}>
            <div style={{
              background: '#fff', padding: '24px', borderRadius: '16px', maxWidth: '360px',
              display: 'flex', flexDirection: 'column', gap: '20px',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
              direction: isRTL ? 'rtl' : 'ltr'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'center' }}>
                <div style={{ 
                  margin: '0 auto 8px auto', width: '48px', height: '48px', 
                  background: '#FEF2F2', borderRadius: '50%', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center' 
                }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                </div>
                <span style={{ fontSize: '18px', fontWeight: 600, color: '#111827' }}>{t.modals.downloadRestricted}</span>
                <p style={{ fontSize: '14px', color: '#6B7280', margin: 0, lineHeight: '1.5' }}>
                  {t.modals.downloadRestrictedDesc}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  onClick={() => { setShowDownloadModal(false); setActivePanel(null); }}
                  style={{
                    flex: 1, height: '36px', borderRadius: '8px', border: '1px solid #E5E7EB',
                    background: '#fff', color: '#374151', fontSize: '14px', fontWeight: 500, cursor: 'pointer'
                  }}
                >
                  {t.modals.cancel}
                </button>
                <button 
                  onClick={() => { 
                    setShowDownloadModal(false); 
                    setActivePanel('data-request'); 
                  }}
                  style={{
                    flex: 1, height: '36px', borderRadius: '8px', border: 'none',
                    background: '#EF4444', color: '#fff', fontSize: '14px', fontWeight: 500, cursor: 'pointer'
                  }}
                >
                  {t.modals.requestData}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </LanguageContext.Provider>
  );
}

export default App;
