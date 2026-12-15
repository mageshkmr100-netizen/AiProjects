import React, { useEffect, useState } from 'react';
import { api } from './api';
import Navbar from './components/Navbar';
import EncyclopediaView from './components/EncyclopediaView';
import HiderStudio from './components/HiderStudio';
import SeekerGame from './components/SeekerGame';
import LeaderboardView from './components/LeaderboardView';

export default function App() {
  const [activeTab, setActiveTab] = useState('encyclopedia');
  const [levels, setLevels] = useState([]);
  const [activeRoomCode, setActiveRoomCode] = useState('CHRONO');
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    api
      .getLevels()
      .then(setLevels)
      .catch((err) => setLoadError(err.message));
  }, []);

  const handleLaunchSeeker = (code) => {
    if (code) setActiveRoomCode(code);
    setActiveTab('seeker');
  };

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        activeRoomCode={activeRoomCode}
      />

      <main className="main-container">
        {loadError && (
          <div className="notice-board notice-error">
            <span>
              Could not reach Django API ({loadError}). Make sure the backend server is running on port 8000.
            </span>
          </div>
        )}

        {activeTab === 'encyclopedia' && (
          <EncyclopediaView
            levels={levels}
            onStartSeeker={() => setActiveTab('seeker')}
            onOpenHider={() => setActiveTab('hider')}
          />
        )}

        {activeTab === 'hider' && (
          <HiderStudio
            levels={levels}
            activeRoomCode={activeRoomCode}
            onRoomCreated={(code) => setActiveRoomCode(code)}
            onLaunchSeeker={handleLaunchSeeker}
          />
        )}

        {activeTab === 'seeker' && (
          <SeekerGame
            levels={levels}
            initialRoomCode={activeRoomCode}
            onGoLeaderboard={() => setActiveTab('leaderboard')}
          />
        )}

        {activeTab === 'leaderboard' && <LeaderboardView />}
      </main>
    </div>
  );
}
