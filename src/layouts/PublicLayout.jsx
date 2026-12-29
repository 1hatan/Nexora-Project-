import React from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import Logo from '../components/Logo';

export default function PublicLayout({ children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="pub-nav">
        <div className="pub-container pub-nav-inner">
          <Link to="/" aria-label="NEXORA Home">
            <Logo size={38} showTagline />
          </Link>
          <nav className="pub-links" aria-label="Primary navigation">
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#about">About</a>
            <a href="#preview">Platform</a>
            <a href="#contact">Contact</a>
          </nav>
          <Link to="/login" className="btn btn-primary btn-sm">
            <Lock size={14} /> Admin Login
          </Link>
        </div>
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      <footer className="pub-footer">
        <div
          className="pub-container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16
          }}
        >
          <Logo size={30} showTagline />
          <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap' }}>
            <a href="#features">Features</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
            <Link to="/login">Admin Login</Link>
          </div>
          <span>© {new Date().getFullYear()} NEXORA. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
