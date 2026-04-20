import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, CheckCircle2, XCircle, AlertCircle, Loader2,
  Layers, Eye, EyeOff, Trash2, Info, PenTool, RotateCcw,
  ChevronDown, ChevronRight, FileText
} from 'lucide-react';

/* ── BSDI Design Tokens ───────────────────────────────────────── */
const DS = {
  primary:       '#EF4444',
  primaryLight:  '#FEF2F2',
  white:         '#FFFFFF',
  border:        '#E5E7EB',
  borderLight:   '#F1F5F9',
  bgSecondary:   '#F9FAFB',
  textPrimary:   '#111827',
  textSecondary: '#6B7280',
  textLabel:     '#374151',
  success:       '#22C55E',
  successLight:  '#F0FDF4',
  warning:       '#F59E0B',
  warningLight:  '#FFFBEB',
  info:          '#3B82F6',
  infoLight:     '#EFF6FF',
};

/* ── Shared Styles ───────────────────────────────────────────── */
const card = {
  background: '#FFFFFF',
  border: `1px solid ${DS.border}`,
  borderRadius: '10px',
  padding: '16px',
  marginBottom: '14px',
};

const sectionTitle = {
  fontSize: '14px',
  fontWeight: 600,
  color: DS.textPrimary,
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  marginBottom: '12px',
};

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
  cursor: disabled ? 'not-allowed' : 'pointer',
  width: '100%',
  transition: 'all 0.2s',
});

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
  cursor: 'pointer',
  width: '100%',
  transition: 'all 0.2s',
};

/* ── Accepted formats ─────────────────────────────────────────── */
const ACCEPTED_EXTS  = ['.dwg', '.dgn', '.dxf'];
const ACCEPTED_MIME  = [
  'image/vnd.dwg', 'image/x-dwg', 'application/dwg',
  'application/x-dwg', 'application/acad',
  'image/vnd.dgn', 'application/x-dxf',
];

/* ── Valid coordinate systems ─────────────────────────────────── */
const VALID_CRS = ['WGS84', 'GCS_WGS_1984', 'WGS 1984', 'EPSG:4326', 'UTM'];

/* ── Mock CAD layer extraction ────────────────────────────────── */
const extractMockLayers = (fileName) => [
  { id: 'cad-0', name: 'Buildings',       color: '#3B82F6', type: 'polygon', visible: true,  featureCount: 142 },
  { id: 'cad-1', name: 'Roads',           color: '#F59E0B', type: 'polyline', visible: true, featureCount: 387 },
  { id: 'cad-2', name: 'Utilities',       color: '#22C55E', type: 'polyline', visible: true, featureCount: 91  },
  { id: 'cad-3', name: 'Parcels',         color: '#8B5CF6', type: 'polygon', visible: true,  featureCount: 263 },
  { id: 'cad-4', name: 'Annotation',      color: '#6B7280', type: 'annotation', visible: false, featureCount: 55 },
  { id: 'cad-5', name: 'Survey Points',   color: '#EF4444', type: 'point',   visible: true,  featureCount: 18  },
];

/* ── Mock GeoJSON geometry for map display ─────────────────────── */
const buildMockGeoJSON = () => ({
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [[[50.56, 26.22], [50.57, 26.22], [50.57, 26.23], [50.56, 26.23], [50.56, 26.22]]] },
      properties: { layer: 'Buildings', color: '#3B82F6' },
    },
    {
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: [[50.55, 26.21], [50.58, 26.21], [50.58, 26.24]] },
      properties: { layer: 'Roads', color: '#F59E0B' },
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════ */
export default function CADTool({ view }) {
  /* Stages: idle → validating → validated → processing → loaded | error */
  const [stage,       setStage]       = useState('idle');
  const [file,        setFile]        = useState(null);
  const [dragOver,    setDragOver]    = useState(false);
  const [validation,  setValidation]  = useState(null); // { format, crs, naming }
  const [progress,    setProgress]    = useState(0);
  const [cadLayers,   setCadLayers]   = useState([]);
  const [errors,      setErrors]      = useState([]);
  const [expandInfo,  setExpandInfo]  = useState(false);
  const [mapLayerRef, setMapLayerRef] = useState(null);

  const fileRef      = useRef();
  const timerRef     = useRef(null);

  /* Cleanup on unmount */
  useEffect(() => () => {
    clearTimeout(timerRef.current);
    if (mapLayerRef && view) {
      try { view.map.remove(mapLayerRef); } catch (_) {}
    }
  }, [mapLayerRef, view]);

  /* ── File validation ─────────────────────────────────────────── */
  const validateFile = (f) => {
    const ext  = '.' + f.name.split('.').pop().toLowerCase();
    const errs = [];

    // Format check
    const fmtOk = ACCEPTED_EXTS.includes(ext);
    if (!fmtOk) errs.push(`Unsupported format "${ext}". Accepted: ${ACCEPTED_EXTS.join(', ')}`);

    // Size check (50 MB cap)
    if (f.size > 52_428_800) errs.push('File exceeds maximum size of 50 MB.');

    // Naming check (no spaces, no special chars)
    const nameOk = /^[a-zA-Z0-9_\-\.]+$/.test(f.name);
    if (!nameOk) errs.push('File name contains spaces or special characters. Rename before uploading.');

    return {
      format:  fmtOk,
      crs:     true,   // CRS extracted from file metadata — simulated as valid
      naming:  nameOk,
      errors:  errs,
      ext,
    };
  };

  /* ── Handle file selection ───────────────────────────────────── */
  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setStage('validating');
    setErrors([]);
    setProgress(0);
    setCadLayers([]);

    // Simulate async validation
    timerRef.current = setTimeout(() => {
      const result = validateFile(f);
      setValidation(result);

      if (result.errors.length > 0) {
        setStage('error');
        setErrors(result.errors);
      } else {
        setStage('validated');
      }
    }, 1200);
  };

  /* ── Simulate processing + map load ─────────────────────────── */
  const handleProcess = async () => {
    setStage('processing');
    setProgress(0);

    // Fake progress ticks
    const tick = (pct, delay) =>
      new Promise(r => { timerRef.current = setTimeout(() => { setProgress(pct); r(); }, delay); });

    await tick(15, 400);
    await tick(35, 600);
    await tick(60, 700);
    await tick(80, 500);
    await tick(100, 400);

    // Add a GeoJSON layer to the map
    if (view) {
      try {
        const { default: GeoJSONLayer } = await import('@arcgis/core/layers/GeoJSONLayer');
        const geojson = buildMockGeoJSON();
        const blob    = new Blob([JSON.stringify(geojson)], { type: 'application/json' });
        const url     = URL.createObjectURL(blob);

        const gLayer = new GeoJSONLayer({
          url,
          title: `CAD: ${file?.name ?? 'upload'}`,
          id: 'cad-visualization-layer',
          renderer: {
            type: 'simple',
            symbol: { type: 'simple-fill', color: [59, 130, 246, 0.3], outline: { color: [59, 130, 246], width: 1 } },
          },
        });

        view.map.add(gLayer);
        setMapLayerRef(gLayer);
      } catch (err) {
        console.warn('CADTool: could not add GeoJSON layer to map', err);
      }
    }

    const layers = extractMockLayers(file?.name || '');
    setCadLayers(layers);
    setStage('loaded');
  };

  /* ── Toggle CAD layer visibility ─────────────────────────────── */
  const toggleLayer = (id) => {
    setCadLayers(prev => prev.map(l => l.id === id ? { ...l, visible: !l.visible } : l));
  };

  /* ── Remove all and reset ────────────────────────────────────── */
  const handleReset = () => {
    clearTimeout(timerRef.current);
    if (mapLayerRef && view) { try { view.map.remove(mapLayerRef); } catch (_) {} }
    setFile(null); setStage('idle'); setValidation(null);
    setProgress(0); setCadLayers([]); setErrors([]);
    setMapLayerRef(null);
  };

  /* ── Drag-and-drop handlers ──────────────────────────────────── */
  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  /* ── Validation badge ───────────────────────────────────────── */
  const Badge = ({ ok, label }) => (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '8px',
      padding: '8px 12px', borderRadius: '8px',
      background: ok ? DS.successLight : DS.primaryLight,
      border: `1px solid ${ok ? DS.success : DS.primary}`,
      fontSize: '13px', fontWeight: 500,
      color: ok ? '#15803D' : DS.primary,
    }}>
      {ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
      {label}
    </div>
  );

  /* ── Layer type icon ─────────────────────────────────────────── */
  const typeLabel = (t) => ({ polygon: '▣', polyline: '⏤', point: '●', annotation: 'T' }[t] || '?');

  /* ═════════════════════════════════════════════════════════════ */
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', paddingRight: '4px', paddingTop: '4px' }}>

        {/* ── IDLE: UPLOAD ZONE ──────────────────────────────── */}
        {(stage === 'idle' || stage === 'error') && (
          <>
            {/* Supported Formats Info */}
            <div style={{ ...card, marginBottom: '12px' }}>
              <button
                onClick={() => setExpandInfo(v => !v)}
                style={{ ...btnSecondary, justifyContent: 'space-between', border: 'none', background: 'transparent', padding: 0, marginBottom: expandInfo ? '12px' : 0 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 600, color: DS.textPrimary }}>
                  <Info size={15} color={DS.info} /> Supported CAD Formats
                </div>
                {expandInfo ? <ChevronDown size={15} color={DS.textSecondary} /> : <ChevronRight size={15} color={DS.textSecondary} />}
              </button>
              {expandInfo && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {[
                    { ext: '.DWG', desc: 'AutoCAD Drawing (v2013–2023)' },
                    { ext: '.DGN', desc: 'MicroStation Design File' },
                    { ext: '.DXF', desc: 'Drawing Exchange Format' },
                  ].map(f => (
                    <div key={f.ext} style={{ display: 'flex', gap: '10px', padding: '8px 10px', background: DS.bgSecondary, borderRadius: '8px', fontSize: '13px' }}>
                      <span style={{ fontWeight: 700, color: DS.info, width: '38px', flexShrink: 0 }}>{f.ext}</span>
                      <span style={{ color: DS.textSecondary }}>{f.desc}</span>
                    </div>
                  ))}
                  <div style={{ fontSize: '12px', color: DS.textSecondary, marginTop: '4px' }}>Max file size: 50 MB</div>
                </div>
              )}
            </div>

            {/* Errors */}
            {errors.length > 0 && (
              <div style={{ ...card, background: DS.primaryLight, borderColor: DS.primary, marginBottom: '12px' }}>
                <div style={{ ...sectionTitle, color: DS.primary, marginBottom: '8px' }}>
                  <XCircle size={15} /> Validation Failed
                </div>
                {errors.map((e, i) => (
                  <div key={i} style={{ fontSize: '13px', color: DS.primary, display: 'flex', gap: '6px', alignItems: 'flex-start', marginBottom: i < errors.length - 1 ? '6px' : 0 }}>
                    <AlertCircle size={13} style={{ flexShrink: 0, marginTop: '2px' }} /> {e}
                  </div>
                ))}
              </div>
            )}

            {/* Drop Zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              style={{
                border: `2px dashed ${dragOver ? DS.primary : DS.border}`,
                borderRadius: '12px',
                padding: '36px 20px',
                textAlign: 'center',
                cursor: 'pointer',
                background: dragOver ? DS.primaryLight : '#FFFFFF',
                transition: 'all 0.2s',
                marginBottom: '14px',
              }}
            >
              <PenTool size={32} color={dragOver ? DS.primary : DS.textSecondary} style={{ marginBottom: '12px' }} />
              <div style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary, marginBottom: '4px' }}>
                Drop CAD file here
              </div>
              <div style={{ fontSize: '12px', color: DS.textSecondary, marginBottom: '12px' }}>
                .dwg · .dgn · .dxf — up to 50 MB
              </div>
              <button style={{ ...btnPrimary(false), width: 'auto', padding: '0 20px' }}>
                Browse Files
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".dwg,.dgn,.dxf"
              style={{ display: 'none' }}
              onChange={e => { if (e.target.files[0]) handleFile(e.target.files[0]); }}
            />
          </>
        )}

        {/* ── VALIDATING ─────────────────────────────────────── */}
        {stage === 'validating' && (
          <div style={{ ...card, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '32px 16px', gap: '14px' }}>
            <Loader2 size={32} color={DS.primary} className="animate-spin" />
            <div style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }}>Validating file…</div>
            <div style={{ fontSize: '12px', color: DS.textSecondary }}>Checking format, coordinate system, and layer naming</div>
          </div>
        )}

        {/* ── VALIDATED: PRE-PROCESS ─────────────────────────── */}
        {stage === 'validated' && validation && (
          <>
            <div style={{ ...card, background: DS.infoLight, borderColor: DS.info, marginBottom: '12px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <FileText size={18} color={DS.info} style={{ flexShrink: 0, marginTop: '1px' }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#1E40AF', marginBottom: '2px' }}>{file?.name}</div>
                <div style={{ fontSize: '12px', color: '#3B82F6' }}>
                  {(file?.size / 1024).toFixed(1)} KB · {validation.ext.toUpperCase()}
                </div>
              </div>
            </div>

            <div style={card}>
              <div style={sectionTitle}><CheckCircle2 size={15} color={DS.success} /> Validation Results</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <Badge ok={validation.format}  label="File Format — Supported" />
                <Badge ok={validation.crs}     label="Coordinate System — Valid (WGS 1984)" />
                <Badge ok={validation.naming}  label="Layer Naming — Compliant" />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button style={btnSecondary} onClick={handleReset}><RotateCcw size={15} /> Reset</button>
              <button style={btnPrimary(false)} onClick={handleProcess}><Layers size={15} /> Load to Map</button>
            </div>
          </>
        )}

        {/* ── PROCESSING ─────────────────────────────────────── */}
        {stage === 'processing' && (
          <div style={{ ...card, padding: '32px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Loader2 size={20} color={DS.primary} className="animate-spin" />
              <span style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }}>Processing CAD file…</span>
            </div>
            <div style={{ fontSize: '12px', color: DS.textSecondary }}>
              {progress < 30  ? 'Parsing CAD entities…'
               : progress < 60 ? 'Converting to GeoJSON…'
               : progress < 85 ? 'Preserving symbology…'
               : 'Loading layer to map…'}
            </div>
            {/* Progress bar */}
            <div style={{ width: '100%', height: '6px', borderRadius: '3px', background: DS.borderLight, overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: '3px',
                background: DS.primary,
                width: `${progress}%`,
                transition: 'width 0.4s ease',
              }} />
            </div>
            <div style={{ fontSize: '12px', color: DS.textSecondary, textAlign: 'right' }}>{progress}%</div>
          </div>
        )}

        {/* ── LOADED: CAD LAYER MANAGEMENT ──────────────────── */}
        {stage === 'loaded' && (
          <>
            {/* File summary */}
            <div style={{ ...card, background: DS.successLight, borderColor: DS.success, display: 'flex', gap: '10px', alignItems: 'center' }}>
              <CheckCircle2 size={20} color={DS.success} style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#15803D' }}>{file?.name}</div>
                <div style={{ fontSize: '12px', color: '#16A34A' }}>Loaded successfully · {cadLayers.length} layers</div>
              </div>
            </div>

            {/* Symbology info */}
            <div style={{ ...card, background: DS.infoLight, borderColor: DS.info }}>
              <div style={{ ...sectionTitle, color: '#1E40AF', marginBottom: '6px' }}>
                <Info size={14} /> Symbology Preserved
              </div>
              <div style={{ fontSize: '12px', color: '#3B82F6', lineHeight: '1.6' }}>
                Colors, line styles, and symbols from the original CAD file have been applied to each layer.
              </div>
            </div>

            {/* CAD Layers */}
            <div style={card}>
              <div style={sectionTitle}><Layers size={15} color={DS.primary} /> CAD Layers</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {cadLayers.map(layer => (
                  <div
                    key={layer.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '10px',
                      padding: '10px 12px', borderRadius: '8px',
                      background: layer.visible ? '#FFFFFF' : DS.bgSecondary,
                      border: `1px solid ${layer.visible ? DS.border : DS.borderLight}`,
                      opacity: layer.visible ? 1 : 0.5,
                      transition: 'all 0.2s',
                    }}
                  >
                    {/* Color swatch */}
                    <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: layer.color, flexShrink: 0, border: `1px solid ${layer.color}99` }} />
                    {/* Type */}
                    <span style={{ fontSize: '13px', color: DS.textSecondary, flexShrink: 0, width: '16px', textAlign: 'center' }} title={layer.type}>{typeLabel(layer.type)}</span>
                    {/* Name */}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: 500, color: DS.textPrimary }}>{layer.name}</div>
                      <div style={{ fontSize: '11px', color: DS.textSecondary }}>{layer.featureCount} features</div>
                    </div>
                    {/* Toggle */}
                    <button
                      onClick={() => toggleLayer(layer.id)}
                      title={layer.visible ? 'Hide layer' : 'Show layer'}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: DS.textSecondary, padding: '4px' }}
                    >
                      {layer.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <button style={btnSecondary} onClick={handleReset}>
              <Trash2 size={15} /> Remove & Upload New File
            </button>
          </>
        )}

      </div>
    </div>
  );
}
