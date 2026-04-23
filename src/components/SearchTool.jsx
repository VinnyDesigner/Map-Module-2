import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, MousePointerClick, Square, Hexagon, 
  Trash2, Play, ChevronDown, ChevronRight, 
  Loader2, Globe, MapPin, ZoomIn, FileSearch, Filter,
  Plus, X, ArrowLeft, Terminal, Layout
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

const btnPrimary = (isAR) => ({
  height: '36px',
  padding: '0 16px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  fontSize: '14px',
  fontWeight: 500,
  background: DS.primary,
  color: '#FFFFFF',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
  transition: 'all 0.2s ease'
});

const btnSecondary = (active, isAR) => ({
  height: '36px',
  padding: '0 16px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  fontSize: '14px',
  fontWeight: 500,
  background: active ? DS.primaryLight : '#FFFFFF',
  color: active ? DS.primary : DS.textLabel,
  border: `1px solid ${active ? DS.primary : DS.border}`,
  borderRadius: '8px',
  cursor: 'pointer',
  transition: 'all 0.2s ease'
});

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
  gap: '8px'
});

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

const operators = ['=', '<>', '>', '<', '>=', '<=', 'LIKE', 'IN'];

export default function SearchTool({ view, layers }) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState('quick'); // 'graphic', 'quick', 'advanced'
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  
  // Quick Search State
  const [quickSearch, setQuickSearch] = useState({ layerId: '', text: '' });

  // Advanced Search - Step 1 State
  const [advStep, setAdvStep] = useState(1);
  const [selectionType, setSelectionType] = useState('new');
  const [advLayerId, setAdvLayerId] = useState('');
  
  // Advanced Search - Step 2 State
  const [clauses, setClauses] = useState([{ id: Date.now(), field: '', operator: '=', value: '', joiner: 'AND' }]);
  const [sqlModeActive, setSqlModeActive] = useState(false);
  const [manualSql, setManualSql] = useState('');
  const [invertSelection, setInvertSelection] = useState(false);

  const [fields, setFields] = useState([]);
  const [activeGraphicMode, setActiveGraphicMode] = useState(null);

  const sketchRef = useRef(null);
  const graphicsLayerRef = useRef(null);
  const resultsHighlightLayerRef = useRef(null);

  const isAR = language === 'ar';

  // ─── INITIALIZATION ──────────────────────────────────────────
  useEffect(() => {
    if (!view) return;
    let gLayer, hLayer;

    const setupLayers = async () => {
      const [{ default: GraphicsLayer }, { default: SketchViewModel }] = await Promise.all([
        import('@arcgis/core/layers/GraphicsLayer'),
        import('@arcgis/core/widgets/Sketch/SketchViewModel')
      ]);
      
      gLayer = new GraphicsLayer({ id: 'search-draw-layer' });
      hLayer = new GraphicsLayer({ id: 'search-highlight-layer' });
      view.map.addMany([gLayer, hLayer]);
      graphicsLayerRef.current = gLayer;
      resultsHighlightLayerRef.current = hLayer;

      sketchRef.current = new SketchViewModel({
        view: view,
        layer: gLayer,
        defaultCreateOptions: { hasZ: false }
      });

      sketchRef.current.on('create', (event) => {
        if (event.state === 'complete') {
          setActiveGraphicMode(null);
          // Auto-trigger search when drawing finishes
          handleExecuteSearch();
        }
      });
    };
    setupLayers();

    return () => {
      if (gLayer) view.map.remove(gLayer);
      if (hLayer) view.map.remove(hLayer);
      if (sketchRef.current) sketchRef.current.destroy();
    };
  }, [view]);

  // Clear results when switching tabs
  useEffect(() => {
    setResults([]);
    setActiveGraphicMode(null);
    if (graphicsLayerRef.current) graphicsLayerRef.current.removeAll();
  }, [activeTab]);

  // Handle active Graphic Mode
  useEffect(() => {
    if (!sketchRef.current) return;
    if (activeGraphicMode) {
      if (graphicsLayerRef.current) graphicsLayerRef.current.removeAll();
      sketchRef.current.create(activeGraphicMode);
    } else {
      sketchRef.current.cancel();
    }
  }, [activeGraphicMode]);

  // ─── EFFECTS ────────────────────────────────────────────────
  useEffect(() => {
    if (advLayerId) {
      setFields([
        { name: 'BLOCK_NO', alias: 'Block Number' },
        { name: 'ZONE_TYPE', alias: 'Zone Type' },
        { name: 'OWNERSHIP', alias: 'Ownership' },
        { name: 'PARCEL_ID', alias: 'Parcel ID' },
        { name: 'AREA_SQM', alias: 'Area (sqm)' }
      ]);
    }
  }, [advLayerId]);

  // Build SQL from clauses automatically
  useEffect(() => {
    if (!sqlModeActive) {
      const sqlParts = clauses.map((c, i) => {
        const val = c.value ? `'${c.value}'` : "''";
        const part = `${c.field || 'FIELD'} ${c.operator} ${val}`;
        return i === 0 ? part : `${c.joiner} ${part}`;
      });
      let finalSql = sqlParts.join(' ');
      if (invertSelection) finalSql = `NOT (${finalSql})`;
      setManualSql(finalSql);
    }
  }, [clauses, invertSelection, sqlModeActive]);

  // ─── HANDLERS ──────────────────────────────────────────────
  const handleAddClause = () => {
    setClauses([...clauses, { id: Date.now(), field: '', operator: '=', value: '', joiner: 'AND' }]);
  };

  const handleRemoveClause = (id) => {
    if (clauses.length > 1) {
      setClauses(clauses.filter(c => c.id !== id));
    }
  };

  const updateClause = (id, updates) => {
    setClauses(clauses.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const handleExecuteSearch = async () => {
    setLoading(true);
    // Simulation of query logic based on selectionType
    const whereClause = manualSql;
    
    setTimeout(() => {
      const newResults = [
        { id: Math.random(), name: `Search Result ${results.length + 1}`, block: '304', zone: 'Residential', type: 'Private' },
        { id: Math.random(), name: `Search Result ${results.length + 2}`, block: '442', zone: 'Commercial', type: 'Public' }
      ];

      if (selectionType === 'new') {
        setResults(newResults);
      } else if (selectionType === 'add') {
        setResults([...results, ...newResults]);
      } else if (selectionType === 'remove') {
        // Mock remove — just filter out some
        setResults(results.slice(1));
      } else if (selectionType === 'subset') {
        // Mock subset — filter current
        setResults(results.filter((_, i) => i % 2 === 0));
      }

      setLoading(false);
    }, 1000);
  };

  const handleClear = () => {
    setResults([]);
    setAdvStep(1);
    setClauses([{ id: Date.now(), field: '', operator: '=', value: '', joiner: 'AND' }]);
    setSelectionType('new');
    setAdvLayerId('');
    if (resultsHighlightLayerRef.current) resultsHighlightLayerRef.current.removeAll();
  };

  const handleZoomToResult = (item) => {
    if (view) view.goTo({ center: view.center, zoom: 14 });
  };

  // ─── COMPONENT RENDERS ──────────────────────────────────────
  const Step1 = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <label style={{ fontSize: '14px', fontWeight: 500, color: DS.textLabel, display: 'block', marginBottom: '8px' }}>{t.search.inputLayer}</label>
        <select style={inputStyle(isAR)} value={advLayerId} onChange={e => setAdvLayerId(e.target.value)}>
          <option value="">{t.search.step1.selectLayerDefault}</option>
          <option value="parcels">Parcels</option>
          <option value="addresses">Addresses</option>
          <option value="roads">Road Centerlines</option>
        </select>
      </div>

      <div>
        <label style={{ fontSize: '14px', fontWeight: 500, color: DS.textLabel, display: 'block', marginBottom: '8px' }}>{t.search.selectionType}</label>
        <select style={inputStyle(isAR)} value={selectionType} onChange={e => setSelectionType(e.target.value)}>
          <option value="new">{t.search.step1.selectionType.new}</option>
          <option value="add">{t.search.step1.selectionType.add}</option>
          <option value="remove">{t.search.step1.selectionType.remove}</option>
          <option value="subset">{t.search.step1.selectionType.subset}</option>
        </select>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
        <button style={{ ...btnSecondary(false, isAR), flex: 1 }} onClick={handleClear}>{t.measure.clear}</button>
        <button 
          style={{ ...btnPrimary(isAR), flex: 1, opacity: advLayerId ? 1 : 0.5, cursor: advLayerId ? 'pointer' : 'not-allowed' }} 
          disabled={!advLayerId}
          onClick={() => setAdvStep(2)}
        >
          {t.search.next}
        </button>
      </div>
    </div>
  );

  const Step2 = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* HEADER CONTROLS (Fixed) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button style={{ ...btnSecondary(false, isAR), width: '30px', height: '30px', padding: 0 }} onClick={() => setAdvStep(1)}>
            <ArrowLeft size={16} style={{ transform: isAR ? 'rotate(180deg)' : 'none' }} />
          </button>
          <span style={{ fontSize: '16px', fontWeight: 500, color: DS.textPrimary }}>{t.search.queryBuilder}</span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '14px', color: DS.textSecondary }}>{t.search.sqlMode}</span>
          <div 
            onClick={() => setSqlModeActive(!sqlModeActive)}
            style={{ 
              width: '44px', height: '22px', borderRadius: '12px', background: sqlModeActive ? DS.primary : '#D1D5DB', 
              position: 'relative', cursor: 'pointer', transition: 'all 0.3s'
            }}
          >
            <div style={{ 
              width: '18px', height: '18px', borderRadius: '50%', background: '#fff', 
              position: 'absolute', top: '2px', left: isAR ? (sqlModeActive ? '2px' : '24px') : (sqlModeActive ? '24px' : '2px'),
              transition: 'all 0.3s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
            }} />
          </div>
        </div>
      </div>

      {/* SCROLLABLE CLAUSE SECTION */}
      {!sqlModeActive && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {clauses.map((clause, idx) => (
            <div key={clause.id} style={{ 
              background: '#FFFFFF', 
              border: `1px solid ${DS.border}`, 
              borderRadius: '12px', 
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              {/* Card Header: WHERE or JOINER */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {idx === 0 ? (
                  <span style={{ fontSize: '14px', fontWeight: 500, color: DS.textSecondary }}>{t.search.where}</span>
                ) : (
                  <select 
                    style={{ 
                      ...inputStyle(isAR), width: '80px', height: '30px', fontSize: '12px', fontWeight: 500,
                      padding: '0 8px', color: DS.textSecondary
                    }}
                    value={clause.joiner} 
                    onChange={e => updateClause(clause.id, { joiner: e.target.value })}
                  >
                    <option value="AND">{t.search.and}</option>
                    <option value="OR">{t.search.or}</option>
                  </select>
                )}
                <button 
                  style={{ background: 'transparent', border: 'none', padding: '4px', cursor: 'pointer', color: DS.textSecondary }} 
                  onClick={() => handleRemoveClause(clause.id)}
                >
                   <Trash2 size={18} />
                </button>
              </div>

              {/* Card Content Row */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <select style={{ ...inputStyle(isAR), flex: 3 }} value={clause.field} onChange={e => updateClause(clause.id, { field: e.target.value })}>
                  <option value="">{t.search.step2.selectFieldDefault}</option>
                  {fields.map(f => <option key={f.name} value={f.name}>{f.alias}</option>)}
                </select>
                <select style={{ ...inputStyle(isAR), flex: 2 }} value={clause.operator} onChange={e => updateClause(clause.id, { operator: e.target.value })}>
                  {operators.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
                <input 
                  type="text" 
                  style={{ ...inputStyle(isAR), flex: 4 }} 
                  placeholder={t.search.step2.valuePlaceholder} 
                  value={clause.value}
                  onChange={e => updateClause(clause.id, { value: e.target.value })}
                />
              </div>
            </div>
          ))}
          
          <button 
            style={{ 
              width: '100%', height: '36px', borderRadius: '8px', border: `1px dashed ${DS.border}`, 
              background: 'transparent', color: DS.textSecondary, fontSize: '14px', fontWeight: 500,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
              cursor: 'pointer'
            }} 
            onClick={handleAddClause}
          >
            <Plus size={16} /> {t.search.addClause}
          </button>
        </div>
      )}
      {/* SQL EDITOR */}
      {sqlModeActive && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
          <label style={{ fontSize: '11px', fontWeight: 700, color: DS.textSecondary, textTransform: 'uppercase' }}>{t.search.sqlQuery}</label>
          <textarea 
            style={{ ...inputStyle(isAR), height: '120px', padding: '12px', fontFamily: 'monospace', fontSize: '12px', resize: 'none', textAlign: 'left', direction: 'ltr' }} 
            value={manualSql}
            onChange={e => setManualSql(e.target.value)}
          />
          <div style={{ fontSize: '10px', color: DS.textSecondary }}>{t.search.sqlModeWarning}</div>
        </div>
      )}

      {/* OPTIONS & ACTIONS (Fixed) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', borderTop: `1px solid ${DS.borderLight}`, paddingTop: '16px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: DS.textPrimary, cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={invertSelection}
            onChange={e => setInvertSelection(e.target.checked)}
            style={{ width: '16px', height: '16px', accentColor: DS.primary }}
          />
          {t.search.invertSelection}
        </label>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button style={{ ...btnSecondary(false, isAR), flex: 1 }} onClick={handleClear}>{t.layers.reset}</button>
          <button style={{ ...btnPrimary(isAR), flex: 1 }} onClick={handleExecuteSearch}>
            {t.search.applyQuery}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%', overflow: 'hidden', padding: '12px 0 20px 0' }}>
      
      {/* ── TABS ── */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexShrink: 0 }}>
        <button style={tabBtn(activeTab === 'quick', isAR)} onClick={() => setActiveTab('quick')}>
          {t.search.quick}
        </button>
        <button style={tabBtn(activeTab === 'graphic', isAR)} onClick={() => setActiveTab('graphic')}>
          {t.search.graphic}
        </button>
        <button style={tabBtn(activeTab === 'advanced', isAR)} onClick={() => setActiveTab('advanced')}>
          {t.search.advanced}
        </button>
      </div>

      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto' }}>
        
        {/* QUICK SEARCH */}
        {activeTab === 'quick' && (
           <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                 <label style={{ fontSize: '12px', fontWeight: 600, color: DS.textSecondary, display: 'block', marginBottom: '8px' }}>{t.search.selectLayer}</label>
                 <select style={inputStyle(isAR)} value={quickSearch.layerId} onChange={e => setQuickSearch({...quickSearch, layerId: e.target.value})}>
                    <option value="">{t.search.step1.selectLayerDefault}</option>
                    <option value="address">Addresses</option>
                    <option value="parcel">Parcels</option>
                 </select>
              </div>
               <div>
                  <label style={{ fontSize: '14px', fontWeight: 500, color: DS.textLabel, display: 'block', marginBottom: '8px' }}>{t.search.searchValue}</label>
                  <div style={{ position: 'relative' }}>
                    <input type="text" style={{ ...inputStyle(isAR), paddingLeft: isAR ? '12px' : '40px', paddingRight: isAR ? '40px' : '12px' }} placeholder="e.g. 1024" value={quickSearch.text} onChange={e => setQuickSearch({...quickSearch, text: e.target.value})} />
                    <Search size={16} color={DS.textSecondary} style={{ position: 'absolute', right: isAR ? '12px' : 'auto', left: isAR ? 'auto' : '12px', top: '10px' }} />
                  </div>
               </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                 <button style={{ ...btnPrimary(isAR), flex: 1 }} onClick={handleExecuteSearch}>{t.search.searchBtn}</button>
                 <button style={{ ...btnSecondary(false, isAR), padding: '0 12px' }} onClick={handleClear}><Trash2 size={16} /></button>
              </div>
           </div>
        )}

        {/* GRAPHIC SEARCH */}
        {activeTab === 'graphic' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
             <p style={{ fontSize: '14px', color: DS.textSecondary, margin: '0 0 4px 0' }}>{t.search.drawInstruction}</p>
             <div style={{ display: 'flex', gap: '12px' }}>
                {[
                  { id: 'point', icon: <MapPin size={18} />, label: t.search.point },
                  { id: 'rectangle', icon: <Square size={18} />, label: t.search.rect },
                  { id: 'polygon', icon: <Hexagon size={18} />, label: t.search.poly },
                ].map(m => (
                  <button 
                    key={m.id} 
                    style={{ ...btnSecondary(activeGraphicMode === m.id, isAR), flex: 1, flexDirection: 'column', height: '72px', gap: '4px' }}
                    onClick={() => setActiveGraphicMode(prev => prev === m.id ? null : m.id)}
                  >
                    {m.icon}
                    <span style={{ fontSize: '12px' }}>{m.label}</span>
                  </button>
                ))}
             </div>
          </div>
        )}

        {/* ADVANCED WIZARD */}
        {activeTab === 'advanced' && (advStep === 1 ? <Step1 /> : <Step2 />)}

        {/* ── RESULTS SECTION (Scrollable Container) ── */}
        <div style={{ 
          marginTop: '20px',
          background: '#FFFFFF',
          borderRadius: '16px',
          border: `1px solid ${DS.border}`,
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '400px',
          overflow: 'hidden'
        }}>
          {/* Results Header (Sticky-like) */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between', 
              marginBottom: '12px',
              paddingBottom: '8px',
              borderBottom: results.length > 0 ? `1px solid ${DS.borderLight}` : 'none'
            }}>
            <span style={{ fontSize: '14px', fontWeight: 500, color: DS.textPrimary }}>{t.search.results}</span>
            {results.length > 0 && (
              <span style={{ 
                fontSize: '12px', 
                color: '#FFFFFF', 
                background: DS.primary, 
                padding: '2px 8px', 
                borderRadius: '4px', 
                fontWeight: 500,
                minWidth: '20px',
                textAlign: 'center'
              }}>
                {results.length}
              </span>
            )}
          </div>

          {/* Inner Scrollable List */}
          <div style={{ 
            overflowY: 'auto', 
            flex: 1
          }}>
            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '32px 0', color: DS.primary, fontSize: '14px' }}>
                <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                {t.search.searching}
              </div>
            )}

            {!loading && results.length === 0 && (
              <div style={{ 
                height: '100px', 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center', 
                color: DS.textSecondary, 
                gap: '8px'
              }}>
                <Globe size={20} style={{ opacity: 0.3 }} />
                <span style={{ fontSize: '14px', fontWeight: 500 }}>{t.search.noResults}</span>
              </div>
            )}

            {!loading && results.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                 {results.map((item, idx) => (
                   <div 
                    key={item.id} 
                    style={{ 
                      background: '#FFFFFF', 
                      border: `1px solid ${DS.borderLight}`, 
                      borderRadius: '12px', 
                      padding: '10px', 
                      cursor: 'pointer', 
                      transition: 'all 0.2s',
                      marginBottom: idx === results.length - 1 ? 0 : '8px',
                    }} 
                    onClick={() => handleZoomToResult(item)}
                   >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                         <span style={{ fontSize: '14px', fontWeight: 500, color: DS.textPrimary }}>{item.name}</span>
                         <ZoomIn size={14} color={DS.textSecondary} style={{ transform: isAR ? 'scaleX(-1)' : 'none' }} />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', direction: isAR ? 'rtl' : 'ltr' }}>
                         <div>
                            <div style={{ fontSize: '12px', color: DS.textSecondary, textTransform: 'uppercase', letterSpacing: '0.02em' }}>{t.search.block}</div>
                            <div style={{ fontSize: '13px', color: DS.textPrimary }}>{item.block}</div>
                         </div>
                         <div>
                            <div style={{ fontSize: '12px', color: DS.textSecondary, textTransform: 'uppercase', letterSpacing: '0.02em' }}>{t.search.zone}</div>
                            <div style={{ fontSize: '13px', color: DS.textPrimary }}>{item.zone}</div>
                         </div>
                      </div>
                   </div>
                 ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
