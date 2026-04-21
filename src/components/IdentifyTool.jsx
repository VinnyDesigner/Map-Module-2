import React, { useState, useEffect, useRef } from 'react';
import { MousePointerClick, Square, Hexagon, Download, Trash2, ChevronDown, ChevronRight, Loader2, X } from 'lucide-react';

/* ── BSDI Design Tokens ─────────────────────────────────────── */
const DS = {
  primary:     '#EF4444',
  primaryLight: 'var(--primary-light)',
  white:       '#FFFFFF',
  border:      '#E5E7EB',
  borderLight: '#F1F5F9',
  bgSecondary: 'rgba(255, 255, 255, 0.8)',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textLabel:   '#111827',
  radiusBtn:   '8px',
  radiusCard:  '12px',
};

/* ── Style helpers ───────────────────────────────────────────── */
const select = {
  height: '36px',
  borderRadius: '12px',
  border: `1px solid ${DS.border}`,
  background: DS.bgSecondary,
  padding: '0 12px',
  fontSize: '14px',
  color: DS.textPrimary,
  width: '100%',
  outline: 'none',
  cursor: 'pointer',
  appearance: 'auto',
  boxSizing: 'border-box',
};

const modeBtn = (active) => ({
  flex: 1,
  height: '72px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  fontSize: '14px',
  fontWeight: 500,
  background: active ? DS.primaryLight : DS.bgSecondary,
  color: active ? DS.primary : DS.textSecondary,
  border: `1px solid ${active ? DS.primary : DS.border}`,
  borderRadius: '12px',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  boxSizing: 'border-box',
});

const btnPrimary = (disabled) => ({
  height: '36px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  fontSize: '14px',
  fontWeight: 500,
  background: disabled ? '#FCA5A5' : DS.primary,
  color: '#FFFFFF',
  border: 'none',
  borderRadius: '8px',
  padding: '0 20px',
  cursor: disabled ? 'not-allowed' : 'pointer',
  transition: 'background 0.2s',
});

const btnSecondary = {
  height: '36px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  fontSize: '14px',
  fontWeight: 500,
  background: DS.bgSecondary,
  color: DS.textPrimary,
  border: `1px solid ${DS.border}`,
  borderRadius: '12px',
  padding: '0 20px',
  cursor: 'pointer',
  transition: 'background 0.2s',
};

const label = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  fontSize: '14px',
  fontWeight: 500,
  color: DS.textLabel,
  marginBottom: '8px',
};

const sectionGap = { marginBottom: '20px' };
const elemGap    = { marginBottom: '12px' };

const exportBtn = (active) => ({
  flex: 1,
  height: '32px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
  fontSize: '11px',
  fontWeight: 600,
  background: active ? DS.white : 'transparent',
  color: active ? DS.primary : DS.textSecondary,
  border: `1px solid ${active ? DS.primary : 'transparent'}`,
  borderRadius: '8px',
  cursor: active ? 'pointer' : 'default',
  transition: 'all 0.15s ease',
});

/**
 * IdentifyTool — Full GIS Identify functionality with BSDI Design System UI
 */
const IdentifyTool = ({ view, layers }) => {
  const [selectedLayer, setSelectedLayer] = useState('all');
  const [activeMode, setActiveMode] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeFeatureIndex, setActiveFeatureIndex] = useState(0); 
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportType, setExportType] = useState('csv'); 
  const [expandedResults, setExpandedResults] = useState({});
  const [step, setStep] = useState(1); // 1: Setup, 2: Results

  const clickHandlerRef = useRef(null);
  const sketchRef = useRef(null);
  const graphicsLayerRef = useRef(null);

  const visibleLayers = layers.filter(l => l.visible !== false);

  // ─── Setup ArcGIS graphics layer ─────────────────────────────
  useEffect(() => {
    if (!view) return;
    let graphicsLayer;
    const loadGraphicsLayer = async () => {
      const { default: GraphicsLayer } = await import('@arcgis/core/layers/GraphicsLayer');
      graphicsLayer = new GraphicsLayer({ id: 'identify-graphics' });
      view.map.add(graphicsLayer);
      graphicsLayerRef.current = graphicsLayer;
    };
    loadGraphicsLayer();
    return () => {
      if (graphicsLayer) view.map.remove(graphicsLayer);
      removeActiveHandlers();
    };
  }, [view]);

  // ─── Re-activate interaction mode ────────────────────────────
  useEffect(() => {
    if (!view) return;
    removeActiveHandlers();
    if (activeMode === 'point') activatePoint();
    else if (activeMode === 'rectangle') activateSketch('rectangle');
    else if (activeMode === 'polygon') activateSketch('polygon');
  }, [activeMode, view]);

  const removeActiveHandlers = () => {
    if (clickHandlerRef.current) { clickHandlerRef.current.remove(); clickHandlerRef.current = null; }
    if (sketchRef.current) { sketchRef.current.destroy(); sketchRef.current = null; }
    if (view) view.container.style.cursor = 'default';
  };

  const activatePoint = () => {
    if (!view) return;
    view.container.style.cursor = 'crosshair';
    clickHandlerRef.current = view.on('click', async (event) => {
      event.stopPropagation();
      await runIdentify(event.mapPoint);
    });
  };

  const activateSketch = async (tool) => {
    if (!view || !graphicsLayerRef.current) return;
    view.container.style.cursor = 'crosshair';
    const { default: SketchViewModel } = await import('@arcgis/core/widgets/Sketch/SketchViewModel');
    const sketch = new SketchViewModel({
      view,
      layer: graphicsLayerRef.current,
      defaultUpdateOptions: { tool: 'reshape', enableRotation: false }
    });
    sketchRef.current = sketch;
    sketch.create(tool === 'rectangle' ? 'rectangle' : 'polygon');
    sketch.on('create', async (event) => {
      if (event.state === 'complete') await runIdentify(event.graphic.geometry);
    });
  };

  const runIdentify = async (geometry) => {
    if (!view) return;
    setLoading(true);
    setResults([]);
    try {
      const { default: Graphic } = await import('@arcgis/core/Graphic');
      const { default: SimpleFillSymbol } = await import('@arcgis/core/symbols/SimpleFillSymbol');
      const { default: SimpleMarkerSymbol } = await import('@arcgis/core/symbols/SimpleMarkerSymbol');

      if (graphicsLayerRef.current) {
        graphicsLayerRef.current.removeAll();
        const isPoint = geometry.type === 'point';
        const symbol = isPoint
          ? new SimpleMarkerSymbol({ color: [239, 68, 68, 0.5], outline: { color: [239, 68, 68], width: 2 }, size: 12 })
          : new SimpleFillSymbol({ color: [239, 68, 68, 0.1], outline: { color: [239, 68, 68], width: 2 } });
        graphicsLayerRef.current.add(new Graphic({ geometry, symbol }));
      }

      const features = await performIdentify(geometry);
      setResults(features);
      setActiveFeatureIndex(0); 
      if (features.length > 0) setStep(2); // Auto-transition to results
    } catch (err) {
      console.error('Identify error:', err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const performIdentify = async (geometry) => buildMockResults(geometry);

  const buildMockResults = (geometry) => {
    const primaryLayerName = selectedLayer === 'all'
      ? (visibleLayers[0]?.name || 'Layer')
      : layers.find(l => l.id === selectedLayer)?.name || 'Layer';

    // Simulate multi-layer results when 'all' is selected
    const secondLayerName = selectedLayer === 'all'
      ? (visibleLayers[1]?.name || visibleLayers[0]?.name || 'Layer')
      : primaryLayerName;

    const features = [
      { id: 1, layer: primaryLayerName, layerColor: '#3B82F6', attributes: { 'Building Name': 'Al Noor Tower', 'Block': '117', 'Road': '3201', 'Municipality': 'Manama', 'Type': 'Commercial' } },
      { id: 2, layer: secondLayerName, layerColor: '#10B981', attributes: { 'Building Name': 'Gulf Residency', 'Block': '602', 'Road': '4502', 'Municipality': 'Muharraq', 'Type': 'Residential' } }
    ];
    return geometry.type === 'point' ? [features[0]] : features;
  };

  const toggleResult = (id) => setExpandedResults(prev => ({ ...prev, [id]: !prev[id] }));

  const handleExport = () => {
    if (!results.length) return;
    
    let content, fileName, type;
    
    if (exportType === 'json') {
      content = JSON.stringify(results, null, 2);
      fileName = 'identify_results.json';
      type = 'application/json';
    } else {
      const allKeys = [...new Set(results.flatMap(r => Object.keys(r.attributes)))];
      const csvRows = [
        ['Layer', ...allKeys].join(','),
        ...results.map(r => [r.layer, ...allKeys.map(k => r.attributes[k] ?? '')].join(','))
      ];
      content = csvRows.join('\n');
      fileName = 'identify_results.csv';
      type = 'text/csv';
    }

    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fileName; a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    setResults([]); 
    setActiveMode(null); 
    setActiveFeatureIndex(0);
    removeActiveHandlers();
    if (graphicsLayerRef.current) graphicsLayerRef.current.removeAll();
  };

  // ─── MODAL COMPONENT ────────────────────────────────────────
  const ExportModal = () => (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, backdropFilter: 'blur(4px)'
    }}>
      <div style={{
        width: '340px', background: '#fff', borderRadius: '16px', padding: '24px',
        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <span style={{ fontSize: '18px', fontWeight: 600, color: DS.textPrimary }}>Export Data</span>
          <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: DS.textSecondary }} onClick={() => setShowExportModal(false)}>
            <X size={20} />
          </button>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '14px', color: DS.textLabel, marginBottom: '12px', fontWeight: 500 }}>Select Format</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {['csv', 'json'].map(type => (
              <label key={type} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '10px 12px', borderRadius: '8px', background: exportType === type ? DS.primaryLight : DS.bgSecondary, border: `1px solid ${exportType === type ? DS.primary : 'transparent'}`, transition: 'all 0.2s' }}>
                <input 
                  type="radio" 
                  name="exportFormat" 
                  checked={exportType === type} 
                  onChange={() => setExportType(type)}
                  style={{ accentColor: DS.primary, width: '16px', height: '16px' }}
                />
                <span style={{ fontSize: '14px', fontWeight: 500, color: exportType === type ? DS.primary : DS.textPrimary, textTransform: 'uppercase' }}>{type}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button style={{ ...btnSecondary, flex: 1 }} onClick={() => setShowExportModal(false)}>Cancel</button>
          <button style={{ ...btnPrimary(false), flex: 1 }} onClick={() => { handleExport(); setShowExportModal(false); }}>
            Export
          </button>
        </div>
      </div>
    </div>
  );

  const IdentifySetup = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Content */}
      <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Layer Selection */}
            <div>
              <div style={label}>Select Layer</div>
              <select style={select} value={selectedLayer} onChange={e => setSelectedLayer(e.target.value)}>
                <option value="all">All Visible Layers</option>
                {visibleLayers.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>

            <div style={{ height: '1px', background: DS.borderLight }} />

            {/* Mode Selection */}
            <div>
              <div style={label}>Identify Mode</div>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                {[
                  { id: 'point', icon: <MousePointerClick size={24} />, label: 'Point' },
                  { id: 'rectangle', icon: <Square size={24} />, label: 'Rect' },
                  { id: 'polygon', icon: <Hexagon size={24} />, label: 'Polygon' },
                ].map(m => (
                  <button
                    key={m.id}
                    className={`mode-card-btn ${activeMode === m.id ? 'active' : ''}`}
                    style={modeBtn(activeMode === m.id)}
                    onClick={() => setActiveMode(prev => prev === m.id ? null : m.id)}
                  >
                    <div style={{ opacity: activeMode === m.id ? 1 : 0.7 }}>{m.icon}</div>
                    <span style={{ fontSize: '13px' }}>{m.label}</span>
                  </button>
                ))}
              </div>

            {/* Instructions */}
            {activeMode && (
              <div style={{ padding: '12px', background: DS.primaryLight, border: `1px solid ${DS.border}`, borderRadius: '8px', fontSize: '13px', color: DS.primary }}>
                {activeMode === 'point' && '🖱 Click on the map to identify features'}
                {activeMode === 'rectangle' && '⬜ Drag a rectangle on the map'}
                {activeMode === 'polygon' && '⬡ Draw a polygon — double-click to finish'}
              </div>
            )}
          </div>

          {/* Loading State Overlay */}
          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '24px 0', color: DS.textPrimary, fontSize: '14px' }}>
              <Loader2 size={20} style={{ animation: 'spin 1s linear infinite', color: DS.primary }} />
              Analyzing location...
            </div>
          )}
        </div>
      </div>

      {/* Fixed Footer */}
      <div style={{ paddingTop: '16px', borderTop: `1px solid ${DS.borderLight}`, display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
        <button style={btnPrimary(false)} onClick={handleClear}>
          Clear Results
        </button>
      </div>
    </div>
  );

  // ─── Helpers for identify results ───────────────────────────
  const getSelectedLayerName = () => {
    if (selectedLayer === 'all') return 'All Visible Layers';
    return layers.find(l => l.id === selectedLayer)?.name || 'Unknown Layer';
  };

  const isLayerMismatch = (result) => {
    if (selectedLayer === 'all') return false;
    const selName = layers.find(l => l.id === selectedLayer)?.name || '';
    return result.layer !== selName;
  };

  const LayerBadge = ({ result }) => {
    const mismatch = isLayerMismatch(result);
    const dotColor = result.layerColor || '#6B7280';
    return (
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        background: mismatch ? '#FEE2E2' : '#F3F4F6',
        color: mismatch ? '#EF4444' : '#374151',
        borderRadius: '8px',
        padding: '4px 10px',
        fontSize: '12px',
        fontWeight: 500,
        transition: 'all 0.2s',
      }}>
        {/* Colored dot */}
        <span style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          background: mismatch ? '#EF4444' : dotColor,
          flexShrink: 0,
          display: 'inline-block',
        }} />
        {result.layer}
      </div>
    );
  };

  const IdentifyResults = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '12px', borderBottom: `1px solid ${DS.borderLight}`, marginBottom: '4px' }}>
        <button 
          onClick={() => setStep(1)} 
          style={{ background: DS.bgSecondary, border: `1px solid ${DS.border}`, borderRadius: '8px', padding: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
        >
          <ChevronRight size={18} style={{ transform: 'rotate(180deg)', color: DS.textPrimary }} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '16px', fontWeight: 500, color: DS.textPrimary }}>Identify Results</div>
          {/* ── Selected Layer Indicator ── */}
          <div style={{ fontSize: '12px', color: DS.textSecondary, marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            Selected Layer:
            <span style={{ color: '#111827', fontWeight: 500 }}>{getSelectedLayerName()}</span>
          </div>
        </div>
        <span style={{ fontSize: '12px', fontWeight: 500, color: DS.primary, background: DS.primaryLight, padding: '2px 10px', borderRadius: '4px' }}>
          {results.length} Found
        </span>
      </div>

      {/* Scrollable Content — stacked section cards, no tabs */}
      <div className="no-scrollbar" style={{ flex: 1, overflowY: 'auto', paddingRight: '4px', paddingTop: '10px' }}>
        {results.map((result) => (
          <div key={result.id} style={{ marginBottom: '12px' }}>
            {/* Attribute Card */}
            <div style={{ background: DS.bgSecondary, border: `1px solid ${DS.border}`, borderRadius: DS.radiusCard, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
              {/* Card header: badge + OBJECTID on same row */}
              <div style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${DS.borderLight}` }}>
                <LayerBadge result={result} />
                <span style={{ fontSize: '11px', color: DS.textSecondary, fontWeight: 500, whiteSpace: 'nowrap', marginLeft: '8px' }}>
                  OBJECTID: {result.id}
                </span>
              </div>

              {/* Attribute rows */}
              <div>
                {Object.entries(result.attributes).map(([key, value], j, arr) => (
                  <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '11px 16px', borderBottom: j < arr.length - 1 ? `1px solid ${DS.borderLight}` : 'none' }}>
                    <span style={{ fontSize: '13px', color: DS.textSecondary, fontWeight: 500 }}>{key}</span>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: DS.textPrimary, flex: 1, textAlign: 'right', paddingLeft: '20px' }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mismatch warning below this card */}
            {isLayerMismatch(result) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: '#FFF7F7', border: '1px solid #FECACA', borderRadius: '8px', fontSize: '12px', color: '#B91C1C', marginTop: '6px' }}>
                <span style={{ fontSize: '14px' }}>⚠️</span>
                This result is from a different layer than your selection.
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Fixed Footer with Export */}
      <div style={{ paddingTop: '16px', borderTop: `1px solid ${DS.borderLight}`, display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
        <button 
          style={btnPrimary(false)} 
          onClick={() => setShowExportModal(true)}
        >
          <Download size={16} /> Export Results
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ padding: '12px 0 20px 0', display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      {step === 1 ? <IdentifySetup /> : <IdentifyResults />}
      {showExportModal && <ExportModal />}
    </div>
  );
};

export default IdentifyTool;



