import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

/**
 * 4-Dot Drag Handle Icon
 */
const DragHandle = ({ size = 14, className = "" }) => (
  <svg 
    width={size} height={size} viewBox="0 0 16 16" fill="#1C1C1C" 
    className={className} style={{ opacity: 0.8 }}
  >
    <circle cx="5" cy="5" r="1.5" />
    <circle cx="11" cy="5" r="1.5" />
    <circle cx="5" cy="11" r="1.5" />
    <circle cx="11" cy="11" r="1.5" />
  </svg>
);

/**
 * Dynamic Sub-layer Icon Mapper based on parentCategory
 */
const LayerIcon = ({ categoryId }) => {
  if (!categoryId) return null;
  const normId = categoryId.toLowerCase();
  
  if (normId.includes('system_valve')) {
    return <svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="#3B82F6" /></svg>;
  }
  if (normId.includes('air_valve')) {
    return <svg width="12" height="12"><rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke="#2C2C2C" strokeWidth="1.5" /></svg>;
  }
  if (normId.includes('service_valve')) {
    return <svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="#10B981" /></svg>;
  }
  if (normId.includes('fitting')) {
    return <svg width="12" height="12"><rect x="2" y="2" width="8" height="8" fill="#F59E0B" /></svg>;
  }
  if (normId.includes('pipe')) {
    return <svg width="14" height="12"><line x1="0" y1="6" x2="14" y2="6" stroke="#EF4444" strokeWidth="2.5" /></svg>;
  }
  if (normId.includes('meter')) {
    return <svg width="12" height="12"><circle cx="6" cy="6" r="4" fill="#2C2C2C" /></svg>;
  }
  if (normId.includes('casing_protection')) {
    return <svg width="14" height="12"><line x1="0" y1="6" x2="14" y2="6" stroke="#8B5CF6" strokeWidth="1.5" strokeDasharray="3 2" /></svg>;
  }
  if (normId.includes('water_structure')) {
    return <svg width="12" height="12"><rect x="1" y="1" width="10" height="10" fill="#6366F1" /></svg>;
  }
  return null;
};

/**
 * Recursive Layer Node Component
 */
const LayerNode = ({ node, level, parentCategory, onToggleLayer }) => {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = node.children && node.children.length > 0;
  
  const currentCategory = hasChildren ? node.id : parentCategory;

  return (
    <div className={`layer-node level-${level}`}>
      <div 
        className={`layer-row ${node.disabled ? 'disabled' : ''}`}
        onClick={() => { if(hasChildren) setExpanded(!expanded) }}
      >
          <div className="layer-content">
          {/* Drag Handle ONLY for Level 1 */}
          {level === 1 && (
            <div className="drag-handle" onClick={(e) => e.stopPropagation()}>
               <DragHandle size={14} />
            </div>
          )}
          
          {/* Checkbox */}
          <div 
            className={`layer-checkbox ${node.visible ? 'checked' : ''} ${node.disabled ? 'disabled' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              if(!node.disabled) onToggleLayer(node.id, !node.visible);
            }}
          ></div>
          
          {/* Legend Symbol ONLY for Leaf Nodes */}
          {!hasChildren && parentCategory && (
            <div className="layer-icon-wrapper">
               <LayerIcon categoryId={parentCategory} />
            </div>
          )}

          <span className="layer-name">{node.name}</span>
          
          {/* Chevron ONLY if children exist, or ALWAYS on Level 1 as simulation */}
          {(hasChildren || level === 1) && (
            <div className={`expand-btn ${expanded ? 'expanded' : ''}`}>
              <ChevronRight size={16} />
            </div>
          )}
        </div>
      </div>
      
      {hasChildren && (
        <div className={`layer-children-container ${expanded ? 'expanded' : 'collapsed'}`}>
          <div className="layer-children-inner">
            {node.children.map(child => (
              <LayerNode 
                key={child.id} 
                node={child} 
                level={level + 1} 
                parentCategory={currentCategory}
                onToggleLayer={onToggleLayer} 
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Main Layer Tree Component
 */
const Accordion = ({ items, onToggleLayer }) => {
  return (
    <div className="layer-tree">
      {items.map(item => (
        <LayerNode 
          key={item.id} 
          node={item} 
          level={1} 
          parentCategory={null}
          onToggleLayer={onToggleLayer} 
        />
      ))}
    </div>
  );
};

export default Accordion;

