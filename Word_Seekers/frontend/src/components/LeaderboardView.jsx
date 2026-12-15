import React, { useEffect, useState, useCallback } from 'react';
import { Trophy, RefreshCw, Clock, Award, HelpCircle } from 'lucide-react';
import { api } from '../api';

export default function LeaderboardView() {
  const [entries, setEntries] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [roomFilter, setRoomFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getLeaderboard({
        role: roleFilter || undefined,
        room_code: roomFilter.trim() || undefined,
      });
      setEntries(data || []);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, roomFilter]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const formatTime = (sec) => {
    const m = Math.floor((sec || 0) / 60);
    const s = (sec || 0) % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <span className="badge badge-amber"><Trophy size={13} /> Chronicle Hall of Seekers &amp; Hiders</span>
          <h2 style={{ fontFamily: 'var(--font-serif)', margin: '0.35rem 0 0.2rem' }}>
            Overall Leaderboard
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
            Tracks every player’s overall points, time taken, discovered words, and hints used.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{ padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid var(--border-warm)' }}
          >
            <option value="">All Roles</option>
            <option value="seeker">Seekers Only</option>
            <option value="hider">Hiders Only</option>
          </select>
          <input
            placeholder="Filter Room Code..."
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value.toUpperCase())}
            style={{ padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid var(--border-warm)', width: '150px' }}
          />
          <button type="button" className="btn" onClick={loadLeaderboard}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="card" style={{ overflowX: 'auto', padding: 0 }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>Role</th>
              <th>Room</th>
              <th><Award size={13} /> Points</th>
              <th><Clock size={13} /> Time</th>
              <th>Found Words</th>
              <th><HelpCircle size={13} /> Hints Used</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '1.5rem' }}>
                  Loading leaderboard...
                </td>
              </tr>
            )}
            {!loading && entries.length === 0 && (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--ink-secondary)' }}>
                  No matching entries yet. Play a Seeker hunt or create a Hider room!
                </td>
              </tr>
            )}
            {!loading &&
              entries.map((row, idx) => (
                <tr key={row.id}>
                  <td>
                    <strong style={{ fontFamily: 'var(--font-mono)' }}>#{idx + 1}</strong>
                  </td>
                  <td>
                    <strong>{row.player_name}</strong>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
                      Level {row.current_level}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${row.role === 'seeker' ? 'badge-blue' : 'badge-amber'}`}>
                      {row.role}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{row.room_code}</span>
                    <div style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)' }}>{row.room_title}</div>
                  </td>
                  <td>
                    <strong style={{ fontSize: '1rem', color: 'var(--accent-amber)' }}>
                      {row.total_points}
                    </strong>
                    {row.hint_penalty_total > 0 && (
                      <div style={{ fontSize: '0.72rem', color: 'var(--accent-red)' }}>
                        (-{row.hint_penalty_total} hint pts)
                      </div>
                    )}
                  </td>
                  <td>{formatTime(row.total_time_seconds)}</td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                      {(row.found_words || []).length === 0 ? (
                        <span style={{ color: 'var(--ink-secondary)', fontSize: '0.8rem' }}>—</span>
                      ) : (
                        (row.found_words || []).map((fw, i) => (
                          <span key={i} className="badge badge-green">
                            {fw.word} (Lv{fw.level})
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td>
                    <strong>{row.hints_used}</strong>
                  </td>
                  <td>
                    <span className={`badge ${row.completed ? 'badge-green' : 'badge-amber'}`}>
                      {row.completed ? 'Completed' : 'In Progress'}
                    </span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
