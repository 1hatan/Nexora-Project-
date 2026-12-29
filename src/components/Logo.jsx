import React from 'react';
import logoPng from '../assets/nexora-logo.png';

export default function Logo({ size = 38, showText = true, showTagline = false }) {
  return (
    <span className="nx-logo">
      <img
        src={logoPng}
        alt="NEXORA"
        width={size}
        height={size}
        style={{
          display: 'block',
          flexShrink: 0,
          borderRadius: '999px',
          boxShadow: '0 4px 14px rgba(14, 165, 233, 0.25)'
        }}
      />
      {showText && (
        <span className="nx-logo-text">
          <span className="nx-logo-name">NEXORA</span>
          {showTagline && <span className="nx-logo-tag">Manage Smarter. Grow Further.</span>}
        </span>
      )}
    </span>
  );
}
