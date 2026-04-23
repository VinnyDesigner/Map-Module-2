import React, { useState, useEffect, useRef } from 'react';
import { Ruler, Maximize, MapPin, Plus } from 'lucide-react';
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
const selectStyle = (isAR) => ({
  height: '36px',
  borderRadius: '8px',
  border: `1px solid ${DS.border}`,
  background: '#FFFFFF',
  padding: '0 12px',
  fontSize: '14px',
  color: DS.textPrimary,
  width: '100%',
  outline: 'none',
  cursor: 'pointer',
  appearance: 'auto',
  boxSizing: 'border-box',
  direction: isAR ? 'rtl' : 'ltr'
});

const modeCard = (active) => ({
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
  boxSizing: 'border-box',
});

const labelStyle = (isAR) => ({
  display: 'block',
  fontSize: '14px',
  fontWeight: 500,
  color: DS.textLabel,
  marginBottom: '10px'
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
  transition: 'background 0.2s',
  whiteSpace: 'nowrap'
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
  color: DS.textPrimary,
  border: `1px solid ${DS.border}`,
  borderRadius: '8px',
  padding: '0 20px',
  cursor: 'pointer',
  transition: 'all 0.2s',
  whiteSpace: 'nowrap'
});

/**
 * MeasureTool — Redesigned GIS Measure functionality
 */
const MeasureTool = ({ view }) => {
  const { language, t } = useLanguage();
  const [activeMode, setActiveMode] = useState(null); // 'area', 'distance', 'coordinate'
  
  // Units state
  const [areaUnit, setAreaUnit] = useState('square-meters');
  const [distanceUnit, setDistanceUnit] = useState('meters');

  // Measurement tracking
  const [distanceValue, setDistanceValue] = useState(null);
  const [areaValue, setAreaValue] = useState(null);
  const [perimeterValue, setPerimeterValue] = useState(null);
  const [coordinateValue, setCoordinateValue] = useState(null);

  // ArcGIS Refs
  const vmsRef = useRef({ distance: null, area: null });
  const watchersRef = useRef([]);
  const clickHandlerRef = useRef(null);

  const isAR = language === 'ar';

  // 1) Initialize ViewModels
  useEffect(() => {
    if (!view) return;

    let distanceVM, areaVM;
    let isMounted = true;

    const loadVMs = async () => {
      const [
        { default: DistanceMeasurement2DViewModel },
        { default: AreaMeasurement2DViewModel }
      ] = await Promise.all([
        import('@arcgis/core/widgets/DistanceMeasurement2D/DistanceMeasurement2DViewModel'),
        import('@arcgis/core/widgets/AreaMeasurement2D/AreaMeasurement2DViewModel')
      ]);

      if (!isMounted) return;

      distanceVM = new DistanceMeasurement2DViewModel({ view });
      areaVM = new AreaMeasurement2DViewModel({ view });
      
      vmsRef.current = { distance: distanceVM, area: areaVM };
    };

    loadVMs();

    return () => {
      isMounted = false;
      cleanupAll();
    };
  }, [view]);

  // 2) Handle Mode changes
  useEffect(() => {
    if (!view || !vmsRef.current.distance || !vmsRef.current.area) return;

    cleanupAll();

    if (activeMode === 'distance') {
      vmsRef.current.distance.unit = distanceUnit;
      vmsRef.current.distance.start();
      setupDistanceWatcher(vmsRef.current.distance);
    } else if (activeMode === 'area') {
      vmsRef.current.area.unit = areaUnit;
      vmsRef.current.area.start();
      setupAreaWatcher(vmsRef.current.area);
    } else if (activeMode === 'coordinate') {
      setupCoordinateWatcher();
    }
  }, [activeMode, view]);

  // 3) Handle active unit change explicitly without restarting
  useEffect(() => {
    if (!vmsRef.current.distance || !vmsRef.current.area) return;
    if (activeMode === 'distance') {
      vmsRef.current.distance.unit = distanceUnit;
    } else if (activeMode === 'area') {
      vmsRef.current.area.unit = areaUnit;
    }
  }, [distanceUnit, areaUnit, activeMode]);

  // --- Watcher Setup ---
  const setupDistanceWatcher = async (vm) => {
    const { watch } = await import('@arcgis/core/core/reactiveUtils');
    const w = watch(
      () => vm.measurement,
      (measurement) => {
        if (measurement && measurement.length !== undefined) {
          setDistanceValue(measurement.length);
        } else {
          setDistanceValue(null);
        }
      }
    );
    watchersRef.current.push(w);
  };

  const setupAreaWatcher = async (vm) => {
    const { watch } = await import('@arcgis/core/core/reactiveUtils');
    const w = watch(
      () => vm.measurement,
      (measurement) => {
        if (measurement && measurement.area !== undefined) {
          setAreaValue(measurement.area);
          setPerimeterValue(measurement.perimeter);
        } else {
          setAreaValue(null);
          setPerimeterValue(null);
        }
      }
    );
    watchersRef.current.push(w);
  };

  const setupCoordinateWatcher = () => {
    if (!view) return;
    view.container.style.cursor = 'crosshair';
    clickHandlerRef.current = view.on('click', (event) => {
      view.graphics.removeAll();
      import('@arcgis/core/Graphic').then(({ default: Graphic }) => {
        import('@arcgis/core/symbols/SimpleMarkerSymbol').then(({ default: SimpleMarkerSymbol }) => {
          const marker = new SimpleMarkerSymbol({
            color: [239, 68, 68, 0.8],
            outline: { color: [255, 255, 255], width: 1.5 },
            size: 10
          });
          view.graphics.add(new Graphic({ geometry: event.mapPoint, symbol: marker }));
        });
      });
      event.stopPropagation();
      setCoordinateValue({ lat: event.mapPoint.latitude, lng: event.mapPoint.longitude });
    });
  };

  // --- Cleanup ---
  const cleanupAll = () => {
    if (vmsRef.current.distance) vmsRef.current.distance.clear();
    if (vmsRef.current.area) vmsRef.current.area.clear();
    if (clickHandlerRef.current) {
      clickHandlerRef.current.remove();
      clickHandlerRef.current = null;
    }
    watchersRef.current.forEach(w => w.remove());
    watchersRef.current = [];
    if (view) view.container.style.cursor = 'default';
  };

  const startNewMeasurement = () => {
    cleanupAll();
    setDistanceValue(null);
    setAreaValue(null);
    setPerimeterValue(null);
    setCoordinateValue(null);
    if (view) view.graphics.removeAll();
    
    // Auto-restart measurement if a mode is selected
    if (activeMode === 'distance') {
      vmsRef.current.distance.start();
    } else if (activeMode === 'area') {
      vmsRef.current.area.start();
    }
  };

  const handleClear = () => {
    cleanupAll();
    setActiveMode(null);
    setDistanceValue(null);
    setAreaValue(null);
    setPerimeterValue(null);
    setCoordinateValue(null);
    if (view) view.graphics.removeAll();
  };

  // --- Units formatting helpers ---
  const formatAreaUnit = (val) => {
    const map = {
      'square-meters': 'm²',
      'square-kilometers': 'km²',
      'square-miles': 'mi²',
      'square-feet': 'ft²',
      'hectares': 'ha'
    };
    return map[val] || 'm²';
  };

  const formatDistanceUnit = (val) => {
    return val === 'kilometers' ? 'km' : 'm';
  };

  const formatPerimeterUnit = (areaU) => {
    const map = {
      'square-meters': 'm',
      'square-kilometers': 'km',
      'square-miles': 'mi',
      'square-feet': 'ft',
      'hectares': 'm'
    };
    return map[areaU] || 'm';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      
      {/* ── TOP SCROLLABLE CONTENT ── */}
      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', paddingTop: '20px' }}>
        
        {/* ── MEASURE TYPE SELECTION ── */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '12px' }}>
          {[
            { id: 'area', icon: <Maximize size={20} />, label: t.measure.area },
            { id: 'distance', icon: <Ruler size={20} />, label: t.measure.distance },
            { id: 'coordinate', icon: <MapPin size={20} />, label: t.measure.coordinate },
          ].map(m => (
            <button
              key={m.id}
              style={modeCard(activeMode === m.id)}
              onClick={() => setActiveMode(prev => prev === m.id ? null : m.id)}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        {/* ── COORDINATE SYSTEM ── */}
        <div style={{ marginBottom: '20px' }}>
          <div style={labelStyle(isAR)}>{t.measure.coordinateSystem}</div>
          <select style={selectStyle(isAR)} disabled>
            <option>{t.navigation.wkidLabel}</option>
          </select>
        </div>

        {/* ── CONDITIONAL UNITS ── */}
        {activeMode === 'area' && (
          <div style={{ marginBottom: '20px' }}>
            <div style={labelStyle(isAR)}>{t.measure.areaUnit}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', rowGap: '16px' }}>
              {[
                { value: 'square-meters', label: t.measure.units.sqMeters },
                { value: 'square-kilometers', label: t.measure.units.sqKilometers },
                { value: 'square-miles', label: t.measure.units.sqMiles },
                { value: 'square-feet', label: t.measure.units.sqFeet },
                { value: 'hectares', label: t.measure.units.hectares },
              ].map(opt => (
                <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: DS.textSecondary, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="areaUnit"
                    value={opt.value}
                    checked={areaUnit === opt.value}
                    onChange={(e) => setAreaUnit(e.target.value)}
                    style={{ accentColor: DS.primary }}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {activeMode === 'distance' && (
          <div style={{ marginBottom: '20px' }}>
            <div style={labelStyle(isAR)}>{t.measure.distanceUnit}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', rowGap: '16px' }}>
              {[
                { value: 'meters', label: t.measure.units.meters },
                { value: 'kilometers', label: t.measure.units.kilometers },
              ].map(opt => (
                <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: DS.textSecondary, cursor: 'pointer', flex: '0 0 calc(50% - 6px)' }}>
                  <input
                    type="radio"
                    name="distanceUnit"
                    value={opt.value}
                    checked={distanceUnit === opt.value}
                    onChange={(e) => setDistanceUnit(e.target.value)}
                    style={{ accentColor: DS.primary }}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* ── RESULT SECTION (Modern Table-style) ── */}
        <div style={{ background: '#fff', border: `1px solid ${DS.border}`, borderRadius: DS.radiusCard, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', marginBottom: '20px' }}>
          <div style={{ padding: '12px 16px', background: DS.bgSecondary, borderBottom: `1px solid ${DS.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', fontWeight: 500, color: DS.textPrimary }}>{t.measure.details}</span>
            <span style={{ fontSize: '12px', color: DS.textSecondary, fontWeight: 500, textTransform: 'uppercase' }}>{activeMode ? t.measure[activeMode] : t.measure.noMode}</span>
          </div>

          <div>
            {!(distanceValue || areaValue || coordinateValue) ? (
              <div style={{ padding: '24px 16px', textAlign: 'center' }}>
                <div style={{ fontSize: '14px', color: DS.textSecondary }}>{t.measure.startInstruction}</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {activeMode === 'area' && areaValue !== null && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderBottom: `1px solid ${DS.borderLight}` }}>
                      <span style={{ fontSize: '14px', color: DS.textSecondary }}>{t.measure.area}</span>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }} dir="ltr">{areaValue.toFixed(2)} {formatAreaUnit(areaUnit)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px' }}>
                      <span style={{ fontSize: '14px', color: DS.textSecondary }}>{t.measure.perimeter}</span>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }} dir="ltr">{perimeterValue.toFixed(2)} {formatPerimeterUnit(areaUnit)}</span>
                    </div>
                  </>
                )}

                {activeMode === 'distance' && distanceValue !== null && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px' }}>
                    <span style={{ fontSize: '14px', color: DS.textSecondary }}>{t.measure.distance}</span>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }} dir="ltr">{distanceValue.toFixed(2)} {formatDistanceUnit(distanceUnit)}</span>
                  </div>
                )}

                {activeMode === 'coordinate' && coordinateValue !== null && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderBottom: `1px solid ${DS.borderLight}` }}>
                      <span style={{ fontSize: '14px', color: DS.textSecondary }}>{t.measure.latitude}</span>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }} dir="ltr">{coordinateValue.lat.toFixed(4)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px' }}>
                      <span style={{ fontSize: '14px', color: DS.textSecondary }}>{t.measure.longitude}</span>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }} dir="ltr">{coordinateValue.lng.toFixed(4)}</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>   {/* close scrollable content */}

      {/* ── FIXED FOOTER ── */}
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', padding: '16px 0 4px 0', borderTop: `1px solid ${DS.borderLight}`, flexShrink: 0 }}>
        <button style={btnSecondary(isAR)} onClick={handleClear}>{t.measure.clear}</button>
        <button style={btnPrimary(!activeMode, isAR)} onClick={startNewMeasurement}>
          {t.measure.newMeasure}
        </button>
      </div>
    </div>
  );
};

export default MeasureTool;
