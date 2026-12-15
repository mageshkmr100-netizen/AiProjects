import React, { useState } from 'react';
import { BookOpen, Users, Sparkles, Search, EyeOff, Layers } from 'lucide-react';

export default function EncyclopediaView({ levels, onStartSeeker, onOpenHider }) {
  const [selectedLevelNum, setSelectedLevelNum] = useState(1);

  if (!levels || levels.length === 0) {
    return <div className="card">Loading Chronicle volumes...</div>;
  }

  const activeLevel = levels.find((l) => l.level_number === selectedLevelNum) || levels[0];

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-content">
          <span className="badge badge-amber" style={{ marginBottom: '0.5rem' }}>
            <BookOpen size={13} /> Open Knowledge Archive &amp; Interactive Playfield
          </span>
          <h1>The Meridian Chronicle &amp; Knowledge Atlas</h1>
          <p>
            Browse four illustrated archival volumes documenting Oakhaven, Solis, Veyra, and Astralon.
            Every chapter expands the historical cast by more than 1.5&times; and doubles as a live
            hide-and-seek arena where friends hide single named words inside text, line gaps, and typewriter art.
          </p>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={onStartSeeker}>
              <Search size={16} /> Play as Seeker
            </button>
            <button type="button" className="btn" onClick={onOpenHider}>
              <EyeOff size={16} /> Hide Words (Hider)
            </button>
          </div>
        </div>
        <div className="hero-emblem-wrap">
          <img
            src="/meridian-banner.jpg"
            alt="Meridian Chronicle Crest"
            className="hero-emblem-img"
          />
        </div>
      </section>

      <div className="level-pills">
        {levels.map((lvl) => (
          <button
            key={lvl.level_number}
            type="button"
            className={`level-pill ${lvl.level_number === activeLevel.level_number ? 'active' : ''}`}
            onClick={() => setSelectedLevelNum(lvl.level_number)}
          >
            <div style={{ fontSize: '0.72rem', color: '#78716c', fontWeight: 600 }}>
              VOLUME {lvl.level_number} · {lvl.difficulty.toUpperCase()}
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{lvl.title}</div>
            <div style={{ fontSize: '0.75rem', color: '#57534e', marginTop: '2px' }}>
              {lvl.named_characters_count} Characters
              {lvl.character_growth_ratio ? ` (${lvl.character_growth_ratio}x prev)` : ''} · {lvl.named_things_count} Named Things
            </div>
          </button>
        ))}
      </div>

      <div className="encyclopedia-grid">
        <div>
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <div className="badge badge-amber">{activeLevel.encyclopedia_section}</div>
                <h2 style={{ fontFamily: 'var(--font-serif)', margin: '0.45rem 0 0.2rem' }}>
                  {activeLevel.title}
                </h2>
                <div style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                  {activeLevel.subtitle}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="badge badge-blue">Timer: {activeLevel.time_limit_seconds}s</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: '0.35rem' }}>
                  Base Score: <strong>{activeLevel.base_points} pts</strong>
                </div>
              </div>
            </div>
          </div>

          {(activeLevel.story_paragraphs || []).map((para, pIdx) => (
            <article key={para.id || pIdx} className="story-section">
              <div className="story-section-header">
                <h3>{para.heading}</h3>
                <span className="badge">Paragraph {pIdx + 1}</span>
              </div>

              <div className="story-and-art">
                <div className="story-prose">
                  {(para.lines || []).map((line, lIdx) => (
                    <div key={lIdx} style={{ marginBottom: '0.35rem' }}>
                      {line}
                    </div>
                  ))}
                </div>

                {para.asciiArt && (
                  <div className="ascii-plate">
                    <div className="ascii-plate-title">{para.asciiArt.title}</div>
                    <div className="ascii-art-lines">
                      {(para.asciiArt.artLines || []).join('\n')}
                    </div>
                    <div className="ascii-plate-caption">{para.asciiArt.caption}</div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>

        <aside style={{ display: 'grid', gap: '1rem' }}>
          <div className="card">
            <h3 style={{ margin: '0 0 0.6rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Users size={18} /> Named Cast Scaling (&gt;1.5&times;)
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', margin: '0 0 0.75rem' }}>
              Each volume increases named characters by over 1.5&times; the previous volume:
            </p>
            <div style={{ display: 'grid', gap: '0.45rem' }}>
              {levels.map((l) => (
                <div
                  key={l.level_number}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.45rem 0.65rem',
                    borderRadius: '8px',
                    background: l.level_number === activeLevel.level_number ? 'var(--accent-amber-soft)' : 'var(--bg-muted)',
                    fontSize: '0.82rem',
                  }}
                >
                  <span>
                    <strong>Lv {l.level_number}</strong> ({l.difficulty})
                  </span>
                  <span>
                    <strong>{l.named_characters_count}</strong> chars
                    {l.character_growth_ratio ? ` · ${l.character_growth_ratio}x` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 0.6rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Sparkles size={18} /> Volume {activeLevel.level_number} Named Things Index
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', margin: '0 0 0.7rem' }}>
              Single whole named words (characters, places, artifacts) eligible for Hiders — never grammar words or pronouns.
            </p>
            <div style={{ display: 'grid', gap: '0.45rem', maxHeight: '420px', overflowY: 'auto' }}>
              {(activeLevel.named_things || []).map((item) => (
                <div
                  key={item.word}
                  style={{
                    padding: '0.5rem 0.65rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-warm)',
                    background: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.88rem' }}>{item.word}</strong>
                    <span className="badge badge-amber">{item.category}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                    {item.description}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h4 style={{ margin: '0 0 0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Layers size={16} /> Five Ways Friends Hide Words
            </h4>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
              <li><strong>Under Another Word:</strong> Visible cover word on top hides the secret word underneath.</li>
              <li><strong>Between Lines:</strong> Tucked inside inter-line spacing gaps.</li>
              <li><strong>On Top of Same Word:</strong> Double-inked directly over the matching word.</li>
              <li><strong>Inside Keyboard Art:</strong> Camouflaged within the typewriter illustration lines.</li>
              <li><strong>Archival Margin Fold:</strong> Tucked inside an edge annotation tab.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
