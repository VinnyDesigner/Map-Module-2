import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ZoomIn, MapPin } from 'lucide-react';
import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';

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

const inputStyle = {
  width: '100%',
  height: '36px',
  borderRadius: '8px',
  border: `1px solid ${DS.border}`,
  background: '#FFFFFF',
  padding: '0 12px',
  fontSize: '14px',
  color: DS.textPrimary,
  outline: 'none',
  boxSizing: 'border-box'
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
  background: '#FFFFFF',
  color: DS.textLabel,
  border: `1px solid ${DS.border}`,
  borderRadius: '8px',
  padding: '0 16px',
  cursor: 'pointer',
};

export default function NavigationTool({ view }) {
  const [scaleInput, setScaleInput] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [feedback, setFeedback] = useState(null);
  
  // Explicit Validation states for error messages
  const [scaleError, setScaleError] = useState(false);
  const [latError, setLatError] = useState(false);
  const [lngError, setLngError] = useState(false);
  
  const navLayerRef = useRef(null);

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

  const parsedXY = useMemo(() => {
    if (!latInput.trim() || !lngInput.trim()) return null;
    const lat = Number(latInput);
    const lng = Number(lngInput);
    const latValid = !isNaN(lat) && lat >= -90 && lat <= 90;
    const lngValid = !isNaN(lng) && lng >= -180 && lng <= 180;
    return (latValid && lngValid) ? { lat, lng } : null;
  }, [latInput, lngInput]);

  const triggerFeedback = (message, type = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleClear = () => {
    setScaleInput('');
    setLatInput('');
    setLngInput('');
    setScaleError(false);
    setLatError(false);
    setLngError(false);
    if (navLayerRef.current) navLayerRef.current.removeAll();
    triggerFeedback('Navigation cleared');
  };

  const handleZoomToScale = () => {
    if (!parsedScale) return;

    if (view) {
      if (navLayerRef.current) navLayerRef.current.removeAll();
      view.goTo({ scale: parsedScale }, { duration: 1000 })
        .then(() => triggerFeedback(`Zoomed to scale 1:${parsedScale}`))
        .catch(() => triggerFeedback('Scale zoom failed', 'error'));
    }
  };

  const handleGoToXY = () => {
    if (!parsedXY) return;

    if (view && navLayerRef.current) {
      navLayerRef.current.removeAll();

      const point = {
        type: "point",
        longitude: parsedXY.lng,
        latitude: parsedXY.lat
      };

      const markerSymbol = {
        type: "simple-marker",
        color: DS.primary,
        outline: {
          color: [255, 255, 255],
          width: 2
        },
        size: 12
      };

      const pointGraphic = new Graphic({
        geometry: point,
        symbol: markerSymbol
      });

      navLayerRef.current.add(pointGraphic);

      view.goTo({
        center: [parsedXY.lng, parsedXY.lat],
        zoom: 15
      }, { duration: 1500, easing: 'ease-in-out' })
        .then(() => triggerFeedback('Navigated to coordinates'))
        .catch(() => triggerFeedback('Navigation failed', 'error'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      
      {/* ── TOP CONTENT ── */}
      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', paddingRight: '8px', paddingTop: '20px' }}>
        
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
          <div style={labelStyle}>Zoom to Scale</div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <div style={{ flex: 1 }}>
              <input 
                type="text" 
                style={{ ...inputStyle, borderColor: scaleError ? DS.primary : DS.border }} 
                placeholder="e.g. 1000 or 1:1000"
                value={scaleInput}
                onChange={(e) => {
                  setScaleInput(e.target.value);
                  setScaleError(e.target.value.trim() !== '' && !parsedScale);
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleZoomToScale()}
              />
              {scaleError && <div style={{ fontSize: '12px', color: DS.primary, marginTop: '4px' }}>Please enter a valid scale format</div>}
            </div>
            <button 
              style={btnPrimary(!parsedScale)} 
              onClick={handleZoomToScale}
              disabled={!parsedScale}
            >
              <ZoomIn size={16} /> Zoom
            </button>
          </div>
        </div>

        <div style={{ height: '1px', background: DS.borderLight, marginBottom: '24px' }} />

        {/* ── SECTION 2: GO TO XY ── */}
        <div style={{ marginBottom: '24px' }}>
          <div style={labelStyle}>Go to XY</div>
          
          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '13px', color: DS.textSecondary, marginBottom: '8px' }}>Latitude</div>
              <input 
                type="text" 
                style={{ ...inputStyle, borderColor: latError ? DS.primary : DS.border }} 
                placeholder="Latitude (-90 to 90)" 
                value={latInput}
                onChange={(e) => {
                  setLatInput(e.target.value);
                  const val = Number(e.target.value);
                  setLatError(e.target.value.trim() !== '' && (isNaN(val) || val < -90 || val > 90));
                }}
              />
              {latError && <div style={{ fontSize: '12px', color: DS.primary, marginTop: '4px' }}>Latitude must be -90 to 90</div>}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '13px', color: DS.textSecondary, marginBottom: '8px' }}>Longitude</div>
              <input 
                type="text" 
                style={{ ...inputStyle, borderColor: lngError ? DS.primary : DS.border }} 
                placeholder="Longitude (-180 to 180)" 
                value={lngInput}
                onChange={(e) => {
                  setLngInput(e.target.value);
                  const val = Number(e.target.value);
                  setLngError(e.target.value.trim() !== '' && (isNaN(val) || val < -180 || val > 180));
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleGoToXY()}
              />
              {lngError && <div style={{ fontSize: '12px', color: DS.primary, marginTop: '4px' }}>Longitude must be -180 to 180</div>}
            </div>
          </div>

          <button 
            style={{...btnPrimary(!parsedXY), width: '100%'}} 
            onClick={handleGoToXY}
            disabled={!parsedXY}
          >
             <MapPin size={16} /> Navigate
          </button>
        </div>
      </div>

      {/* ── FIXED FOOTER ── */}
      <div style={{ padding: '16px 0', borderTop: `1px solid ${DS.borderLight}`, display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
        <button style={btnSecondary} onClick={handleClear}>
          Clear All
        </button>
      </div>

    </div>
  );
}
