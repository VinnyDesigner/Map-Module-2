import { Search, Globe, User } from 'lucide-react';

/**
 * Header Component - Minimal government style
 */
const Header = () => {
  return (
    <header className="header">
      <div className="header-left">
        <img src="/logo.png" className="logo" alt="Bahrain Logo" />
      </div>

      <div className="header-center">
        <h1 className="title">Bahrain Spatial Data Infrastructure</h1>
      </div>

      <div className="header-right">
        <div className="header-search">
          <Search size={18} className="search-icon" />
          <input type="text" placeholder="Search map..." className="search-input" />
        </div>
        
        <div className="header-actions">
          <button className="header-action-btn" title="Language selection">
            <Globe size={20} />
          </button>
          <button className="header-action-btn" title="Profile">
            <User size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
