import { Layers, Info, Ruler, Pencil, FileSearch, Navigation, Bookmark, Printer, Download, PenTool } from 'lucide-react';

/**
 * Toolbar - Left vertical navigation bar (72px)
 */
const Toolbar = ({ activePanel, onTogglePanel }) => {
  const tools = [
    { id: 'layers',       icon: <Layers    size={21} strokeWidth={1.5} />, label: 'Layers' },
    { id: 'identify',     icon: <Info      size={21} strokeWidth={1.5} />, label: 'Identify' },
    { id: 'measure',      icon: <Ruler     size={21} strokeWidth={1.5} />, label: 'Measure' },
    { id: 'draw',         icon: <Pencil    size={21} strokeWidth={1.5} />, label: 'Draw' },
    { id: 'search',       icon: <FileSearch size={21} strokeWidth={1.5} />, label: 'Search' },
    { id: 'navigation',   icon: <Navigation size={21} strokeWidth={1.5} />, label: 'Navigation' },
    { id: 'bookmark',     icon: <Bookmark  size={21} strokeWidth={1.5} />, label: 'Bookmark' },
    { id: 'print',        icon: <Printer   size={21} strokeWidth={1.5} />, label: 'Print' },
    { id: 'download',     icon: <Download  size={21} strokeWidth={1.5} />, label: 'Data Download' },
    { id: 'cad',          icon: <PenTool   size={21} strokeWidth={1.5} />, label: 'CAD Visualization' },
  ];

  return (
    <nav className="icon-toolbar">
      <div className="toolbar-icons">
        {tools.map((tool) => (
          <button
            key={tool.id}
            className={`toolbar-btn ${activePanel === tool.id ? 'active' : ''}`}
            onClick={() => onTogglePanel(tool.id)}
            title={tool.label}
          >
            {tool.icon}
          </button>
        ))}
      </div>
    </nav>
  );
};

export default Toolbar;
