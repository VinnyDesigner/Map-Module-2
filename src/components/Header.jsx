import React, { useState, useRef } from 'react';
import { Search, User } from 'lucide-react';

/**
 * Header Component - Professional GIS Layout with Refined Search and Language Toggle
 */
const Header = ({ onSearch }) => {
  const [language, setLanguage] = useState('EN'); // Current UI language
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'EN' ? 'AR' : 'EN');
  };

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter' && onSearch) {
      onSearch(query);
    }
  };

  // Content based on language
  const content = {
    EN: {
      placeholder: "Search map...",
      title: "Bahrain Spatial Data Infrastructure",
      toggle: "عربي"
    },
    AR: {
      placeholder: "البحث في الخريطة...",
      title: "البنية التحتية للمعلومات المكانية بمملكة البحرين",
      toggle: "EN"
    }
  };

  const current = content[language];

  return (
    <header className="header" style={{ padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', direction: language === 'AR' ? 'rtl' : 'ltr' }}>
      <div className="header-left">
        <img src="/logo.png" className="logo" alt="Bahrain Logo" style={{ height: '40px' }} />
      </div>

      <div className="header-center">
        <h1 className="title" style={{ fontSize: '18px', fontWeight: 600, color: '#fff', margin: 0 }}>
          {current.title}
        </h1>
      </div>

      <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '12px', direction: 'ltr' }}>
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
        }}>
          <Search 
            size={16} 
            color="#fff" 
            style={{ flexShrink: 0, cursor: 'pointer', opacity: 0.9 }} 
            onClick={() => onSearch && onSearch(query)}
          />
          <input 
            ref={inputRef}
            type="text" 
            className="header-search-input"
            placeholder={current.placeholder}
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
              padding: '0 8px',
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
          {current.toggle}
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
