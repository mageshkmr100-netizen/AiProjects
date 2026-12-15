import React from 'react';
import { BookOpen, Search, EyeOff, Trophy } from 'lucide-react';

export default function Navbar({ activeTab, onChangeTab, activeRoomCode }) {
  const tabs = [
    { id: 'encyclopedia', label: 'Chronicle Atlas', icon: BookOpen },
    { id: 'seeker', label: 'Seeker Hunt', icon: Search },
    { id: 'hider', label: 'Hider Studio', icon: EyeOff },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  return (
    <header className="masthead">
      <div className="masthead-inner">
        <div className="brand" onClick={() => onChangeTab('encyclopedia')} role="button" tabIndex={0}>
          <div className="brand-logo-wrap">
            <img
              src="/meridian-logo.png"
              alt="The Meridian Chronicle Logo"
              className="brand-logo-img"
            />
          </div>
          <div>
            <div className="brand-title">The Meridian Chronicle</div>
            <div className="brand-sub">
              Informative Lore Atlas &amp; Word Hide-and-Seek
              {activeRoomCode ? ` · Room ${activeRoomCode}` : ''}
            </div>
          </div>
        </div>

        <nav className="nav-tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`nav-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => onChangeTab(tab.id)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
