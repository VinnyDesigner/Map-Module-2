import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ZoomIn, MapPin } from 'lucide-react';
import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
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

export default function NavigationTool({ view }) {
  const { language, t } = useLanguage();
  const [scaleInput, setScaleInput] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [scaleError, setScaleError] = useState(false);
  
  const [coordinateValue, setCoordinateValue] = useState(null);
  const [captureActive, setCaptureActive] = useState(false);
  const clickHandlerRef = useRef(null);
  const navLayerRef = useRef(null);

  const isAR = language === 'ar';

  // Click handler to capture coordinates
  useEffect(() => {
    if (!view) return;
    if (captureActive) {
      view.container.style.cursor = 'crosshair';
      clickHandlerRef.current = view.on('click', (event) => {
        if (navLayerRef.current) navLayerRef.current.removeAll();
        import('@arcgis/core/Graphic').then(({ default: Graphic }) => {
          import('@arcgis/core/symbols/SimpleMarkerSymbol').then(({ default: SimpleMarkerSymbol }) => {
            const marker = new SimpleMarkerSymbol({
              color: [239, 68, 68, 0.8],
              outline: { color: [255, 255, 255], width: 1.5 },
              size: 10
            });
            navLayerRef.current.add(new Graphic({ geometry: event.mapPoint, symbol: marker }));
          });
        });
        event.stopPropagation();
        setCoordinateValue({ lat: event.mapPoint.latitude, lng: event.mapPoint.longitude });
      });
    } else {
      if (clickHandlerRef.current) {
        clickHandlerRef.current.remove();
        clickHandlerRef.current = null;
      }
      view.container.style.cursor = 'default';
    }

    return () => {
      if (clickHandlerRef.current) clickHandlerRef.current.remove();
      if (view) view.container.style.cursor = 'default';
    };
  }, [captureActive, view]);

  // Initialize GraphicsLayer for markers
  useEffect(() => {
    if (view && !navLayerRef.current) {
      navLayerRef.current = new GraphicsLayer({ id: 'nav-marker-layer' });
      view.map.add(navLayerRef.current);
    }
    return () => {
      if (view && navLayerRef.current) {
        view.map.remove(navLayerRef.current);
        navLayerRef.current = null;
      }
    };
  }, [view]);

  // Validation Logic
  const parsedScale = useMemo(() => {
    if (!scaleInput.trim()) return null;
    const s = scaleInput.replace(/1:/g, '').replace(/,/g, '').trim();
    const num = Number(s);
    return (!isNaN(num) && num > 0) ? num : null;
  }, [scaleInput]);

  const triggerFeedback = (message, type = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleClear = () => {
    setScaleInput('');
    setScaleError(false);
    setCoordinateValue(null);
    setCaptureActive(false);
    if (navLayerRef.current) navLayerRef.current.removeAll();
    triggerFeedback(t.navigation.clearedMessage);
  };

  const handleZoomToScale = () => {
    if (!parsedScale) return;

    if (view) {
      if (navLayerRef.current) navLayerRef.current.removeAll();
      view.goTo({ scale: parsedScale }, { duration: 1000 })
        .then(() => triggerFeedback(`${t.navigation.zoomSuccess}${parsedScale}`))
        .catch(() => triggerFeedback(t.navigation.zoomError, 'error'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%', overflow: 'hidden' }}>
      
      {/* ── TOP CONTENT ── */}
      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', paddingTop: '20px' }}>
        
        {/* ── FEEDBACK TOAST ── */}
        {feedback && (
          <div style={{
            padding: '12px 16px',
            marginBottom: '20px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 500,
            background: feedback.type === 'success' ? '#DCFCE7' : '#FEE2E2',
            color: feedback.type === 'success' ? '#166534' : '#991B1B',
            border: `1px solid ${feedback.type === 'success' ? '#22C55E' : '#EF4444'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <MapPin size={16} /> {feedback.message}
          </div>
        )}

        {/* ── SECTION 1: ZOOM TO SCALE ── */}
        <div style={{ marginBottom: '24px' }}>
          <div style={labelStyle}>{t.navigation.zoomToScale}</div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <div style={{ flex: 1 }}>
              <input 
                type="text" 
                style={{ ...inputStyle(isAR), borderColor: scaleError ? DS.primary : DS.border }} 
                placeholder={t.navigation.scalePlaceholder}
                value={scaleInput}
                onChange={(e) => {
                  setScaleInput(e.target.value);
                  setScaleError(e.target.value.trim() !== '' && !parsedScale);
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleZoomToScale()}
              />
              {scaleError && <div style={{ fontSize: '12px', color: DS.primary, marginTop: '4px' }}>{t.navigation.scaleError}</div>}
            </div>
            <button 
              style={btnPrimary(!parsedScale, isAR)} 
              onClick={handleZoomToScale}
              disabled={!parsedScale}
            >
              <ZoomIn size={16} /> {t.navigation.zoomBtn}
            </button>
          </div>
        </div>

        <div style={{ height: '1px', background: DS.borderLight, marginBottom: '24px' }} />

        {/* ── SECTION 2: COORDINATES ── */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ ...labelStyle, marginBottom: '4px' }}>{t.navigation.goToXY}</div>
          <div style={{ fontSize: '12px', color: DS.textSecondary, marginBottom: '16px' }}>{t.navigation.coordinateInstruction}</div>
          
          <button 
            style={{ 
              ...btnSecondary(isAR), 
              width: '100%', 
              marginBottom: '16px',
              background: captureActive ? DS.primaryLight : '#FFFFFF',
              color: captureActive ? DS.primary : DS.textLabel,
              border: `1px solid ${captureActive ? DS.primary : DS.border}`
            }} 
            onClick={() => setCaptureActive(!captureActive)}
          >
             <MapPin size={16} /> {captureActive ? t.navigation.capturingBtn : t.navigation.captureBtn}
          </button>
          
          {coordinateValue && (
            <div style={{ background: '#fff', border: `1px solid ${DS.border}`, borderRadius: DS.radiusCard, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
              <div style={{ padding: '12px 16px', background: DS.bgSecondary, borderBottom: `1px solid ${DS.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', fontWeight: 500, color: DS.textPrimary }}>{t.navigation.coordinateSystem}</span>
                <span style={{ fontSize: '12px', color: DS.textSecondary, fontWeight: 500 }}>{t.navigation.wkidLabel}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderBottom: `1px solid ${DS.borderLight}` }}>
                <span style={{ fontSize: '14px', color: DS.textSecondary }}>{t.navigation.latitude}</span>
                <span style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }}>{coordinateValue.lat.toFixed(4)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px' }}>
                <span style={{ fontSize: '14px', color: DS.textSecondary }}>{t.navigation.longitude}</span>
                <span style={{ fontSize: '14px', fontWeight: 600, color: DS.textPrimary }}>{coordinateValue.lng.toFixed(4)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── FIXED FOOTER ── */}
      <div style={{ padding: '16px 0', borderTop: `1px solid ${DS.borderLight}`, display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
        <button style={btnSecondary(isAR)} onClick={handleClear}>
          {t.navigation.clearAll}
        </button>
      </div>

    </div>
  );
}
