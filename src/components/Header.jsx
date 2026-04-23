import React, { useState, useRef } from 'react';
import { Search, User } from 'lucide-react';
import { useLanguage } from '../App';

/**
 * Header Component - Professional GIS Layout with Refined Search and Language Toggle
 */
const Header = ({ onSearch }) => {
  const { language, setLanguage, t } = useLanguage();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'ar' : 'en');
  };

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter' && onSearch) {
      onSearch(query);
    }
  };

  const isAR = language === 'ar';

  return (
    <header className="header" style={{ padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div className="header-left">
        <img src="/logo.png" className="logo" alt="Bahrain Logo" style={{ height: '40px' }} />
      </div>

      <div className="header-center">
        <h1 className="title" style={{ fontSize: '18px', fontWeight: 600, color: '#fff', margin: 0 }}>
          {t.header.title}
        </h1>
      </div>

      <div className="header-right" style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '12px'
      }}>
        {/* Search Bar Container */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          background: 'rgba(255, 255, 255, 0.2)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '10px',
          height: '32px',
          padding: '0 12px',
          width: '240px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          direction: isAR ? 'rtl' : 'ltr'
        }}>
          <Search 
            size={16} 
            color="#fff" 
            style={{ 
              flexShrink: 0, 
              cursor: 'pointer', 
              opacity: 0.9,
              marginLeft: isAR ? '8px' : '0',
              marginRight: isAR ? '0' : '8px'
            }} 
            onClick={() => onSearch && onSearch(query)}
          />
          <input 
            ref={inputRef}
            type="text" 
            className="header-search-input"
            placeholder={t.header.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchSubmit}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              fontSize: '13px',
              outline: 'none',
              width: '100%',
              textAlign: 'inherit'
            }}
            onFocus={(e) => (e.target.style.color = '#fff')}
          />
          <style>
            {`
              .header-search-input::placeholder { color: rgba(255, 255, 255, 0.75) !important; }
            `}
          </style>
        </div>

        {/* Language Toggle */}
        <div 
          onClick={toggleLanguage}
          style={{ 
            color: '#fff',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '4px 8px',
            userSelect: 'none',
            opacity: 1,
            transition: 'opacity 0.2s',
            minWidth: '30px',
            textAlign: 'center'
          }}
        >
          {t.header.languageToggle}
        </div>

        {/* Profile Icon */}
        <div style={{ padding: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#fff' }}>
          <User size={18} />
        </div>
      </div>
    </header>
  );
};

export default Header;
