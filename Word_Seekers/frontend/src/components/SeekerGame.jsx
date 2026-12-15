import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Search,
  Clock,
  MapPin,
  Bell,
  HelpCircle,
  Megaphone,
  Trophy,
  CheckCircle2,
  Compass,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';

export default function SeekerGame({ levels, initialRoomCode, onGoLeaderboard }) {
  const [rooms, setRooms] = useState([]);
  const [roomCode, setRoomCode] = useState(initialRoomCode || 'CHRONO');
  const [playerName, setPlayerName] = useState('');

  // Active game state
  const [attempt, setAttempt] = useState(null);
  const [roomDetail, setRoomDetail] = useState(null);
  const [currentLevelNum, setCurrentLevelNum] = useState(1);

  // Timers (seconds)
  const [levelElapsed, setLevelElapsed] = useState(0);
  const [totalElapsed, setTotalElapsed] = useState(0);

  // Player position & blue selection
  const [playerPosition, setPlayerPosition] = useState({ paragraph: 1, line: 1, scrollPct: 0 });
  const [selectedBlue, setSelectedBlue] = useState(null);
  // selectedBlue shape: { key, label, lineNumber, paragraphIndex, spotId (or null) }

  // Hints & notices
  const [revealedHints, setRevealedHints] = useState([]); // [{ id, hint_number, indirect_hint, level_number }]
  const [pendingHintOffer, setPendingHintOffer] = useState(null); // { id, hint_number, penalty_points, reason }
  const [declinedOfferKeys, setDeclinedOfferKeys] = useState([]);
  const [notice, setNotice] = useState(null); // { type, text }
  const [proximityInfo, setProximityInfo] = useState({ withinFive: false, distance: null });

  // Shoutout box
  const [shoutText, setShoutText] = useState('');
  const [submittingShout, setSubmittingShout] = useState(false);

  const storyContainerRef = useRef(null);

  useEffect(() => {
    api.getRooms().then(setRooms).catch(() => {});
  }, []);

  const currentLevel = levels.find((l) => l.level_number === currentLevelNum) || levels[0];

  // Track scroll percentage for user position
  useEffect(() => {
    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.round((window.scrollY / docHeight) * 100)) : 0;
      setPlayerPosition((prev) => ({ ...prev, scrollPct: pct }));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Level & total timers
  useEffect(() => {
    if (!attempt || attempt.completed) return;
    const timer = setInterval(() => {
      setLevelElapsed((prev) => prev + 1);
      setTotalElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [attempt]);

  // Quarter-time check for time-based indirect hints
  const timeLimit = currentLevel?.time_limit_seconds || 120;
  const currentQuarter = (() => {
    const q = timeLimit / 4;
    if (levelElapsed < q) return 1;
    if (levelElapsed < q * 2) return 2;
    if (levelElapsed < q * 3) return 3;
    if (levelElapsed <= timeLimit) return 4;
    return 5;
  })();

  const usedHintIds = useMemo(() => revealedHints.map((h) => h.id), [revealedHints]);

  // Derive available time-quarter hint without cascading setState
  const quarterHintOffer = useMemo(() => {
    if (!attempt || !roomDetail || attempt.completed || currentQuarter < 2) return null;
    const levelHints = (roomDetail.hints || []).filter(
      (h) => h.level_number === currentLevelNum && !usedHintIds.includes(h.id) && h.unlock_quarter <= currentQuarter
    );
    if (levelHints.length === 0) return null;
    const nextQHint = levelHints[0];
    return {
      id: nextQHint.id,
      hint_number: nextQHint.hint_number,
      unlock_quarter: nextQHint.unlock_quarter,
      penalty_points: Math.max(25, Math.round((currentLevel?.base_points || 400) * 0.12)),
    };
  }, [attempt, roomDetail, currentLevelNum, usedHintIds, currentQuarter, currentLevel]);

  const handleStartGame = async (e) => {
    e.preventDefault();
    try {
      const [detail, started] = await Promise.all([
        api.getRoomDetail(roomCode, 'seeker'),
        api.startAttempt({ room_code: roomCode, player_name: playerName }),
      ]);
      setRoomDetail(detail);
      setAttempt(started);
      setCurrentLevelNum(started.current_level || 1);
      setLevelElapsed(0);
      setTotalElapsed(0);
      setSelectedBlue(null);
      setRevealedHints([]);
      setPendingHintOffer(null);
      setDeclinedOfferKeys([]);
      setNotice({
        type: 'info',
        text: `Hunt started in "${detail.room.title}"! Read the opening clue, click a word or hiding spot so it turns BLUE, then shout it out in the bottom-corner box.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  // Click any word, gap, keyboard-art line, or margin fold -> turns BLUE & checks proximity/spot
  const handleSelectSpot = useCallback(
    async ({ key, label, lineNumber, paragraphIndex, spotId = null }) => {
      if (!attempt || attempt.completed) return;

      setSelectedBlue({ key, label, lineNumber, paragraphIndex, spotId });
      setPlayerPosition((prev) => ({
        ...prev,
        paragraph: paragraphIndex + 1,
        line: lineNumber,
      }));

      try {
        const res = await api.checkSpot(attempt.id, {
          level_number: currentLevelNum,
          line_number: lineNumber,
          spot_id: spotId,
          elapsed_seconds: levelElapsed,
          used_hint_ids: usedHintIds,
        });

        setProximityInfo({
          withinFive: res.within_five_lines,
          distance: res.proximity_lines,
        });

        if (res.notice) {
          setNotice({ type: res.notice_type || 'info', text: res.notice });
        }

        if (res.within_five_lines && res.offered_hint) {
          const offerKey = `${currentLevelNum}-${res.offered_hint.id}`;
          if (!declinedOfferKeys.includes(offerKey)) {
            setPendingHintOffer(res.offered_hint);
          }
        } else {
          setPendingHintOffer(null);
        }
      } catch (err) {
        setNotice({ type: 'error', text: err.message });
      }
    },
    [attempt, currentLevelNum, levelElapsed, usedHintIds, declinedOfferKeys]
  );

  const handleAcceptHint = async (hintOffer) => {
    if (!attempt || !hintOffer) return;
    try {
      const res = await api.requestHint(attempt.id, {
        hint_id: hintOffer.id,
        level_number: currentLevelNum,
        used_hint_ids: usedHintIds,
      });
      setRevealedHints((prev) => [...prev, res.hint]);
      setAttempt(res.attempt);
      setPendingHintOffer(null);
      setNotice({
        type: 'warning',
        text: `Hint #${res.hint.hint_number} unlocked (-${res.penalty_applied} pts): "${res.hint.indirect_hint}"`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleDeclineHint = (hintOffer) => {
    if (!hintOffer) return;
    setDeclinedOfferKeys((prev) => [...prev, `${currentLevelNum}-${hintOffer.id}`]);
    setPendingHintOffer(null);
    setNotice({
      type: 'info',
      text: 'Hint declined — no points deducted! Keep scanning around these 5 lines.',
    });
  };

  const handleShoutout = async (e) => {
    e.preventDefault();
    if (!attempt || submittingShout) return;

    if (!selectedBlue) {
      setNotice({
        type: 'error',
        text: 'Before shouting, click a word or hiding spot in the story so it turns BLUE!',
      });
      return;
    }

    if (!selectedBlue.spotId) {
      setNotice({
        type: 'error',
        text: `Wrong spot! "${selectedBlue.label}" (Line ${selectedBlue.lineNumber}) does not conceal a hidden word.`,
      });
      return;
    }

    setSubmittingShout(true);
    try {
      const res = await api.submitShoutout(attempt.id, {
        spot_id: selectedBlue.spotId,
        shouted_word: shoutText,
        level_number: currentLevelNum,
        elapsed_level_seconds: levelElapsed,
        total_elapsed_seconds: totalElapsed,
      });

      if (res.attempt) setAttempt(res.attempt);

      if (res.correct) {
        setShoutText('');
        setSelectedBlue(null);
        setPendingHintOffer(null);

        if (res.completed) {
          setNotice({
            type: 'success',
            text: `${res.message} ALL LEVELS COMPLETED! Final Score: ${res.attempt.total_points} pts.`,
          });
        } else if (res.level_cleared && res.next_level !== currentLevelNum) {
          setNotice({
            type: 'success',
            text: `${res.message} Level ${currentLevelNum} cleared! Advancing to Level ${res.next_level}...`,
          });
          setCurrentLevelNum(res.next_level);
          setLevelElapsed(0);
          setDeclinedOfferKeys([]);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          setNotice({ type: 'success', text: res.message });
        }
      } else {
        setNotice({ type: 'error', text: res.message });
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setSubmittingShout(false);
    }
  };

  // Lobby View before starting
  if (!attempt || !roomDetail) {
    return (
      <div style={{ maxWidth: '780px', margin: '0 auto', display: 'grid', gap: '1.25rem' }}>
        <div className="card">
          <span className="badge badge-blue"><Search size={13} /> Seeker Mode</span>
          <h2 style={{ fontFamily: 'var(--font-serif)', margin: '0.4rem 0 0.25rem' }}>
            Enter the Chronicle Hunt
          </h2>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
            Join a friend’s Room Code or play the featured Grand Meridian Hunt (<code>CHRONO</code>).
            Click spots to turn them blue, accept or decline 5-line proximity hints, and shout found words in the bottom-corner box!
          </p>
        </div>

        {notice && (
          <div className={`notice-board notice-${notice.type}`}>
            <span>{notice.text}</span>
          </div>
        )}

        <form className="card form-grid" onSubmit={handleStartGame}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
            <div className="form-field">
              <label>Your Seeker Name</label>
              <input
                required
                placeholder="e.g., Corinna_Seeker"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Room Code</label>
              <input
                required
                style={{ fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 1.2rem' }}>
            <Search size={17} /> Start Hide &amp; Seek Hunt
          </button>
        </form>

        <div className="card">
          <h4 style={{ margin: '0 0 0.6rem' }}>Available Rooms</h4>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {rooms.map((r) => (
              <div
                key={r.code}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.6rem 0.8rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-warm)',
                  background: r.code === roomCode ? 'var(--accent-blue-soft)' : '#fff',
                }}
              >
                <div>
                  <strong>{r.title}</strong>{' '}
                  <span className="badge" style={{ fontFamily: 'var(--font-mono)' }}>{r.code}</span>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                    Hider: {r.hider_name} · {r.hidden_words_count} hidden words · {r.hints_count} hints
                  </div>
                </div>
                <button type="button" className="btn" onClick={() => setRoomCode(r.code)}>
                  Select
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Active Game Data
  const levelHiddenWords = (roomDetail.hidden_words || []).filter(
    (hw) => hw.level_number === currentLevelNum
  );
  const foundMap = new Map((attempt.found_words || []).map((fw) => [fw.hidden_word_id, fw]));
  const remainingTime = Math.max(0, timeLimit - levelElapsed);

  // Compute global line offsets per paragraph
  let runningLine = 1;
  const paragraphOffsets = (currentLevel?.story_paragraphs || []).map((p) => {
    const start = runningLine;
    runningLine += (p.lines || []).length;
    return start;
  });

  // Lookup spots by (lineNumber, positionIndex, hidingType)
  const spotsOnLine = (lineNum) => levelHiddenWords.filter((hw) => hw.line_number === lineNum);

  return (
    <div ref={storyContainerRef}>
      {/* Responsive Level HUD */}
      <div className="seeker-hud">
        <div>
          <div className="hud-item-label">Level &amp; Difficulty</div>
          <div className="hud-item-value">
            Lv {currentLevelNum}/4 · {currentLevel?.difficulty}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#d6d3d1' }}>{currentLevel?.title}</div>
        </div>

        <div>
          <div className="hud-item-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} /> Timer &amp; Quarter Scoring
          </div>
          <div className="hud-item-value" style={{ color: remainingTime <= 20 ? '#fca5a5' : '#fbbf24' }}>
            {remainingTime > 0 ? `${remainingTime}s left` : `Overtime (+${levelElapsed - timeLimit}s)`}
          </div>
          <div className="quarter-bar">
            {[1, 2, 3, 4].map((q) => (
              <div
                key={q}
                className={`quarter-seg ${currentQuarter === q ? 'active' : currentQuarter > q ? 'passed' : ''}`}
              >
                Q{q}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="hud-item-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Compass size={12} /> Your Position
          </div>
          <div className="hud-item-value">
            Para {playerPosition.paragraph} · Line {playerPosition.line}
          </div>
          <div style={{ fontSize: '0.74rem', color: proximityInfo.withinFive ? '#93c5fd' : '#d6d3d1' }}>
            Scroll {playerPosition.scrollPct}% ·{' '}
            {proximityInfo.distance === null
              ? 'Scanning...'
              : proximityInfo.withinFive
              ? `Near! (within ${proximityInfo.distance} lines)`
              : `Signal: ${proximityInfo.distance} lines away`}
          </div>
        </div>

        <div>
          <div className="hud-item-label">Score &amp; Progress</div>
          <div className="hud-item-value">{attempt.total_points} pts</div>
          <div style={{ fontSize: '0.74rem', color: '#d6d3d1' }}>
            Found: {(attempt.found_words || []).length}/{(roomDetail.hidden_words || []).length} · Hints: {attempt.hints_used}/10
          </div>
        </div>
      </div>

      {/* Completed Banner */}
      {attempt.completed && (
        <div className="notice-board notice-success">
          <div>
            <strong style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Trophy size={19} /> Chronicle Hunt Complete, {attempt.player_name}!
            </strong>
            <div style={{ fontSize: '0.88rem', marginTop: '0.2rem' }}>
              Final Score: <strong>{attempt.total_points} pts</strong> · Total Time: <strong>{attempt.total_time_seconds}s</strong> · Hints Used: <strong>{attempt.hints_used}</strong>
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={onGoLeaderboard}>
            <Trophy size={15} /> View Leaderboard
          </button>
        </div>
      )}

      {/* Opening Clue Card (does NOT reveal location) */}
      <div className="card" style={{ marginBottom: '1rem', borderLeft: '4px solid var(--accent-amber)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Sparkles size={16} color="#b45309" /> Level {currentLevelNum} Opening Clues (What to Find, Not Where)
          </h4>
          <span className="badge badge-amber">
            {levelHiddenWords.filter((hw) => foundMap.has(hw.id)).length} / {levelHiddenWords.length} Found Here
          </span>
        </div>
        <div style={{ display: 'grid', gap: '0.45rem', marginTop: '0.6rem' }}>
          {levelHiddenWords.map((hw, idx) => {
            const found = foundMap.get(hw.id);
            return (
              <div
                key={hw.id}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: '8px',
                  background: found ? 'var(--accent-green-soft)' : 'var(--bg-muted)',
                  fontSize: '0.88rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span>
                  <strong>Target #{idx + 1}:</strong> {hw.opening_clue}{' '}
                  <span style={{ color: 'var(--ink-secondary)', fontSize: '0.78rem' }}>
                    ({hw.word_length} letters)
                  </span>
                </span>
                {found && (
                  <span className="badge badge-green">
                    <CheckCircle2 size={13} /> Found: {found.word} (+{found.points_earned} pts)
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Notice Board & Alerts */}
      {notice && (
        <div className={`notice-board notice-${notice.type}`}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            <Bell size={17} /> {notice.text}
          </span>
        </div>
      )}

      {/* Within-5-Lines Proximity Hint Offer (User Choice) */}
      {pendingHintOffer && (
        <div className="notice-board notice-warning">
          <div>
            <strong style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <HelpCircle size={17} /> Proximity Alert: You are within 5 lines of a hidden word!
            </strong>
            <div style={{ fontSize: '0.84rem', marginTop: '0.15rem' }}>
              Would you like Indirect Hint #{pendingHintOffer.hint_number}? (Deducts a small portion: -{pendingHintOffer.penalty_points} pts)
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn btn-primary" onClick={() => handleAcceptHint(pendingHintOffer)}>
              Yes, Reveal Hint (-{pendingHintOffer.penalty_points} pts)
            </button>
            <button type="button" className="btn" onClick={() => handleDeclineHint(pendingHintOffer)}>
              No Thanks
            </button>
          </div>
        </div>
      )}

      {/* Time-Quarter Passing Hint Offer */}
      {!pendingHintOffer && quarterHintOffer && (
        <div className="notice-board notice-info">
          <div>
            <strong>Quarter {currentQuarter} Discovery Available:</strong> An indirect hint (#{quarterHintOffer.hint_number}) has unlocked over time.
          </div>
          <button type="button" className="btn btn-blue" onClick={() => handleAcceptHint(quarterHintOffer)}>
            Use Quarter Hint (-{quarterHintOffer.penalty_points} pts)
          </button>
        </div>
      )}

      {/* Unlocked Hints Shelf */}
      {revealedHints.length > 0 && (
        <div className="card" style={{ marginBottom: '1rem', background: '#fffbeb' }}>
          <h4 style={{ margin: '0 0 0.4rem' }}>Unlocked Indirect Hints ({revealedHints.length})</h4>
          <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.86rem' }}>
            {revealedHints.map((h) => (
              <li key={h.id}>
                <strong>Hint #{h.hint_number} (Lv {h.level_number}):</strong> {h.indirect_hint}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Interactive Story Paragraphs & Typewriter Keyboard Art */}
      {(currentLevel?.story_paragraphs || []).map((para, pIdx) => {
        const startLine = paragraphOffsets[pIdx] || 1;
        const marginSpot = levelHiddenWords.find(
          (hw) => hw.hiding_type === 'margin_fold' && hw.paragraph_index === pIdx
        );
        const marginFound = marginSpot ? foundMap.get(marginSpot.id) : null;
        const marginKey = `fold-${pIdx}`;

        return (
          <section key={para.id || pIdx} className="story-section">
            <div className="story-section-header">
              <h3>{para.heading}</h3>
              <button
                type="button"
                className={`margin-fold-btn ${
                  marginFound
                    ? 'fold-found-green'
                    : selectedBlue?.key === marginKey
                    ? 'fold-selected-blue'
                    : ''
                }`}
                onClick={() =>
                  handleSelectSpot({
                    key: marginKey,
                    label: marginFound ? marginFound.word : `Archival Margin Fold (Para ${pIdx + 1})`,
                    lineNumber: marginSpot ? marginSpot.line_number : startLine,
                    paragraphIndex: pIdx,
                    spotId: marginSpot && !marginFound ? marginSpot.id : null,
                  })
                }
              >
                <MapPin size={12} />
                {marginFound ? `Found: ${marginFound.word}` : `Margin Fold · P${pIdx + 1}`}
              </button>
            </div>

            <div className="story-and-art">
              <div className="story-prose">
                {(para.lines || []).map((lineText, localIdx) => {
                  const globalLine = startLine + localIdx;
                  const lineWords = lineText.split(' ');
                  const lineSpots = spotsOnLine(globalLine);
                  const betweenSpot = lineSpots.find((s) => s.hiding_type === 'between_lines');
                  const betweenFound = betweenSpot ? foundMap.get(betweenSpot.id) : null;
                  const gapKey = `gap-${globalLine}`;

                  return (
                    <React.Fragment key={globalLine}>
                      <div
                        className={`story-line-row ${playerPosition.line === globalLine ? 'line-active' : ''}`}
                      >
                        <span className="line-num">L{globalLine}</span>
                        <span className="line-words">
                          {lineWords.map((tok, wIdx) => {
                            // Check if a word is hidden under_word or on_top_word at this position
                            const underSpot = lineSpots.find(
                              (s) => s.hiding_type === 'under_word' && s.position_index === wIdx
                            );
                            const onTopSpot = lineSpots.find(
                              (s) => s.hiding_type === 'on_top_word' && s.position_index === wIdx
                            );
                            const activeSpot = underSpot || onTopSpot;
                            const foundObj = activeSpot ? foundMap.get(activeSpot.id) : null;
                            const wordKey = `w-${globalLine}-${wIdx}`;

                            // IMPORTANT: If under_word, ONLY show the top cover_word (not the hidden word!)
                            const visibleText = underSpot
                              ? foundObj
                                ? `${underSpot.cover_word} [${foundObj.word}]`
                                : underSpot.cover_word || tok
                              : tok;

                            return (
                              <span
                                key={wordKey}
                                className={`word-token ${
                                  underSpot && !foundObj ? 'word-under-cover' : ''
                                } ${onTopSpot && !foundObj ? 'word-on-top' : ''} ${
                                  foundObj ? 'word-found-green' : ''
                                } ${selectedBlue?.key === wordKey ? 'word-selected-blue' : ''}`}
                                onClick={() =>
                                  handleSelectSpot({
                                    key: wordKey,
                                    label: visibleText,
                                    lineNumber: globalLine,
                                    paragraphIndex: pIdx,
                                    spotId: activeSpot && !foundObj ? activeSpot.id : null,
                                  })
                                }
                              >
                                {visibleText}
                              </span>
                            );
                          })}
                        </span>
                      </div>

                      {/* Between-lines hiding strip */}
                      <div
                        className={`between-lines-gap ${betweenSpot ? 'has-secret' : ''} ${
                          betweenFound
                            ? 'gap-found-green'
                            : selectedBlue?.key === gapKey
                            ? 'gap-selected-blue'
                            : ''
                        }`}
                        onClick={() =>
                          handleSelectSpot({
                            key: gapKey,
                            label: betweenFound
                              ? betweenFound.word
                              : `Between-lines gap (after L${globalLine})`,
                            lineNumber: globalLine,
                            paragraphIndex: pIdx,
                            spotId: betweenSpot && !betweenFound ? betweenSpot.id : null,
                          })
                        }
                      >
                        {betweenFound
                          ? `Discovered between lines: ${betweenFound.word}`
                          : selectedBlue?.key === gapKey
                          ? `Selected BLUE gap after Line ${globalLine}`
                          : '··· inspect space between lines ···'}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>

              {para.asciiArt && (
                <div className="ascii-plate">
                  <div className="ascii-plate-title">{para.asciiArt.title}</div>
                  <div className="ascii-art-lines">
                    {(para.asciiArt.artLines || []).map((artLine, artIdx) => {
                      const artSpot = levelHiddenWords.find(
                        (hw) =>
                          hw.hiding_type === 'inside_ascii_art' &&
                          hw.paragraph_index === pIdx &&
                          hw.position_index === artIdx
                      );
                      const artFound = artSpot ? foundMap.get(artSpot.id) : null;
                      const artKey = `art-${pIdx}-${artIdx}`;
                      const fallbackLine = startLine + Math.min(artIdx, (para.lines || []).length - 1);

                      return (
                        <div
                          key={artKey}
                          className={`ascii-art-line ${
                            artFound
                              ? 'art-found-green'
                              : selectedBlue?.key === artKey
                              ? 'art-selected-blue'
                              : ''
                          }`}
                          onClick={() =>
                            handleSelectSpot({
                              key: artKey,
                              label: artFound
                                ? artFound.word
                                : `Keyboard Art Line ${artIdx + 1}: "${artLine.trim()}"`,
                              lineNumber: artSpot ? artSpot.line_number : fallbackLine,
                              paragraphIndex: pIdx,
                              spotId: artSpot && !artFound ? artSpot.id : null,
                            })
                          }
                        >
                          {artLine}
                          {artFound ? `  [${artFound.word} FOUND]` : ''}
                        </div>
                      );
                    })}
                  </div>
                  <div className="ascii-plate-caption">{para.asciiArt.caption}</div>
                </div>
              )}
            </div>
          </section>
        );
      })}

      {/* Bottom-Corner Shoutout Box */}
      <form className="shoutout-box" onSubmit={handleShoutout}>
        <h4>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Megaphone size={16} color="#60a5fa" /> Shoutout Box
          </span>
          <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>
            {selectedBlue ? `BLUE: Line ${selectedBlue.lineNumber}` : 'Click a spot first'}
          </span>
        </h4>

        <div style={{ fontSize: '0.76rem', color: '#d6d3d1', minHeight: '1.2rem' }}>
          {selectedBlue
            ? `Selected: ${selectedBlue.label}`
            : 'Click any word, line gap, fold, or typewriter art to turn it BLUE first.'}
        </div>

        <div className="shoutout-input-row">
          <input
            className="shoutout-input"
            placeholder="Shout hidden word..."
            value={shoutText}
            onChange={(e) => setShoutText(e.target.value)}
            disabled={attempt.completed}
          />
          <button
            type="submit"
            className="btn btn-blue"
            disabled={submittingShout || attempt.completed}
          >
            SHOUT!
          </button>
        </div>
      </form>
    </div>
  );
}
