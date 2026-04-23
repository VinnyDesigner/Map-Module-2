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

const IdentifyForm = ({ layers }) => (
  <div className="parcel-query-form">
    <div className="form-group">
      <label className="form-label">Select Layer</label>
      <select className="form-select">
        <option>All Visible Layers</option>
        {layers.map(l => <option key={l.id}>{l.name}</option>)}
      </select>
    </div>
    <div className="form-group">
      <label className="form-label">Identify Modes</label>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
        <button className="btn btn-secondary" style={{ flex: 1, padding: '8px', display: 'flex', justifyContent: 'center' }} title="Point Identify"><MousePointerClick size={18} /></button>
        <button className="btn btn-secondary" style={{ flex: 1, padding: '8px', display: 'flex', justifyContent: 'center' }} title="Rectangle Identify"><Square size={18} /></button>
        <button className="btn btn-secondary" style={{ flex: 1, padding: '8px', display: 'flex', justifyContent: 'center' }} title="Polygon Identify"><Hexagon size={18} /></button>
      </div>
      <div className="btn-group">
        <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}><Download size={16} /> Export</button>
        <button className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}><Trash2 size={16} /> Clear</button>
      </div>
    </div>
    <div className="form-group">
      <label className="form-label">Results</label>
      <div style={{ height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed rgba(0,0,0,0.1)', borderRadius: '8px', color: '#888', fontSize: '13px' }}>
        No features identified yet.
      </div>
    </div>
  </div>
);
/**
 * RightPanel - Contextual Floating Glass Panel
 */
const RightPanel = ({ activePanel, onClose, layers, onToggleLayer, onResetLayers, isDirty, mapView }) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [resetToken, setResetToken] = React.useState(0);

  const getPanelTitle = () => {
    switch(activePanel) {
      case 'layers':       return 'Layers';
      case 'identify':     return 'Identify';
      case 'measure':      return 'Measure';
      case 'draw':         return 'Draw';
      case 'search':       return 'Search';
      case 'navigation':   return 'Navigation';
      case 'bookmark':     return 'Bookmarks';
      case 'print':        return 'Print';
      case 'data-request': return 'Data Request';
      case 'cad':          return 'CAD Visualization';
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
    <div className={`glass-panel ${activePanel ? 'open' : 'closed'}`}>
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
            <Search size={15} color="#6B7280" style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }} />
            <input
              type="text"
              className="layer-search-input"
              placeholder="Search layers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                height: '34px',
                padding: '0 12px 0 32px',
                background: 'rgba(0, 0, 0, 0.03)',
                border: 'none',
                borderBottom: '1px solid #E5E7EB',
                fontSize: '13px',
                outline: 'none',
                color: '#111827',
                boxSizing: 'border-box',
                borderRadius: '4px',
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
