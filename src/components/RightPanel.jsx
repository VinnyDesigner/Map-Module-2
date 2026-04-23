import React from 'react';
import { X, Search, RefreshCw, MousePointerClick, Square, Hexagon, Download, Trash2, Ruler, Maximize, MapPin, Circle, Minus, Type, Bookmark } from 'lucide-react';
import Accordion from './Accordion';
import IdentifyTool from './IdentifyTool';
import MeasureTool from './MeasureTool';
import DrawTool from './DrawTool';
import NavigationTool from './NavigationTool';
import BookmarkTool from './BookmarkTool';
import SearchTool from './SearchTool';
import PrintTool from './PrintTool';
import DataRequestTool from './DataRequestTool';
import CADTool from './CADTool';
import { useLanguage } from '../App';

/**
 * RightPanel - Contextual Floating Glass Panel
 */
const RightPanel = ({ activePanel, onClose, layers, onToggleLayer, onResetLayers, isDirty, mapView }) => {
  const { language, t } = useLanguage();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [resetToken, setResetToken] = React.useState(0);

  const isAR = language === 'ar';

  const getPanelTitle = () => {
    switch(activePanel) {
      case 'layers':       return t.panels.layers;
      case 'identify':     return t.panels.identify;
      case 'measure':      return t.panels.measure;
      case 'draw':         return t.panels.draw;
      case 'search':       return t.panels.search;
      case 'navigation':   return t.panels.navigation;
      case 'bookmark':     return t.panels.bookmark;
      case 'print':        return t.panels.print;
      case 'data-request': return t.panels.dataRequest;
      case 'cad':          return t.panels.cad;
      default:             return 'Details';
    }
  };

  const recursiveFilter = (nodes, query) => {
    if (!query) return nodes;
    const lowerQuery = query.toLowerCase();
    
    return nodes.map(node => {
      if (node.name && node.name.toLowerCase().includes(lowerQuery)) {
        return node;
      }
      if (node.children) {
        const filteredChildren = recursiveFilter(node.children, query);
        if (filteredChildren.length > 0) {
          return { ...node, children: filteredChildren };
        }
      }
      return null;
    }).filter(Boolean);
  };

  const filteredLayers = activePanel === 'layers' 
    ? recursiveFilter(layers, searchQuery)
    : layers;

  return (
    <div 
      className={`glass-panel ${activePanel ? 'open' : 'closed'}`}
      style={{
        right: isAR ? 'auto' : '20px',
        left: isAR ? '20px' : 'auto',
        direction: isAR ? 'rtl' : 'ltr'
      }}
    >
      <div className="panel-header">
        <h2 className="panel-title">{getPanelTitle()}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="panel-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
      </div>

      {activePanel === 'layers' && (
        <div style={{ padding: '8px 16px 10px 16px', position: 'relative', zIndex: 1 }}>
          <div style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
          }}>
            <Search 
              size={15} 
              color="#6B7280" 
              style={{ 
                position: 'absolute', 
                left: isAR ? 'auto' : '10px', 
                right: isAR ? '10px' : 'auto',
                pointerEvents: 'none' 
              }} 
            />
            <input
              type="text"
              className="layer-search-input"
              placeholder={t.layers.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                height: '34px',
                padding: isAR ? '0 32px 0 12px' : '0 12px 0 32px',
                background: 'rgba(0, 0, 0, 0.03)',
                border: 'none',
                borderBottom: '1px solid #E5E7EB',
                fontSize: '13px',
                outline: 'none',
                color: '#111827',
                boxSizing: 'border-box',
                borderRadius: '4px',
                textAlign: 'inherit'
              }}
            />
            <style>
              {`
                .layer-search-input::placeholder { color: #9CA3AF !important; opacity: 1; }
                .layer-search-input { color: #111827 !important; }
              `}
            </style>
          </div>
        </div>
      )}
      
      {/* Container ensures scrollbar doesn't reach the absolute edges by utilizing padding */}
      <div style={{ flex: 1, padding: '0 16px 20px 16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1 }}>
        {activePanel === 'identify' && (
          <IdentifyTool view={mapView} layers={layers} />
        )}

        {activePanel === 'measure' && (
          <MeasureTool view={mapView} />
        )}

        {activePanel === 'draw' && (
          <DrawTool view={mapView} />
        )}

        {activePanel === 'search' && (
          <SearchTool view={mapView} layers={layers} />
        )}

        {activePanel === 'print' && (
          <PrintTool view={mapView} layers={layers} />
        )}

        {activePanel === 'data-request' && (
          <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'hidden', display: 'flex', flexDirection: 'column', paddingTop: '16px' }}>
            <DataRequestTool view={mapView} />
          </div>
        )}

        {activePanel === 'cad' && (
          <div style={{ flex: 1, overflowY: 'hidden', display: 'flex', flexDirection: 'column', paddingTop: '16px' }}>
            <CADTool view={mapView} />
          </div>
        )}

        {['layers', 'navigation', 'bookmark'].includes(activePanel) && (
          <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', overflowX: 'auto' }}>
            {activePanel === 'layers' && (
              <Accordion key={`reset-${resetToken}`} items={filteredLayers} onToggleLayer={onToggleLayer} />
            )}



            {activePanel === 'navigation' && (
              <NavigationTool view={mapView} />
            )}

            {activePanel === 'bookmark' && (
              <BookmarkTool view={mapView} />
            )}

          </div>
        )}
      </div>
    </div>
  );
};

export default RightPanel;
