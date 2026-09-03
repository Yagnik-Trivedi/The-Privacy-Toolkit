// src/components/ToolNavigation.jsx
import React from 'react';
import { NavLink } from 'react-router-dom';
import { Lock, Unlock, Eye, ShieldOff, Share2 } from 'lucide-react';

const navItems = [
  { to: '/stega-encode',    icon: <Lock size={15} strokeWidth={2.2} />,    label: 'Encoder'  },
  { to: '/stega-decode',    icon: <Unlock size={15} strokeWidth={2.2} />,  label: 'Decoder'  },
  { to: '/metadata-view',   icon: <Eye size={15} strokeWidth={2.2} />,     label: 'Viewer'   },
  { to: '/metadata-remove', icon: <ShieldOff size={15} strokeWidth={2.2}/>, label: 'Remover' },
  { to: '/share',           icon: <Share2 size={15} strokeWidth={2.2} />,  label: 'Share'    },
];

const ToolNavigation = () => {
  return (
    <nav className="tool-navigation" aria-label="Tool navigation">
      {navItems.map(({ to, icon, label }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `tool-nav-link${isActive ? ' active' : ''}`
          }
          aria-label={label}
        >
          <span className="nav-icon">{icon}</span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
};

export default ToolNavigation;