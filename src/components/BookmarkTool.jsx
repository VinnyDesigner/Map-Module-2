import React, { useState, useEffect } from 'react';
import { Trash2, Bookmark, Plus, Edit2, RefreshCw, Check, X } from 'lucide-react';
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
  flex: 1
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

const labelStyle = {
  display: 'block',
  fontSize: '14px',
  fontWeight: 500,
  color: DS.textLabel,
  marginBottom: '10px',
};

const cardItemStyle = (active, isAR) => ({
  display: 'flex',
  alignItems: 'center',
  padding: '12px',
  background: '#FFFFFF',
  border: `1px solid ${active ? DS.primary : DS.borderLight}`,
  borderRadius: DS.radiusCard,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  marginBottom: '10px'
});

export default function BookmarkTool({ view }) {
  const { language, t } = useLanguage();
  const [bookmarks, setBookmarks] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [error, setError] = useState('');
  
  // Confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const isAR = language === 'ar';

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('bsdi_map_bookmarks');
    if (saved) {
      try {
        setBookmarks(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse bookmarks", e);
      }
    }
  }, []);

  // Sync with localStorage
  const saveToStorage = (list) => {
    localStorage.setItem('bsdi_map_bookmarks', JSON.stringify(list));
  };

  const handleAddBookmark = async () => {
    const title = newTitle.trim();
    if (!title || !view) return;

    // Duplicate Check
    if (bookmarks.some(b => b.title.toLowerCase() === title.toLowerCase())) {
      setError(t.bookmark.duplicateError);
      return;
    }

    try {
      const currentExtent = view.extent.toJSON();
      const screenshot = await view.takeScreenshot({
        format: "jpg",
        quality: 50,
        width: 128,
        height: 128
      });

      const newBookmark = {
        id: Date.now(),
        title: title,
        extent: currentExtent,
        thumbnail: screenshot.dataUrl
      };

      const updatedBookmarks = [newBookmark, ...bookmarks];
      setBookmarks(updatedBookmarks);
      saveToStorage(updatedBookmarks);
      
      setNewTitle('');
      setIsAdding(false);
      setError('');
    } catch (error) {
      console.error("Failed to add bookmark with thumbnail", error);
    }
  };

  const startEditing = (e, item) => {
    e.stopPropagation();
    setEditingId(item.id);
    setEditText(item.title);
  };

  const saveEdit = (e) => {
    e.stopPropagation();
    const updated = bookmarks.map(b => b.id === editingId ? { ...b, title: editText } : b);
    setBookmarks(updated);
    saveToStorage(updated);
    setEditingId(null);
  };

  const updateLocation = async (e) => {
    e.stopPropagation();
    if (!view) return;

    try {
      const currentExtent = view.extent.toJSON();
      const screenshot = await view.takeScreenshot({
        format: "jpg",
        quality: 50,
        width: 128,
        height: 128
      });

      const updated = bookmarks.map(b => 
        b.id === editingId ? { ...b, extent: currentExtent, thumbnail: screenshot.dataUrl } : b
      );
      
      setBookmarks(updated);
      saveToStorage(updated);
      setEditingId(null);
    } catch (error) {
      console.error("Failed to update bookmark location", error);
    }
  };

  const handleDeleteBookmark = (e, id) => {
    e.stopPropagation();
    const updatedBookmarks = bookmarks.filter(b => b.id !== id);
    setBookmarks(updatedBookmarks);
    saveToStorage(updatedBookmarks);
  };

  const handleGoTo = (bookmark) => {
    if (editingId) return; // Prevent navigation while editing
    if (view && bookmark.extent) {
      view.goTo(bookmark.extent, { duration: 1500, easing: "ease-in-out" });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      
      {/* ── TOP ACTION: ADD ── */}
      <div style={{ padding: '20px 0 10px 0', flexShrink: 0 }}>
        {!isAdding && !editingId && (
          <button style={btnPrimary(false, isAR)} onClick={() => { setIsAdding(true); setError(''); }}>
            <Plus size={18} /> {t.bookmark.addBookmark}
          </button>
        )}

        {isAdding && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: DS.primaryLight, padding: '16px', borderRadius: '12px', border: `1px solid ${DS.primary}20` }}>
            <div style={labelStyle}>{t.bookmark.newTitle}</div>
            <input 
              autoFocus
              type="text" 
              style={{ ...inputStyle(isAR), borderColor: error ? DS.primary : DS.border }} 
              placeholder={t.bookmark.placeholder}
              value={newTitle}
              onChange={(e) => { setNewTitle(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleAddBookmark()}
            />
            {error && <div style={{ fontSize: '12px', color: DS.primary }}>{error}</div>}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button style={btnSecondary(isAR)} onClick={() => { setIsAdding(false); setNewTitle(''); setError(''); }}>{t.bookmark.cancel}</button>
              <button style={{ ...btnPrimary(!newTitle.trim(), isAR), flex: 1 }} onClick={handleAddBookmark} disabled={!newTitle.trim()}>{t.bookmark.add}</button>
            </div>
          </div>
        )}
      </div>

      {/* ── SCROLLABLE LIST ── */}
      <div className="panel-content-scrollable" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        <div style={{ ...labelStyle, marginTop: '10px' }}>{t.bookmark.savedLocations}</div>
        
        {bookmarks.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', background: '#FFFFFF', border: `1px dashed ${DS.border}`, borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <Bookmark size={32} color={DS.textSecondary} strokeWidth={1} />
            <div style={{ fontSize: '14px', color: DS.textSecondary }}>{t.bookmark.noBookmarks}</div>
          </div>
        ) : (
          bookmarks.map(item => (
            <div 
              key={item.id} 
              style={cardItemStyle(editingId === item.id || confirmDeleteId === item.id, isAR)}
              onClick={() => handleGoTo(item)}
            >
              {/* THUMBNAIL */}
              <div style={{ 
                width: '48px', 
                height: '48px', 
                borderRadius: '8px', 
                overflow: 'hidden', 
                background: DS.bgSecondary, 
                flexShrink: 0, 
                marginLeft: isAR ? '14px' : '0',
                marginRight: isAR ? '0' : '14px', 
                border: `1px solid ${DS.borderLight}` 
              }}>
                {item.thumbnail ? (
                  <img src={item.thumbnail} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                ) : (
                  <Bookmark size={18} color={DS.textSecondary} style={{ margin: '15px' }} />
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                {editingId === item.id ? (
                  <input 
                    autoFocus
                    type="text" 
                    style={{ ...inputStyle(isAR), height: '32px' }} 
                    value={editText}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveEdit(e)}
                  />
                ) : (
                  <div style={{ fontSize: '14px', fontWeight: 500, color: DS.textPrimary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.title}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', marginLeft: isAR ? '0' : '12px', marginRight: isAR ? '12px' : '0' }}>
                {editingId === item.id ? (
                  <>
                    <button style={{ padding: '6px', background: 'none', border: 'none', cursor: 'pointer' }} onClick={updateLocation} title={t.bookmark.updateTooltip}><RefreshCw size={16} color={DS.primary} /></button>
                    <button style={{ padding: '6px', background: 'none', border: 'none', cursor: 'pointer' }} onClick={saveEdit} title={t.bookmark.saveTooltip}><Check size={18} color={DS.primary} /></button>
                    <button style={{ padding: '6px', background: 'none', border: 'none', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setEditingId(null); }} title={t.bookmark.cancelTooltip}><X size={18} color={DS.textSecondary} /></button>
                  </>
                ) : confirmDeleteId === item.id ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: DS.primary, fontWeight: 500 }}>{t.bookmark.deleteConfirm}</span>
                    <button style={{ padding: '4px 8px', background: DS.primary, color: '#fff', borderRadius: '4px', fontSize: '11px' }} onClick={(e) => handleDeleteBookmark(e, item.id)}>{t.bookmark.yes}</button>
                    <button style={{ padding: '4px 8px', background: DS.bgSecondary, borderRadius: '4px', fontSize: '11px' }} onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(null); }}>{t.bookmark.no}</button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button style={{ padding: '6px', color: DS.textSecondary, background: 'none', border: 'none', cursor: 'pointer' }} onClick={(e) => startEditing(e, item)} title={t.bookmark.editTooltip}><Edit2 size={16} /></button>
                    <button style={{ padding: '6px', color: DS.primary, background: 'none', border: 'none', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(item.id); }} title={t.bookmark.deleteTooltip}><Trash2 size={16} /></button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
