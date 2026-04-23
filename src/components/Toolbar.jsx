import { Layers, Info, Ruler, Pencil, FileSearch, Navigation, Bookmark, Printer, Archive, PenTool } from 'lucide-react';
import { useLanguage } from '../App';

/**
 * Toolbar - Left vertical navigation bar (72px)
 */
const Toolbar = ({ activePanel, onTogglePanel }) => {
  const { t } = useLanguage();

  const tools = [
    { id: 'layers',       icon: <Layers    size={21} strokeWidth={1.5} />, label: t.toolbar.layers },
    { id: 'identify',     icon: <Info      size={21} strokeWidth={1.5} />, label: t.toolbar.identify },
    { id: 'measure',      icon: <Ruler     size={21} strokeWidth={1.5} />, label: t.toolbar.measure },
    { id: 'draw',         icon: <Pencil    size={21} strokeWidth={1.5} />, label: t.toolbar.draw },
    { id: 'search',       icon: <FileSearch size={21} strokeWidth={1.5} />, label: t.toolbar.search },
    { id: 'navigation',   icon: <Navigation size={21} strokeWidth={1.5} />, label: t.toolbar.navigation },
    { id: 'bookmark',     icon: <Bookmark  size={21} strokeWidth={1.5} />, label: t.toolbar.bookmark },
    { id: 'print',        icon: <Printer   size={21} strokeWidth={1.5} />, label: t.toolbar.print },
    { id: 'download',     icon: <Archive   size={21} strokeWidth={1.5} />, label: t.toolbar.download },
    { id: 'cad',          icon: <PenTool   size={21} strokeWidth={1.5} />, label: t.toolbar.cad },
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
