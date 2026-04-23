import React, { useState, useEffect, useRef } from 'react';
import { 
  Circle, Square, Hexagon, Minus, 
  MapPin, Type, Edit2, ZoomIn, Copy, Trash2, 
  Download, Upload 
} from 'lucide-react';
import { useLanguage } from '../App';

/* ── BSDI Design Tokens ─────────────────────────────────────── */
const DS = {
  primary:     '#EF4444',
  primaryLight: '#FEF2F2',
  white:       '#FFFFFF',
  border:      '#E5E7EB',
  borderLight: '#F1F5F9',
  bgSecondary: '#F9FAFB',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textLabel:   '#374151',
  radiusBtn:   '8px',
  radiusCard:  '12px',
};

/* ── Style helpers ───────────────────────────────────────────── */
const tabBtn = (active, isAR) => ({
  height: '36px',
  borderRadius: '8px',
  padding: '0 20px',
  fontSize: '14px',
  fontWeight: 500,
  background: active ? DS.primary : '#FFFFFF',
  color: active ? '#FFFFFF' : DS.textSecondary,
  border: active ? `1px solid ${DS.primary}` : `1px solid ${DS.border}`,
  cursor: 'pointer',
  transition: 'all 0.15s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
});

const modeCard = (active, isAR) => ({
  flex: 1,
  height: '72px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  fontSize: '14px',
  fontWeight: 500,
  background: active ? DS.primaryLight : '#FFFFFF',
  color: active ? DS.primary : DS.textLabel,
  border: `1px solid ${active ? DS.primary : DS.border}`,
  borderRadius: '12px',
  cursor: 'pointer',
  transition: 'all 0.15s ease',
  boxSizing: 'border-box'
});

const labelStyle = {
  display: 'block',
  fontSize: '14px',
  fontWeight: 500,
  color: DS.textLabel,
  marginBottom: '10px',
};

const inputStyle = (isAR) => ({
  width: '100%',
  height: '36px',
  borderRadius: '8px',
  border: `1px solid ${DS.border}`,
  background: '#FFFFFF',
  padding: '0 12px',
  fontSize: '14px',
  color: DS.textPrimary,
  outline: 'none',
  boxSizing: 'border-box',
  direction: isAR ? 'rtl' : 'ltr'
});

const tableHeader = (isAR) => ({
  fontSize: '14px',
  fontWeight: 500,
  color: DS.textSecondary,
  padding: '12px 16px',
  textAlign: 'inherit',
  background: '#F9FAFB',
  borderBottom: `1px solid ${DS.border}`,
});

const tableRow = (selected) => ({
  fontSize: '14px',
  height: '56px',
  color: DS.textPrimary,
  borderBottom: `1px solid #F1F5F9`,
  background: selected ? DS.bgSecondary : '#FFFFFF',
  transition: 'background 0.2s',
});

const btnPrimary = (disabled, isAR) => ({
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
  transition: 'background 0.2s'
});

const btnSecondary = (isAR) => ({
  height: '36px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  fontSize: '14px',
  fontWeight: 500,
  background: '#FFFFFF',
  color: DS.textLabel,
  border: `1px solid ${DS.border}`,
  borderRadius: '8px',
  padding: '0 16px',
  cursor: 'pointer'
});

const btnDangerLine = (isAR) => ({
  ...btnSecondary(isAR),
  color: DS.primary,
  borderColor: DS.primary,
});

export default function DrawTool({ view }) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState('draw'); // 'draw' | 'styles' (table layer)
  const [activeMode, setActiveMode] = useState(null); 
  const [drawings, setDrawings] = useState([]);
  const [selectedDrawings, setSelectedDrawings] = useState({}); // For list checkboxes
  const [hideAll, setHideAll] = useState(false);

  const isAR = language === 'ar';

  // Style State
  const [styleForm, setStyleForm] = useState({
    name: 'New Drawing',
    description: '',
    color: '#000000',
    opacity: 1,
    outlineColor: '#EF4444',
    outlineWidth: 2,
    size: 10,
    text: 'Custom Text'
  });

  const refs = useRef({ layer: null, sketch: null, isTextMode: false });

  // Initialize Map layers
  useEffect(() => {
    if (!view) return;
    let isMounted = true;
    import('@arcgis/core/layers/GraphicsLayer').then(({ default: GraphicsLayer }) => {
      import('@arcgis/core/widgets/Sketch/SketchViewModel').then(({ default: SketchViewModel }) => {
        if (!isMounted) return;
        const gLayer = new GraphicsLayer({ title: 'User Drawings', id: 'draw-tool-layer' });
        view.map.add(gLayer);

        const sketch = new SketchViewModel({
          view: view,
          layer: gLayer,
          updateOnGraphicClick: true, // Enable interactive editing
          defaultUpdateOptions: { tool: "reshape", enableRotation: true, enableScaling: true }
        });

        refs.current.layer = gLayer;
        refs.current.sketch = sketch;

        sketch.on("create", (event) => {
          if (event.state === "complete") handleGraphicCreated(event.graphic);
        });

        sketch.on("update", (event) => {
          if (event.state === "complete" || event.state === "active") syncDrawingsList();
        });
      });
    });

    return () => {
      isMounted = false;
      if (refs.current.sketch) refs.current.sketch.destroy();
      if (refs.current.layer && view) view.map.remove(refs.current.layer);
    };
  }, [view]);

  // Hide Toggle
  useEffect(() => {
    if (refs.current.layer) {
      refs.current.layer.visible = !hideAll;
    }
  }, [hideAll]);

  // 2) Handle active mode changes
  useEffect(() => {
    if (!refs.current.sketch) return;
    const sketch = refs.current.sketch;
    
    if (!activeMode) {
      sketch.cancel();
      return;
    }

    refs.current.isTextMode = (activeMode === 'text');
    let modeToCall = activeMode;
    if (activeMode === 'text') modeToCall = 'point';

    sketch.create(modeToCall);
  }, [activeMode]);

  // 3) Push style changes to selected graphics immediately
  useEffect(() => {
    if (!refs.current.sketch) return;
    const sketch = refs.current.sketch;
    
    // Update active creation symbols
    if (activeMode === 'polygon' || activeMode === 'rectangle' || activeMode === 'circle') {
      sketch.polygonSymbol = getPolygonSymbol();
    } else if (activeMode === 'polyline') {
      sketch.polylineSymbol = getPolylineSymbol();
    } else if (activeMode === 'point' || activeMode === 'text') {
      sketch.pointSymbol = activeMode === 'text' ? getTextSymbol() : getPointSymbol();
    }

    // Update currently selected graphics
    if (sketch.updateGraphics.length > 0) {
      sketch.updateGraphics.forEach(g => {
        const type = g.attributes?.type || g.geometry.type;
        if (type === 'polygon' || type === 'extent' || type === 'circle' || type === 'rectangle') {
          g.symbol = getPolygonSymbol();
        } else if (type === 'polyline') {
          g.symbol = getPolylineSymbol();
        } else if (type === 'point') {
          g.symbol = getPointSymbol();
        } else if (type === 'text') {
          g.symbol = getTextSymbol();
        }
        // Update attributes too
        g.attributes = { ...g.attributes, name: styleForm.name, description: styleForm.description };
      });
      syncDrawingsList();
    }
  }, [styleForm]);

  const hexToRgba = (hex, alpha) => {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b, alpha];
  };

  const getPolygonSymbol = () => ({
    type: "simple-fill",
    color: hexToRgba(styleForm.color, styleForm.opacity),
    outline: { color: hexToRgba(styleForm.outlineColor, 1), width: styleForm.outlineWidth }
  });

  const getPolylineSymbol = () => ({
    type: "simple-line",
    color: hexToRgba(styleForm.outlineColor, 1),
    width: styleForm.outlineWidth
  });

  const getPointSymbol = () => ({
    type: "simple-marker",
    color: hexToRgba(styleForm.color, styleForm.opacity),
    outline: { color: hexToRgba(styleForm.outlineColor, 1), width: styleForm.outlineWidth },
    size: styleForm.size
  });

  const getTextSymbol = () => ({
    type: "text",
    color: hexToRgba(styleForm.color, styleForm.opacity),
    text: styleForm.text || "Text",
    font: { size: styleForm.size, weight: "bold" }
  });

  const handleGraphicCreated = (graphic) => {
    graphic.attributes = {
      id: Date.now().toString(),
      name: styleForm.name || 'New Drawing',
      description: styleForm.description || '',
      type: refs.current.isTextMode ? 'text' : graphic.geometry.type
    };

    if (refs.current.isTextMode) {
      graphic.symbol = getTextSymbol();
    }

    setActiveMode(null);
    syncDrawingsList();
  };

  const syncDrawingsList = () => {
    if (!refs.current.layer) return;
    const items = refs.current.layer.graphics.map(g => ({
      id: g.attributes?.id,
      name: g.attributes?.name || 'Unnamed',
      type: g.attributes?.type || 'unknown',
      graphic: g
    })).toArray();
    setDrawings(items);
  };

  // Actions
  const handleEditGraphic = (item) => {
    if (!refs.current.sketch) return;
    setStyleForm(prev => ({ ...prev, name: item.graphic.attributes?.name || 'Drawing' }));
    refs.current.sketch.update([item.graphic]);
    setActiveTab('draw'); // Switch to draw tab to show style configuration form
  };

  const handleZoom = (item) => {
    if (view && item.graphic) {
      view.goTo({ target: item.graphic.geometry, zoom: 15 });
    }
  };

  const handleDuplicate = (item) => {
    if (refs.current.layer && item.graphic) {
       const clone = item.graphic.clone();
       clone.attributes.id = Date.now().toString();
       clone.attributes.name = clone.attributes.name + " (Copy)";
       // offset geometry slightly for visibility
       if (clone.geometry.type === "point") {
         clone.geometry.x += 100;
         clone.geometry.y += 100;
       }
       refs.current.layer.add(clone);
       syncDrawingsList();
    }
  };

  const handleDeleteGraphic = (item) => {
    if (refs.current.layer && item.graphic) {
      refs.current.layer.remove(item.graphic);
      syncDrawingsList();
    }
  };

  const deleteSelectedDrawings = () => {
     const toDelete = drawings.filter(d => selectedDrawings[d.id]);
     if (refs.current.layer && toDelete.length > 0) {
        refs.current.layer.removeMany(toDelete.map(d => d.graphic));
        setSelectedDrawings({});
        syncDrawingsList();
     }
  };

  const exportGeoJSON = () => { alert("Exporting selected geometry as GeoJSON."); };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', paddingTop: '20px', direction: isAR ? 'rtl' : 'ltr' }}>
      
      {/* ── TABS ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button style={tabBtn(activeTab === 'draw', isAR)} onClick={() => setActiveTab('draw')}>{t.draw.tabs.draw}</button>
          <button style={tabBtn(activeTab === 'styles', isAR)} onClick={() => setActiveTab('styles')}>{t.draw.tabs.styles}</button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: DS.textLabel, cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={hideAll} 
            onChange={e => setHideAll(e.target.checked)} 
            style={{ accentColor: DS.primary, cursor: 'pointer' }}
          />
          {t.draw.hide}
        </label>
        </div>
      </div>

      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '0 8px 16px 0px' }}>
        
        {activeTab === 'draw' && (
          <>
            {/* ── DRAW CARDS ── */}
            {!activeMode && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
                {[
                  { id: 'point', icon: <MapPin size={22} />, label: t.draw.modes.point },
                  { id: 'polyline', icon: <Minus size={22} />, label: t.draw.modes.polyline },
                  { id: 'polygon', icon: <Hexagon size={22} />, label: t.draw.modes.polygon },
                  { id: 'circle', icon: <Circle size={22} />, label: t.draw.modes.circle },
                  { id: 'rectangle', icon: <Square size={22} />, label: t.draw.modes.rectangle },
                  { id: 'text', icon: <Type size={22} />, label: t.draw.modes.text },
                ].map(m => (
                  <div key={m.id} style={modeCard(activeMode === m.id, isAR)} onClick={() => setActiveMode(prev => prev === m.id ? null : m.id)}>
                    {m.icon}
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>
            )}

            {/* ── STYLE CONFIGURATION ── */}
            {activeMode && (
            <div style={{ padding: '0 0px 80px 0px' }}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <div style={labelStyle}>{t.draw.config.name}</div>
                  <input type="text" style={inputStyle(isAR)} value={styleForm.name} onChange={e => setStyleForm({...styleForm, name: e.target.value})} />
                </div>
              </div>
              
              <div style={{ marginBottom: '16px' }}>
                <div style={labelStyle}>{t.draw.config.description}</div>
                <textarea 
                  style={{...inputStyle(isAR), height: '80px', padding: '12px', resize: 'none'}} 
                  value={styleForm.description} 
                  onChange={e => setStyleForm({...styleForm, description: e.target.value})} 
                />
              </div>

              {activeMode === 'text' && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={labelStyle}>{t.draw.config.annotationText}</div>
                  <input type="text" style={inputStyle(isAR)} value={styleForm.text} onChange={e => setStyleForm({...styleForm, text: e.target.value})} />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <div style={labelStyle}>{t.draw.config.fillColor}</div>
                  <div style={{ position: 'relative' }}>
                    <input type="color" style={{...inputStyle(isAR), padding: '2px', cursor: 'pointer'}} value={styleForm.color} onChange={e => setStyleForm({...styleForm, color: e.target.value})} />
                  </div>
                </div>
                <div>
                  <div style={labelStyle}>{t.draw.config.opacity}: {(styleForm.opacity * 100).toFixed(0)}%</div>
                  <input type="range" min="0" max="1" step="0.1" value={styleForm.opacity} onChange={e => setStyleForm({...styleForm, opacity: parseFloat(e.target.value)})} style={{ width: '100%', height: '36px', accentColor: DS.primary }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <div style={labelStyle}>{t.draw.config.outlineColor}</div>
                  <input type="color" style={{...inputStyle(isAR), padding: '2px', cursor: 'pointer'}} value={styleForm.outlineColor} onChange={e => setStyleForm({...styleForm, outlineColor: e.target.value})} />
                </div>
                <div>
                  <div style={labelStyle}>{t.draw.config.outlineWidth}</div>
                  <input type="number" style={inputStyle(isAR)} min="1" max="20" value={styleForm.outlineWidth} onChange={e => setStyleForm({...styleForm, outlineWidth: parseInt(e.target.value)})} />
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <div style={labelStyle}>{t.draw.config.symbolSize}</div>
                  <input type="number" style={inputStyle(isAR)} min="1" max="100" value={styleForm.size} onChange={e => setStyleForm({...styleForm, size: parseInt(e.target.value)})} />
                </div>
                <div>
                  <div style={labelStyle}>{t.draw.config.units}</div>
                  <select style={inputStyle(isAR)} defaultValue="pixels">
                    <option value="pixels">{t.draw.config.pixels}</option>
                    <option value="points">{t.draw.config.points}</option>
                  </select>
                </div>
              </div>
            </div>
             )}
          </>
        )}

        {/* ── STYLES TAB (Standard Reference Table) ── */}
        {activeTab === 'styles' && (
          <div style={{ marginBottom: '20px', border: `1px solid ${DS.border}`, borderRadius: '12px', overflow: 'hidden', background: '#FFFFFF' }}>
            {drawings.length === 0 ? (
              <div style={{ padding: '40px 16px', textAlign: 'center' }}>
                <div style={{ fontSize: '14px', color: DS.textSecondary }}>{t.draw.table.noDrawings}</div>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                <thead>
                  <tr style={{ background: '#F0F9FF' }}>
                    <th style={{ ...tableHeader(isAR), width: 'auto', paddingLeft: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input 
                          type="checkbox" 
                          style={{ accentColor: DS.primary, margin: 0 }} 
                          onChange={e => {
                            const checked = e.target.checked;
                            const next = {};
                            if (checked) drawings.forEach(d => next[d.id] = true);
                            setSelectedDrawings(next);
                          }}
                          checked={drawings.length > 0 && Object.keys(selectedDrawings).length === drawings.length}
                        />
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.draw.table.name}</span>
                      </div>
                    </th>
                    <th style={{ ...tableHeader(isAR), textAlign: 'center', width: '46px', padding: '12px 8px' }}>{t.draw.table.symbol}</th>
                    <th style={{ ...tableHeader(isAR), width: '105px', paddingRight: '12px', fontSize: '13px' }}>
                      {drawings.length} {drawings.length === 1 ? t.draw.table.drawingCount : t.draw.table.drawingsCount}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {drawings.map((item, idx) => {
                    const symbolColor = item.graphic.symbol?.color;
                    const colorStr = symbolColor ? `rgba(${symbolColor.r}, ${symbolColor.g}, ${symbolColor.b}, ${symbolColor.a})` : '#000';
                    
                    let shapeStyle = {
                      background: colorStr,
                      margin: '0 auto',
                      border: '1px solid rgba(0,0,0,0.1)'
                    };
                    
                    if (item.type === 'polygon' || item.type === 'rectangle' || item.type === 'extent') {
                      shapeStyle = { ...shapeStyle, width: '20px', height: '14px', borderRadius: '3px' };
                    } else if (item.type === 'polyline') {
                      shapeStyle = { ...shapeStyle, width: '22px', height: '4px', borderRadius: '2px' };
                    } else {
                      shapeStyle = { ...shapeStyle, width: '18px', height: '18px', borderRadius: '50%' };
                    }
                    
                    return (
                      <tr key={item.id} style={{ ...tableRow(selectedDrawings[item.id]), background: idx % 2 === 1 ? '#F9FBFE' : '#FFFFFF' }}>
                        <td style={{ padding: '12px', fontWeight: 500 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <input 
                              type="checkbox" 
                              style={{ accentColor: DS.primary, margin: 0 }} 
                              checked={selectedDrawings[item.id] || false} 
                              onChange={e => setSelectedDrawings({...selectedDrawings, [item.id]: e.target.checked})} 
                            />
                            <span style={{ fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={item.name}>{item.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px 0', textAlign: 'center', width: '46px' }}>
                          <div style={shapeStyle} />
                        </td>
                        <td style={{ padding: '12px 12px 12px 0px', width: '105px' }}>
                          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', paddingRight: '4px' }}>
                            <button onClick={() => handleEditGraphic(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: DS.textSecondary, padding: 0 }} title="Edit"><Edit2 size={16} /></button>
                            <button onClick={() => handleZoom(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: DS.textSecondary, padding: 0 }} title="Zoom"><ZoomIn size={16} /></button>
                            <button onClick={() => handleDuplicate(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: DS.textSecondary, padding: 0 }} title="Duplicate"><Copy size={16} /></button>
                            <button onClick={() => handleDeleteGraphic(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: DS.primary, padding: 0 }} title="Delete"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

      </div>

      {/* ── FIXED FOOTER ── */}
      <div style={{ padding: '16px 0', borderTop: `1px solid ${DS.borderLight}`, display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
        {activeTab === 'draw' && activeMode && (
          <button style={btnSecondary(isAR)} onClick={() => setActiveMode(null)}>{t.draw.footer.cancel}</button>
        )}
        
        {activeTab === 'styles' && drawings.length > 0 && (
          <>
            <button style={btnDangerLine(isAR)} onClick={deleteSelectedDrawings}>
              <Trash2 size={16} /> {t.draw.footer.deleteSelected}
            </button>
            <button style={btnPrimary(false, isAR)} onClick={exportGeoJSON}>
              <Download size={16} /> {t.draw.footer.export}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
