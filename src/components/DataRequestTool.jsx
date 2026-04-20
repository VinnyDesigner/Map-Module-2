import React, { useState, useEffect } from 'react';
import {
  FileText, Send, Mail, Phone, ExternalLink, Download,
  ChevronRight, AlertCircle, CheckCircle2, ClipboardList,
  User, Building2, AlignLeft, ChevronDown, ChevronUp
} from 'lucide-react';

/* ── BSDI Design Tokens ─────────────────────────────────────── */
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
};

/* ── Shared Styles ────────────────────────────────────────────── */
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

const inputStyle = (hasErr) => ({
  width: '100%',
  height: '36px',
  borderRadius: '8px',
  border: `1px solid ${hasErr ? DS.primary : DS.border}`,
  background: '#FFFFFF',
  padding: '0 12px',
  fontSize: '14px',
  color: DS.textPrimary,
  outline: 'none',
  boxSizing: 'border-box',
});

const textareaStyle = (hasErr) => ({
  width: '100%',
  borderRadius: '8px',
  border: `1px solid ${hasErr ? DS.primary : DS.border}`,
  background: '#FFFFFF',
  padding: '8px 12px',
  fontSize: '14px',
  color: DS.textPrimary,
  outline: 'none',
  boxSizing: 'border-box',
  resize: 'vertical',
  minHeight: '72px',
  fontFamily: 'inherit',
});

const labelStyle = {
  display: 'block',
  fontSize: '13px',
  fontWeight: 500,
  color: DS.textLabel,
  marginBottom: '6px',
};

const errorHint = {
  fontSize: '12px',
  color: DS.primary,
  marginTop: '4px',
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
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

/* ── Logging Helpers ─────────────────────────────────────────── */
const LOG_KEY = 'bsdi_data_request_logs';

const readLogs   = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; } };
const appendLog  = (entry) => { const logs = [entry, ...readLogs()]; localStorage.setItem(LOG_KEY, JSON.stringify(logs)); };

/* ═══════════════════════════════════════════════════════════════ */
export default function DataRequestTool() {
  /* 0 = overview, 1 = step-1 (agreement), 2 = step-2 (form), 3 = success */
  const [stage, setStage] = useState(0);
  const [agreementDone, setAgreementDone] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', organization: '', details: '' });
  const [errors, setErrors] = useState({});
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState([]);

  /* Load logs on mount */
  useEffect(() => { setLogs(readLogs()); }, []);

  /* ── Validation ── */
  const validate = () => {
    const e = {};
    if (!form.name.trim())         e.name         = 'Name is required';
    if (!form.email.trim())        e.email        = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.organization.trim()) e.organization = 'Organization is required';
    if (!form.details.trim())      e.details      = 'Request details are required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ── Submit ── */
  const handleSubmit = () => {
    if (!validate()) return;
    const entry = {
      id: `DR-${Date.now().toString().slice(-6)}`,
      user: form.name,
      email: form.email,
      organization: form.organization,
      details: form.details,
      date: new Date().toLocaleString(),
    };
    appendLog(entry);
    setLogs(readLogs());
    setStage(3);
  };

  /* ── Field helper ── */
  const field = (key, label, placeholder, type = 'text') => (
    <div style={{ marginBottom: '12px' }}>
      <label style={labelStyle}>{label}</label>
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
      {errors[key] && (
        <div style={errorHint}><AlertCircle size={12} /> {errors[key]}</div>
      )}
    </div>
  );

  /* ─────────────────────────────────────────────────────────── */
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* Scrollable body */}
      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>

        {/* ── STAGE 0: OVERVIEW ─────────────────────────── */}
        {stage === 0 && (
          <>
            {/* Restriction Notice */}
            <div style={{ ...card, background: DS.primaryLight, borderColor: DS.primary }}>
              <div style={{ ...sectionTitle, color: DS.primary }}>
                <AlertCircle size={16} />
                <span>Direct Download Restricted</span>
              </div>
              <p style={{ fontSize: '13px', color: DS.primary, margin: 0, lineHeight: '1.6' }}>
                Unauthorized direct data download is blocked. All data access requires a formal request and approval by the GIS department.
              </p>
            </div>

            {/* Process Overview */}
            <div style={card}>
              <div style={sectionTitle}>
                <ClipboardList size={16} color={DS.primary} />
                <span>Request Process</span>
              </div>

              {[
                {
                  num: 1,
                  title: 'Download Agreement',
                  desc: 'Download the Data Access Agreement template, sign it, and keep a copy ready for submission.',
                  action: true,
                },
                {
                  num: 2,
                  title: 'Submit Request',
                  desc: 'Fill in your details and request information. Your request will be reviewed within 3–5 business days.',
                  action: false,
                },
              ].map((s, i) => (
                <div key={i} style={{
                  display: 'flex', gap: '12px', padding: '12px',
                  background: DS.bgSecondary, borderRadius: '8px',
                  border: `1px solid ${DS.borderLight}`, marginBottom: i === 0 ? '10px' : 0,
                }}>
                  <div style={{
                    width: '28px', height: '28px', borderRadius: '50%',
                    background: DS.primary, color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '13px', fontWeight: 700, flexShrink: 0,
                  }}>{s.num}</div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: DS.textPrimary, marginBottom: '4px' }}>{s.title}</div>
                    <div style={{ fontSize: '12px', color: DS.textSecondary, lineHeight: '1.5' }}>{s.desc}</div>
                  </div>
                </div>
              ))}

              <button style={{ ...btnPrimary, marginTop: '14px' }} onClick={() => setStage(1)}>
                Start Request <ChevronRight size={16} />
              </button>
            </div>

            {/* Contact */}
            <div style={card}>
              <div style={sectionTitle}>
                <Mail size={16} color={DS.primary} />
                <span>Contact Support</span>
              </div>
              {[
                { icon: <Mail size={14} color={DS.textSecondary} />, label: 'gis-requests@bsdi.gov' },
                { icon: <Phone size={14} color={DS.textSecondary} />, label: '+973 17XX XXXX' },
              ].map((item, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px', background: DS.bgSecondary,
                  borderRadius: '8px', fontSize: '13px', color: DS.textPrimary,
                  border: `1px solid ${DS.borderLight}`,
                  marginBottom: i === 0 ? '8px' : 0,
                }}>
                  {item.icon} <span>{item.label}</span>
                </div>
              ))}
            </div>

            {/* ── Request Log (collapsible) ── */}
            {logs.length > 0 && (
              <div style={card}>
                <button
                  onClick={() => setShowLogs(v => !v)}
                  style={{ ...btnSecondary, justifyContent: 'space-between', paddingLeft: '0', paddingRight: '0', border: 'none', background: 'transparent', width: '100%' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 600, color: DS.textPrimary }}>
                    <ClipboardList size={16} color={DS.primary} />
                    Request Log ({logs.length})
                  </div>
                  {showLogs ? <ChevronUp size={16} color={DS.textSecondary} /> : <ChevronDown size={16} color={DS.textSecondary} />}
                </button>

                {showLogs && (
                  <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {logs.map(log => (
                      <div key={log.id} style={{
                        padding: '12px', background: DS.bgSecondary,
                        borderRadius: '8px', border: `1px solid ${DS.borderLight}`,
                        fontSize: '12px',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                          <span style={{ fontWeight: 700, color: DS.primary }}>{log.id}</span>
                          <span style={{ color: DS.textSecondary }}>{log.date}</span>
                        </div>
                        <div style={{ color: DS.textPrimary, fontWeight: 500, marginBottom:'2px' }}>{log.user} — {log.organization}</div>
                        <div style={{ color: DS.textSecondary }}>{log.email}</div>
                        <div style={{ color: DS.textSecondary, marginTop: '4px', fontStyle: 'italic', borderTop: `1px solid ${DS.borderLight}`, paddingTop: '6px' }}>
                          "{log.details.slice(0, 80)}{log.details.length > 80 ? '…' : ''}"
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ── STAGE 1: STEP 1 — DOWNLOAD AGREEMENT ─────────── */}
        {stage === 1 && (
          <>
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: DS.textSecondary, letterSpacing: '0.05em', marginBottom: '4px' }}>STEP 1 OF 2</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: DS.textPrimary }}>Download Agreement</div>
            </div>

            <div style={{ ...card, background: DS.primaryLight, borderColor: DS.primary }}>
              <div style={{ ...sectionTitle, color: DS.primary }}>
                <FileText size={16} />
                <span>Data Access Agreement Required</span>
              </div>
              <p style={{ fontSize: '13px', color: DS.primary, margin: 0, lineHeight: '1.6' }}>
                You must download, sign, and retain a copy of the Data Access Agreement before submitting your request. Unsigned requests will not be processed.
              </p>
            </div>

            <div style={card}>
              <div style={sectionTitle}>
                <Download size={16} color={DS.primary} />
                <span>Agreement Template</span>
              </div>
              <p style={{ fontSize: '13px', color: DS.textSecondary, margin: '0 0 14px 0', lineHeight: '1.6' }}>
                The Data Access Agreement outlines the terms and conditions governing access to BSDI spatial data assets.
              </p>
              <button
                style={btnPrimary}
                onClick={() => {
                  // Simulate download — in production, link to actual file
                  const link = document.createElement('a');
                  link.href = '#';
                  link.click();
                  setAgreementDone(true);
                }}
              >
                <ExternalLink size={16} />
                Download Agreement (PDF)
              </button>

              {agreementDone && (
                <div style={{
                  marginTop: '12px', padding: '10px 12px',
                  background: DS.successLight, border: `1px solid ${DS.success}`,
                  borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px',
                  fontSize: '13px', color: '#15803D',
                }}>
                  <CheckCircle2 size={16} color={DS.success} />
                  Agreement downloaded. Please sign and keep a copy.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button style={btnSecondary} onClick={() => setStage(0)}>Back</button>
              <button style={btnPrimary} onClick={() => setStage(2)}>
                Next: Submit Request <ChevronRight size={16} />
              </button>
            </div>
          </>
        )}

        {/* ── STAGE 2: STEP 2 — REQUEST FORM ───────────────── */}
        {stage === 2 && (
          <>
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: DS.textSecondary, letterSpacing: '0.05em', marginBottom: '4px' }}>STEP 2 OF 2</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: DS.textPrimary }}>Submit Request</div>
            </div>

            <div style={card}>
              <div style={sectionTitle}>
                <User size={16} color={DS.primary} />
                <span>Requestor Details</span>
              </div>
              {field('name',         'Full Name *',      'Enter your full name')}
              {field('email',        'Email Address *',  'you@example.com', 'email')}
              {field('organization', 'Organization *',   'Your department or company')}
            </div>

            <div style={card}>
              <div style={sectionTitle}>
                <AlignLeft size={16} color={DS.primary} />
                <span>Request Details</span>
              </div>
              {field('details', 'Describe your request *', 'Specify the datasets, layers, geographic area, and intended use...', 'textarea')}
            </div>

            <div style={{ display: 'flex', gap: '12px', paddingBottom: '4px' }}>
              <button style={btnSecondary} onClick={() => setStage(1)}>Back</button>
              <button style={btnPrimary} onClick={handleSubmit}>
                <Send size={16} /> Submit Request
              </button>
            </div>
          </>
        )}

        {/* ── STAGE 3: SUCCESS ─────────────────────────────── */}
        {stage === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: '20px' }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              background: DS.successLight, display: 'flex', alignItems: 'center',
              justifyContent: 'center', marginBottom: '16px',
            }}>
              <CheckCircle2 size={36} color={DS.success} />
            </div>

            <div style={{ fontSize: '18px', fontWeight: 700, color: DS.textPrimary, marginBottom: '8px' }}>
              Request Submitted
            </div>
            <p style={{ fontSize: '14px', color: DS.textSecondary, lineHeight: '1.6', marginBottom: '20px', margin: '0 0 20px 0' }}>
              Your data request has been registered and will be reviewed by the GIS department within 3–5 business days.
            </p>

            <div style={{ ...card, width: '100%', textAlign: 'left' }}>
              <div style={{ fontSize: '12px', color: DS.textSecondary, marginBottom: '4px', fontWeight: 500 }}>REFERENCE NUMBER</div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: DS.primary, letterSpacing: '0.08em', marginBottom: '8px' }}>
                {logs[0]?.id || 'DR-000000'}
              </div>
              <div style={{ fontSize: '12px', color: DS.textSecondary }}>
                Confirmation will be sent to <strong style={{ color: DS.textPrimary }}>{form.email}</strong>
              </div>
            </div>

            <button
              style={{ ...btnSecondary, marginTop: '4px' }}
              onClick={() => {
                setStage(0);
                setForm({ name: '', email: '', organization: '', details: '' });
                setErrors({});
                setAgreementDone(false);
              }}
            >
              Return to Overview
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
