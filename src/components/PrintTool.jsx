import React, { useState, useEffect, useRef } from 'react';
import { Printer, Layout, Maximize, FileText, Download, Trash2, Eye, Compass, List, User, Calendar, Map as MapIcon, Loader2 } from 'lucide-react';
import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import SketchViewModel from '@arcgis/core/widgets/Sketch/SketchViewModel';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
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
  marginBottom: '8px',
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
  transition: 'all 0.2s',
  width: '100%'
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
  cursor: 'pointer',
  width: '100%',
  transition: 'all 0.2s'
});

const cardStyle = {
  background: '#FFFFFF',
  border: `1px solid ${DS.border}`,
  borderRadius: '10px',
  padding: '16px',
  marginBottom: '16px',
};

const dividerStyle = {
  borderBottom: `1px solid ${DS.border}`,
  margin: '16px 0',
};

export default function PrintTool({ view, layers }) {
  const { language, t } = useLanguage();
  const [template, setTemplate] = useState('a4-portrait');
  const [scale, setScale] = useState('1:5000');
  const [areaMode, setAreaMode] = useState('current'); // 'current' | 'select'
  const [format, setFormat] = useState('pdf');
  const [quality, setQuality] = useState('high');
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [showLogs, setShowLogs] = useState(false);

  // Refs for map interaction
  const refs = useRef({ layer: null, sketch: null, areaGraphic: null });

  const isAR = language === 'ar';

  // 1. Initialize GraphicsLayer and Sketch
  useEffect(() => {
    if (!view) return;
    const gLayer = new GraphicsLayer({ title: 'Print Area Layer', id: 'print-area-layer' });
    view.map.add(gLayer);
    
    const sketch = new SketchViewModel({
      view: view,
      layer: gLayer,
      updateOnGraphicClick: true,
      defaultUpdateOptions: { tool: "reshape", enableRotation: true, enableScaling: true }
    });

    refs.current.layer = gLayer;
    refs.current.sketch = sketch;

    sketch.on("create", (event) => {
      if (event.state === "complete") {
        refs.current.areaGraphic = event.graphic;
      }
    });

    return () => {
      sketch.destroy();
      view.map.remove(gLayer);
    };
  }, [view]);

  // 2. Handle Area Mode Change
  useEffect(() => {
    if (!refs.current.sketch) return;
    if (areaMode === 'select') {
      refs.current.sketch.create("rectangle");
    } else {
      refs.current.sketch.cancel();
      if (refs.current.layer) refs.current.layer.removeAll();
      refs.current.areaGraphic = null;
    }
  }, [areaMode]);

  // 3. Print Action (Using html2canvas as requested)
  const handlePrint = async () => {
    const viewDiv = document.getElementById('viewDiv');
    if (!viewDiv) {
      alert(t.print.errorContainer);
      return;
    }

    setLoading(true);
    
    try {
      // Capture map
      const canvas = await html2canvas(viewDiv, {
        useCORS: true,
        logging: false,
        allowTaint: true,
        scale: 2
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.9);

      // Generate PDF
      const [pType, orientation] = template.split('-');
      const pdfOrientation = orientation === 'portrait' ? 'p' : 'l';
      const doc = new jsPDF(pdfOrientation, 'mm', pType);
      
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 10;
      const usableWidth = pageWidth - (margin * 2);
      
      // Header
      doc.setFontSize(16);
      doc.setTextColor(DS.primary);
      doc.text(t.print.exportTitle, margin, 15);
      
      // Image
      const imgProps = doc.getImageProperties(imgData);
      const imgHeight = (imgProps.height * usableWidth) / imgProps.width;
      doc.addImage(imgData, 'JPEG', margin, 25, usableWidth, imgHeight);

      // Download
      doc.save(`MapExport_${Date.now()}.pdf`);

      // Audit Log
      setLogs([{
        id: Date.now(),
        user: 'Admin User',
        date: new Date().toLocaleString(),
        template: template.toUpperCase(),
        scale: scale || 'Default',
        format: 'PDF',
        area: areaMode.toUpperCase()
      }, ...logs]);

      setLoading(false);
    } catch (err) {
      console.error('Print error:', err);
      alert(t.print.errorGenerate);
      setLoading(false);
    }
  };

  const [previewImage, setPreviewImage] = useState(null);

  const handlePreview = async () => {
    alert(t.print.previewWarning);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      
      {/* ── TOP SCROLLABLE CONTENT ── */}
      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', paddingTop: '16px' }}>
        
        {/* ── SECTION 1: TEMPLATE & SCALE ── */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Layout size={16} color={DS.primary} />
            <span style={{ fontSize: '15px', fontWeight: 600, color: DS.textPrimary }}>{t.print.templateScale}</span>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <div style={labelStyle}>{t.print.selectTemplate}</div>
              <select style={inputStyle(isAR)} value={template} onChange={e => setTemplate(e.target.value)}>
                <option value="a4-portrait">{t.print.templates.a4Portrait}</option>
                <option value="a4-landscape">{t.print.templates.a4Landscape}</option>
                <option value="a3-portrait">{t.print.templates.a3Portrait}</option>
                <option value="a3-landscape">{t.print.templates.a3Landscape}</option>
              </select>
            </div>
            <div>
              <div style={labelStyle}>{t.print.mapScale}</div>
              <input 
                type="text" 
                style={inputStyle(isAR)} 
                placeholder={t.print.scalePlaceholder} 
                value={scale} 
                onChange={e => setScale(e.target.value)} 
              />
            </div>
          </div>
        </div>

        <div style={dividerStyle} />

        {/* ── SECTION 2: AREA SELECTION ── */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Maximize size={16} color={DS.primary} />
            <span style={{ fontSize: '15px', fontWeight: 600, color: DS.textPrimary }}>{t.print.areaSelection}</span>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              onClick={() => setAreaMode('current')}
              style={{
                ...btnSecondary(isAR),
                background: areaMode === 'current' ? DS.primary : '#FFFFFF',
                borderColor: areaMode === 'current' ? DS.primary : DS.border,
                color: areaMode === 'current' ? '#FFFFFF' : DS.textLabel
              }}
            >
              {t.print.currentView}
            </button>
            <button 
              onClick={() => setAreaMode('select')}
              style={{
                ...btnSecondary(isAR),
                background: areaMode === 'select' ? DS.primary : '#FFFFFF',
                borderColor: areaMode === 'select' ? DS.primary : DS.border,
                color: areaMode === 'select' ? '#FFFFFF' : DS.textLabel
              }}
            >
              {t.print.selectArea}
            </button>
          </div>
          {areaMode === 'select' && (
            <div style={{ marginTop: '12px', fontSize: '12px', color: DS.textSecondary, background: DS.borderLight, padding: '10px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Compass size={14} />
              <span>{t.print.areaInstruction}</span>
            </div>
          )}
        </div>

        <div style={dividerStyle} />

        {/* ── SECTION 3: OUTPUT SETTINGS ── */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Download size={16} color={DS.primary} />
            <span style={{ fontSize: '15px', fontWeight: 600, color: DS.textPrimary }}>{t.print.outputOptions}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <div style={labelStyle}>{t.print.format}</div>
              <select style={inputStyle(isAR)} value={format} onChange={e => setFormat(e.target.value)}>
                <option value="pdf">{t.print.formats.pdf}</option>
                <option value="jpg">{t.print.formats.jpg}</option>
                <option value="png">{t.print.formats.png}</option>
              </select>
            </div>
            <div>
              <div style={labelStyle}>{t.print.quality}</div>
              <select style={inputStyle(isAR)} value={quality} onChange={e => setQuality(e.target.value)}>
                <option value="low">{t.print.qualities.low}</option>
                <option value="mid">{t.print.qualities.mid}</option>
                <option value="high">{t.print.qualities.high}</option>
              </select>
            </div>
          </div>
        </div>

        <div style={dividerStyle} />

        {/* ── AUDIT LOGS ── */}
        {logs.length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <button 
              onClick={() => setShowLogs(!showLogs)}
              style={{ ...btnSecondary(isAR), justifyContent: 'space-between', padding: '0 12px', marginBottom: '12px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <List size={16} />
                <span>{t.print.auditLog} ({logs.length})</span>
              </div>
              <FileText size={16} />
            </button>
            {showLogs && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {logs.map(log => (
                  <div key={log.id} style={{ ...cardStyle, marginBottom: 0, padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                      <span style={{ fontWeight: 600, color: DS.textPrimary }}>{log.template}</span>
                      <span style={{ color: DS.textSecondary }}>{log.date}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', color: DS.textSecondary, fontSize: '12px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><User size={14} /> {log.user}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapIcon size={14} /> {log.scale}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── FIXED FOOTER ── */}
      <div style={{ padding: '16px 0', borderTop: `1px solid ${DS.borderLight}`, display: 'flex', gap: '12px', marginTop: '10px' }}>
        <button style={btnSecondary(isAR)} onClick={handlePreview} disabled={loading}>
          <Eye size={16} /> {t.print.previewBtn}
        </button>
        <button style={{ ...btnPrimary(loading, isAR), flex: 2 }} onClick={handlePrint} disabled={loading}>
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              {t.print.generating}
            </>
          ) : (
            <>
              <Printer size={16} />
              {t.print.printBtn}
            </>
          )}
        </button>
      </div>

      {/* ── PREVIEW MODAL ── */}
      {previewImage && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: '#fff', padding: '24px', borderRadius: '16px', maxWidth: '90%', maxHeight: '90%',
            display: 'flex', flexDirection: 'column', gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '18px', fontWeight: 600 }}>{t.print.previewTitle}</span>
              <button 
                onClick={() => setPreviewImage(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
              >
                <Trash2 size={20} color={DS.textSecondary} />
              </button>
            </div>
            <img 
              src={previewImage} 
              alt="Print Preview" 
              style={{ maxWidth: '100%', maxHeight: '70vh', borderRadius: '8px', border: `1px solid ${DS.border}` }} 
            />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button style={{ ...btnSecondary(isAR), flex: 1 }} onClick={() => setPreviewImage(null)}>{t.print.closeBtn}</button>
              <button style={{ ...btnPrimary(false, isAR), flex: 2 }} onClick={() => { setPreviewImage(null); handlePrint(true); }}>
                {t.print.proceedBtn}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
