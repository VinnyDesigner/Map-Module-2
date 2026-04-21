import React, { useState, useEffect, useRef } from 'react';
import {
  Layers, CheckSquare, Square, User, Mail, 
  Building2, AlignLeft, Send, CheckCircle2, ChevronRight, 
  AlertCircle, Circle, Hexagon, History, ChevronLeft
} from 'lucide-react';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';

/* ── BSDI Design Tokens ─────────────────────────────────────── */
const DS = {
  primary:       '#EF4444',
  primaryLight:  '#FEF2F2',
  textPrimary:   '#111827',
  textSecondary: '#6B7280',
  textLabel:     '#374151',
  border:        '#E5E7EB',
  borderLight:   '#F1F5F9',
  bgSecondary:   '#F9FAFB',
  success:       '#22C55E',
  successLight:  '#F0FDF4',
  radiusCard:    '12px',
};

/* ── Custom Styles ──────────────────────────────────────── */
const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  overflow: 'hidden',
};

const inputStyle = (hasErr) => ({
  width: '100%',
  height: '36px',
  borderRadius: '8px',
  border: `1px solid ${hasErr ? DS.primary : DS.border}`,
  background: '#FFFFFF',
  padding: '0 12px',
  fontSize: '14px',
  color: DS.textPrimary,
  marginBottom: '4px',
  outline: 'none',
  boxSizing: 'border-box'
});

const textareaStyle = (hasErr) => ({
  width: '100%',
  borderRadius: '8px',
  border: `1px solid ${hasErr ? DS.primary : DS.border}`,
  background: '#FFFFFF',
  padding: '8px 12px',
  fontSize: '14px',
  color: DS.textPrimary,
  minHeight: '72px',
  resize: 'vertical',
  fontFamily: 'inherit',
  marginBottom: '4px',
  outline: 'none',
  boxSizing: 'border-box'
});

const labelStyle = {
  display: 'block',
  fontSize: '13px',
  fontWeight: 500,
  color: DS.textLabel,
  marginBottom: '6px',
};

const btnPrimary = {
  height: '36px',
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
  padding: '0 20px',
  cursor: 'pointer',
  transition: 'background 0.2s',
  width: '100%',
};

const btnSecondary = {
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
  padding: '0 20px',
  cursor: 'pointer',
  width: '100%',
};

const tabBtn = (active) => ({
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
});

const modeCard = (active) => ({
  flex: 1,
  height: '72px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  fontSize: '13px',
  fontWeight: 500,
  background: active ? DS.primaryLight : '#FFFFFF',
  color: active ? DS.primary : DS.textSecondary,
  border: `1px solid ${active ? DS.primary : DS.border}`,
  borderRadius: '12px',
  cursor: 'pointer',
  transition: 'all 0.15s ease',
  boxSizing: 'border-box',
});

/* ── Logging Helpers ─────────────────────────────────────────── */
const LOG_KEY = 'bsdi_data_request_logs';
const readLogs   = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; } };
const appendLog  = (entry) => { const logs = [entry, ...readLogs()]; localStorage.setItem(LOG_KEY, JSON.stringify(logs)); };

/* ── Dummy Layers for Mocking API Response ──────────────────── */
const DUMMY_LAYERS = ["Topographic Database", "Utility Network", "Transportation Maps", "Zoning Classifications", "Cadastral Parcels"];

/* ═══════════════════════════════════════════════════════════════ */
export default function DataRequestTool({ view }) {
  const [activeTab, setActiveTab] = useState('request'); // 'request' | 'history'
  const [stage, setStage] = useState(1); // 1=Area, 2=Layers, 3=Form, 4=Success
  
  const [geometry, setGeometry] = useState(null);
  const [drawingMode, setDrawingMode] = useState(null);
  const [availableLayers, setAvailableLayers] = useState([]);
  const [selectedLayers, setSelectedLayers] = useState([]);
  
  const [form, setForm] = useState({ name: '', email: '', organization: '', details: '' });
  const [errors, setErrors] = useState({});
  const [logs, setLogs] = useState([]);

  const layerRef = useRef(null);
  const sketchRef = useRef(null);

  /* Load logs on mount */
  useEffect(() => { setLogs(readLogs()); }, []);

  /* ── 1) Setup SketchViewModel ── */
  useEffect(() => {
    if (!view) return;

    if (!layerRef.current) {
      layerRef.current = new GraphicsLayer({ id: 'data-request-layer' });
      view.map.add(layerRef.current);
    }

    const initSketch = async () => {
      const { default: SketchViewModel } = await import('@arcgis/core/widgets/Sketch/SketchViewModel');
      
      if (!sketchRef.current) {
        sketchRef.current = new SketchViewModel({
          view: view,
          layer: layerRef.current,
          polygonSymbol: {
            type: "simple-fill",
            color: [239, 68, 68, 0.2],
            style: "solid",
            outline: {
              color: [239, 68, 68, 0.8],
              width: 2
            }
          },
          defaultUpdateOptions: { tool: "reshape" }
        });

        sketchRef.current.on('create', (event) => {
          if (event.state === 'complete') {
            setDrawingMode(null);
            setGeometry(event.graphic.geometry);
            
            // Simulate fetching intersecting layers from backend and autoprogress
            setTimeout(() => {
              setAvailableLayers(DUMMY_LAYERS);
              setSelectedLayers([]);
              setStage(2); // Automatically advance on success
            }, 500);
          }
          if (event.state === 'cancel') {
            setDrawingMode(null);
          }
        });
      }
    };

    initSketch();

    return () => {
      if (sketchRef.current) {
        sketchRef.current.cancel();
        sketchRef.current.destroy();
        sketchRef.current = null;
      }
      if (view && layerRef.current) {
        view.map.remove(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [view]);

  /* ── 2) Actions ── */
  const handleDrawArea = (tool) => {
    if (!sketchRef.current) return;
    layerRef.current.removeAll();
    setGeometry(null);
    setAvailableLayers([]);
    setSelectedLayers([]);
    setDrawingMode(tool);
    sketchRef.current.create(tool);
  };

  const toggleLayer = (layerName) => {
    setSelectedLayers(prev => 
      prev.includes(layerName) ? prev.filter(l => l !== layerName) : [...prev, layerName]
    );
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full Name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.organization.trim()) e.organization = 'Organization is required';
    if (!form.details.trim()) e.details = 'Description is required';
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    
    const entry = {
      id: `REQ-${Date.now().toString().slice(-6)}`,
      user: form.name,
      email: form.email,
      organization: form.organization,
      details: form.details,
      layers: selectedLayers.length,
      date: new Date().toLocaleString(),
    };
    
    appendLog(entry);
    setLogs(readLogs());
    setStage(4); // Success

    if (layerRef.current) {
      layerRef.current.removeAll();
    }
  };

  const resetTool = () => {
    setStage(1);
    setGeometry(null);
    setAvailableLayers([]);
    setSelectedLayers([]);
    setForm({ name: '', email: '', organization: '', details: '' });
    setErrors({});
    if (layerRef.current) {
      layerRef.current.removeAll();
    }
  };

  /* ── Form Field Helper ── */
  const renderField = (key, label, icon, placeholder, type = 'text') => (
    <div style={{ marginBottom: '16px' }}>
      <label style={labelStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {icon} {label}
        </div>
      </label>
      {type === 'textarea' ? (
        <textarea
          placeholder={placeholder}
          value={form[key]}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          style={textareaStyle(!!errors[key])}
        />
      ) : (
        <input
          type={type}
          placeholder={placeholder}
          value={form[key]}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
          style={inputStyle(!!errors[key])}
        />
      )}
      {errors[key] && <div style={{ fontSize: '11px', color: DS.primary, display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={12}/> {errors[key]}</div>}
    </div>
  );

  /* ─────────────────────────────────────────────────────────── */
  return (
    <div style={containerStyle}>
      
      {/* TABS (Request / History) */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', paddingRight: '4px' }}>
        <button style={tabBtn(activeTab === 'request')} onClick={() => setActiveTab('request')}>
          Request
        </button>
        <button style={tabBtn(activeTab === 'history')} onClick={() => setActiveTab('history')}>
          History
        </button>
      </div>

      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
        
        {/* ======================================================== */}
        {/* TAB: HISTORY                                             */}
        {/* ======================================================== */}
        {activeTab === 'history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {logs.length === 0 ? (
               <div style={{ padding: '30px 20px', textAlign: 'center', border: `1px dashed ${DS.border}`, borderRadius: '12px', background: 'rgba(255,255,255,0.5)', color: DS.textSecondary, fontSize: '14px' }}>
                 No previous requests found.
               </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} style={{ 
                  background: 'rgba(255, 255, 255, 0.8)', 
                  border: `1px solid ${DS.borderLight}`, 
                  borderRadius: DS.radiusCard, 
                  padding: '12px', 
                  display: 'flex', flexDirection: 'column' 
                }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                     <span style={{ fontSize: '13px', fontWeight: 600, color: DS.primary }}>{log.id}</span>
                     <span style={{ fontSize: '11px', color: DS.textSecondary }}>{log.date}</span>
                   </div>
                   <span style={{ fontSize: '14px', color: DS.textPrimary, fontWeight: 500 }}>{log.layers} Layers Requested</span>
                   <span style={{ fontSize: '12px', color: DS.textSecondary }}>{log.organization}</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB: REQUEST (Wizard: Stages 1-4)                        */}
        {/* ======================================================== */}
        {activeTab === 'request' && (
          <>
            {/* STAGE 1: MAP AREA SELECTION */}
            {stage === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '12px' }}>
                <p style={{ fontSize: '13px', color: DS.textSecondary, margin: '0 0 4px 0', lineHeight: '1.5' }}>
                  Select a shape tool and draw on the map to define your area of interest.
                </p>
                <div style={{ display: 'flex', gap: '12px', marginBottom: '4px' }}>
                  {[
                    { id: 'circle', icon: <Circle size={24} />, label: 'Circle' },
                    { id: 'rectangle', icon: <Square size={24} />, label: 'Rectangle' },
                    { id: 'polygon', icon: <Hexagon size={24} />, label: 'Polygon' },
                  ].map(m => (
                    <div
                      key={m.id}
                      style={modeCard(drawingMode === m.id)}
                      onClick={() => handleDrawArea(m.id)}
                    >
                      <div style={{ paddingBottom: '2px' }}>{m.icon}</div>
                      <span>{m.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STAGE 2: AVAILABLE LAYERS */}
            {stage === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', gap: '12px' }}>
                  <span style={{ fontSize: '13px', color: DS.textSecondary, flex: 1, lineHeight: '1.4' }}>
                    Intersecting datasets found. Select the layers you need:
                  </span>
                  <div style={{ fontSize: '12px', background: DS.bgSecondary, padding: '6px 12px', borderRadius: '12px', color: DS.textSecondary, display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                    <span>{selectedLayers.length}/{availableLayers.length}</span>
                    <span>Selected</span>
                  </div>
                </div>
                
                <div style={{ border: `1px solid ${DS.border}`, borderRadius: '8px', overflow: 'hidden' }}>
                  {availableLayers.map((layer, idx) => {
                    const isSelected = selectedLayers.includes(layer);
                    return (
                      <div 
                        key={layer}
                        onClick={() => toggleLayer(layer)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '10px',
                          padding: '12px', background: isSelected ? DS.primaryLight : '#FFFFFF',
                          borderBottom: idx === availableLayers.length - 1 ? 'none' : `1px solid ${DS.borderLight}`,
                          cursor: 'pointer', transition: 'background 0.2s'
                        }}
                      >
                        {isSelected ? <CheckSquare size={18} color={DS.primary} /> : <Square size={18} color={DS.textSecondary} />}
                        <span style={{ fontSize: '13px', fontWeight: 500, color: isSelected ? DS.primary : DS.textPrimary }}>
                          {layer}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Navigation Buttons for Stage 2 */}
                <div style={{ display: 'flex', gap: '12px', marginTop: 'auto', paddingTop: '16px', justifyContent: 'flex-end' }}>
                   <button style={{ ...btnSecondary, width: 'auto' }} onClick={() => { setGeometry(null); setStage(1); }}>
                      Redraw Area
                   </button>
                   <button style={{ ...btnPrimary, width: '100px', opacity: selectedLayers.length > 0 ? 1 : 0.5, pointerEvents: selectedLayers.length > 0 ? 'auto' : 'none' }} onClick={() => setStage(3)}>
                     Next
                   </button>
                </div>
              </div>
            )}

            {/* STAGE 3: REQUEST FORM */}
            {stage === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                
                {renderField('name', 'Full Name', <User size={14} />, 'e.g. John Doe')}
                {renderField('email', 'Email Address', <Mail size={14} />, 'john@example.com', 'email')}
                {renderField('organization', 'Organization', <Building2 size={14} />, 'Your Department or Company')}
                {renderField('details', 'Description', <AlignLeft size={14} />, 'Describe the intended use for this data...', 'textarea')}

                {/* Standalone submit buttons OUTSIDE the box */}
                <div style={{ display: 'flex', gap: '12px', marginTop: 'auto', paddingTop: '16px', justifyContent: 'flex-end' }}>
                   <button style={{ ...btnSecondary, width: 'auto' }} onClick={() => setStage(2)}>
                      Back
                   </button>
                   <button style={{ ...btnPrimary, width: 'auto' }} onClick={handleSubmit}>
                     Submit Request
                   </button>
                </div>
                
              </div>
            )}

            {/* STAGE 4: SUCCESS */}
            {stage === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', padding: '20px 16px', height: '100%', boxSizing: 'border-box' }}>
                <style>{`
                  @keyframes successPulse {
                    0% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.4); }
                    70% { box-shadow: 0 0 0 20px rgba(34, 197, 94, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
                  }
                  .animated-success-icon { animation: successPulse 2s infinite; }
                `}</style>
                
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', flex: 1 }}>
                  {/* Icon */}
                  <div className="animated-success-icon" style={{
                    width: '72px', height: '72px', borderRadius: '50%',
                    background: DS.successLight, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', marginBottom: '12px', border: `2px solid ${DS.success}`
                  }}>
                    <CheckCircle2 size={36} color={DS.success} />
                  </div>

                  {/* Title */}
                  <div style={{ fontSize: '16px', fontWeight: 500, color: '#111827', marginBottom: '8px' }}>
                    Request submitted for approval
                  </div>
                  
                  {/* Description */}
                  <p style={{ fontSize: '13px', color: '#6B7280', lineHeight: 1.5, margin: '0 0 16px 0', padding: '0 8px' }}>
                    Your spatial data request for {selectedLayers.length} layers has been logged. You will receive an email shortly with tracking details.
                  </p>

                  <div style={{ width: '100%', height: '1px', background: DS.borderLight, marginBottom: '20px' }} />

                  {/* Reference Number */}
                  <div style={{ 
                    width: '100%', 
                    textAlign: 'center', 
                    background: 'rgba(255, 255, 255, 0.85)',
                    padding: '16px',
                    borderRadius: '12px',
                    marginBottom: '32px' 
                  }}>
                    <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px', textTransform: 'uppercase' }}>REFERENCE NUMBER</div>
                    <div style={{ fontSize: '20px', fontWeight: 700, color: '#EF4444', letterSpacing: '1px' }}>
                      {logs[0]?.id || 'REQ-000000'}
                    </div>
                  </div>

                  {/* Button */}
                  <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
                    <button style={{ ...btnPrimary, width: 'auto', borderRadius: '10px' }} onClick={resetTool}>
                      Start New Request
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}
