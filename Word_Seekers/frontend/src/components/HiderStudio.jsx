import React, { useState, useEffect, useCallback } from 'react';
import { EyeOff, Plus, Trash2, Copy, Check, AlertCircle, Sparkles, MapPin, Play } from 'lucide-react';
import { api } from '../api';

const HIDING_TYPES = [
  { value: 'under_word', label: 'Under Another Word (Top word shows; hidden word invisible)' },
  { value: 'between_lines', label: 'Between Lines (Hidden inside inter-line whitespace)' },
  { value: 'on_top_word', label: 'On Top of Same Word (Layered directly over same word)' },
  { value: 'inside_ascii_art', label: 'Inside Keyboard Art (Woven inside typewriter art lines)' },
  { value: 'margin_fold', label: 'Archival Margin Fold (Tucked inside an edge fold tab)' },
];

export default function HiderStudio({ levels, activeRoomCode, onRoomCreated, onLaunchSeeker }) {
  const [rooms, setRooms] = useState([]);
  const [roomCode, setRoomCode] = useState(activeRoomCode || '');
  const [roomData, setRoomData] = useState(null);
  const [hiddenWords, setHiddenWords] = useState([]);
  const [hints, setHints] = useState([]);

  // Create room form
  const [newTitle, setNewTitle] = useState('');
  const [newHiderName, setNewHiderName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');

  // Hider level & placement state
  const [selectedLevelNum, setSelectedLevelNum] = useState(1);
  const [wordInput, setWordInput] = useState('');
  const [wordCheck, setWordCheck] = useState(null);
  const [hidingType, setHidingType] = useState('under_word');
  const [paragraphIndex, setParagraphIndex] = useState(0);
  const [lineNumber, setLineNumber] = useState(1);
  const [positionIndex, setPositionIndex] = useState(0);
  const [coverWord, setCoverWord] = useState('');
  const [openingClue, setOpeningClue] = useState('');

  // Hint form
  const [hintWordId, setHintWordId] = useState('');
  const [hintLineNum, setHintLineNum] = useState(1);
  const [hintParaIdx, setHintParaIdx] = useState(0);
  const [hintQuarter, setHintQuarter] = useState(1);
  const [hintText, setHintText] = useState('');

  const [statusMsg, setStatusMsg] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadRooms = useCallback(async () => {
    try {
      const list = await api.getRooms();
      setRooms(list);
    } catch (e) {
      setStatusMsg({ type: 'error', text: e.message });
    }
  }, []);

  const loadRoomDetail = useCallback(async (code) => {
    if (!code) return;
    try {
      const detail = await api.getRoomDetail(code, 'hider');
      setRoomCode(detail.room.code);
      setRoomData(detail.room);
      setHiddenWords(detail.hidden_words || []);
      setHints(detail.hints || []);
      if (onRoomCreated) onRoomCreated(detail.room.code);
    } catch (e) {
      setStatusMsg({ type: 'error', text: e.message });
    }
  }, [onRoomCreated]);

  useEffect(() => {
    loadRooms();
    if (activeRoomCode) {
      loadRoomDetail(activeRoomCode);
    }
  }, [activeRoomCode, loadRooms, loadRoomDetail]);

  const activeLevel = levels.find((l) => l.level_number === selectedLevelNum) || levels[0];

  // Helper to compute global line numbers per paragraph
  const getParagraphLineOffsets = (lvl) => {
    if (!lvl) return [];
    let running = 1;
    return (lvl.story_paragraphs || []).map((p) => {
      const start = running;
      running += (p.lines || []).length;
      return start;
    });
  };

  const lineOffsets = getParagraphLineOffsets(activeLevel);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      const created = await api.createRoom({
        title: newTitle,
        hider_name: newHiderName,
        description: newDesc,
      });
      setStatusMsg({ type: 'success', text: `Room '${created.title}' created! Share code: ${created.code}` });
      setNewTitle('');
      setNewHiderName('');
      setNewDesc('');
      await loadRooms();
      await loadRoomDetail(created.code);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleValidateWord = async (val) => {
    setWordInput(val);
    if (!val.trim()) {
      setWordCheck(null);
      return;
    }
    try {
      const res = await api.validateWord(val, selectedLevelNum);
      setWordCheck(res);
    } catch {
      setWordCheck(null);
    }
  };

  const handleAddHiddenWord = async (e) => {
    e.preventDefault();
    if (!roomData) return;
    try {
      const created = await api.addHiddenWord(roomData.code, {
        level_number: selectedLevelNum,
        word: wordInput,
        hiding_type: hidingType,
        paragraph_index: paragraphIndex,
        line_number: lineNumber,
        position_index: positionIndex,
        cover_word: coverWord,
        opening_clue: openingClue,
      });
      setStatusMsg({
        type: 'success',
        text: `Hidden '${created.word}' in Level ${selectedLevelNum} (${created.hiding_type}) at Line ${created.line_number}!`,
      });
      setWordInput('');
      setWordCheck(null);
      setCoverWord('');
      setOpeningClue('');
      await loadRoomDetail(roomData.code);
      await loadRooms();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleDeleteHiddenWord = async (id) => {
    if (!roomData) return;
    try {
      await api.deleteHiddenWord(roomData.code, id);
      await loadRoomDetail(roomData.code);
      await loadRooms();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleAddHint = async (e) => {
    e.preventDefault();
    if (!roomData) return;
    try {
      const created = await api.addHintSpot(roomData.code, {
        level_number: selectedLevelNum,
        hidden_word_id: hintWordId || null,
        paragraph_index: hintParaIdx,
        line_number: hintLineNum,
        indirect_hint: hintText,
        unlock_quarter: hintQuarter,
      });
      setStatusMsg({
        type: 'success',
        text: `Hint #${created.hint_number}/10 placed near Line ${created.line_number} (Level ${selectedLevelNum}).`,
      });
      setHintText('');
      await loadRoomDetail(roomData.code);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleDeleteHint = async (id) => {
    if (!roomData) return;
    try {
      await api.deleteHintSpot(roomData.code, id);
      await loadRoomDetail(roomData.code);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const copyCode = () => {
    if (!roomData) return;
    navigator.clipboard?.writeText(roomData.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <span className="badge badge-amber"><EyeOff size={13} /> Hider Studio</span>
          <h2 style={{ fontFamily: 'var(--font-serif)', margin: '0.35rem 0 0.2rem' }}>
            Hide Named Story Words &amp; Place Up to 10 Indirect Hints
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
            Create a room for your friends, hide single named characters or objects using 5 clever methods, and leave up to 10 hints.
          </p>
        </div>

        {roomData && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div className="badge badge-blue" style={{ fontSize: '0.88rem', padding: '0.4rem 0.85rem' }}>
              Room Code: <strong style={{ fontFamily: 'var(--font-mono)' }}>{roomData.code}</strong>
            </div>
            <button type="button" className="btn" onClick={copyCode}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Copied' : 'Copy Code'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onLaunchSeeker(roomData.code)}
              disabled={hiddenWords.length === 0}
            >
              <Play size={15} /> Play Room as Seeker
            </button>
          </div>
        )}
      </div>

      {statusMsg && (
        <div className={`notice-board notice-${statusMsg.type}`}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            <AlertCircle size={17} /> {statusMsg.text}
          </span>
          <button type="button" className="btn" onClick={() => setStatusMsg(null)}>Dismiss</button>
        </div>
      )}

      {/* Room Create or Load */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        <form className="card form-grid" onSubmit={handleCreateRoom}>
          <h3 style={{ margin: 0 }}>Create New Friend Room</h3>
          <div className="form-field">
            <label>Room Title</label>
            <input
              required
              placeholder="e.g., Midnight Lantern Hunt"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label>Your Hider Name</label>
            <input
              required
              placeholder="e.g., Bramwell_Hider"
              value={newHiderName}
              onChange={(e) => setNewHiderName(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label>Short Description (Optional)</label>
            <input
              placeholder="Tricky hiding spots across Chapters 1-4..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus size={16} /> Create Room &amp; Start Hiding
          </button>
        </form>

        <div className="card form-grid">
          <h3 style={{ margin: 0 }}>Open Existing Room</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              style={{ flex: 1, padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-warm)' }}
              placeholder="Enter Room Code (e.g. CHRONO)"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            />
            <button type="button" className="btn btn-blue" onClick={() => loadRoomDetail(joinCodeInput)}>
              Load
            </button>
          </div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>Available Rooms:</div>
          <div style={{ display: 'grid', gap: '0.45rem', maxHeight: '165px', overflowY: 'auto' }}>
            {rooms.map((r) => (
              <div
                key={r.code}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.45rem 0.65rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-warm)',
                  background: r.code === roomCode ? 'var(--accent-amber-soft)' : '#fff',
                }}
              >
                <div>
                  <strong>{r.title}</strong>{' '}
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>({r.code})</span>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
                    by {r.hider_name} · {r.hidden_words_count} words · {r.hints_count}/10 hints
                  </div>
                </div>
                <button type="button" className="btn" onClick={() => loadRoomDetail(r.code)}>
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {roomData && activeLevel && (
        <>
          {/* Level Selector */}
          <div className="level-pills">
            {levels.map((lvl) => (
              <button
                key={lvl.level_number}
                type="button"
                className={`level-pill ${lvl.level_number === selectedLevelNum ? 'active' : ''}`}
                onClick={() => {
                  setSelectedLevelNum(lvl.level_number);
                  setParagraphIndex(0);
                  setLineNumber(1);
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                  LEVEL {lvl.level_number} · {lvl.difficulty.toUpperCase()}
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{lvl.title}</div>
                <div style={{ fontSize: '0.72rem', color: '#57534e' }}>
                  {lvl.named_characters_count} chars · {hiddenWords.filter((hw) => hw.level_number === lvl.level_number).length} hidden
                </div>
              </button>
            ))}
          </div>

          <div className="encyclopedia-grid">
            {/* Left: Interactive Story & Click-to-Target Canvas */}
            <div>
              <div className="card" style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <h3 style={{ margin: 0 }}>Click Any Word, Line Gap, or Typewriter Art Line to Target Slot</h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                      Selected Anchor: <strong>Paragraph {paragraphIndex + 1} · Line {lineNumber} · Word #{positionIndex + 1}</strong>
                      {coverWord ? ` · Cover: "${coverWord}"` : ''}
                    </div>
                  </div>
                  <span className="badge badge-blue"><MapPin size={13} /> Line {lineNumber}</span>
                </div>
              </div>

              {(activeLevel.story_paragraphs || []).map((para, pIdx) => {
                const startLine = lineOffsets[pIdx] || 1;
                return (
                  <div key={para.id || pIdx} className="story-section">
                    <div className="story-section-header">
                      <h3>{para.heading}</h3>
                      <button
                        type="button"
                        className="margin-fold-btn"
                        onClick={() => {
                          setHidingType('margin_fold');
                          setParagraphIndex(pIdx);
                          setLineNumber(startLine);
                          setCoverWord('Fold');
                          setPositionIndex(0);
                        }}
                      >
                        Target Margin Fold (Para {pIdx + 1})
                      </button>
                    </div>

                    <div className="story-and-art">
                      <div className="story-prose">
                        {(para.lines || []).map((lineText, localIdx) => {
                          const globalLine = startLine + localIdx;
                          const words = lineText.split(' ');
                          return (
                            <React.Fragment key={globalLine}>
                              <div className={`story-line-row ${lineNumber === globalLine ? 'line-active' : ''}`}>
                                <span className="line-num">L{globalLine}</span>
                                <span className="line-words">
                                  {words.map((tok, wIdx) => {
                                    const cleanTok = tok.replace(/[^A-Za-z]/g, '');
                                    const isTargeted =
                                      lineNumber === globalLine && positionIndex === wIdx && hidingType !== 'between_lines';
                                    return (
                                      <span
                                        key={wIdx}
                                        className={`word-token ${isTargeted ? 'word-selected-blue' : ''}`}
                                        onClick={() => {
                                          setParagraphIndex(pIdx);
                                          setLineNumber(globalLine);
                                          setPositionIndex(wIdx);
                                          setCoverWord(cleanTok || tok);
                                          setHintParaIdx(pIdx);
                                          setHintLineNum(globalLine);
                                        }}
                                      >
                                        {tok}
                                      </span>
                                    );
                                  })}
                                </span>
                              </div>

                              <div
                                className={`between-lines-gap ${
                                  hidingType === 'between_lines' && lineNumber === globalLine ? 'gap-selected-blue' : ''
                                }`}
                                onClick={() => {
                                  setHidingType('between_lines');
                                  setParagraphIndex(pIdx);
                                  setLineNumber(globalLine);
                                  setPositionIndex(0);
                                  setCoverWord('');
                                  setHintParaIdx(pIdx);
                                  setHintLineNum(globalLine);
                                }}
                              >
                                + Hide between lines after L{globalLine}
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
                              const artGlobalLine = startLine + Math.min(artIdx, (para.lines || []).length - 1);
                              const isArtTargeted =
                                hidingType === 'inside_ascii_art' &&
                                paragraphIndex === pIdx &&
                                positionIndex === artIdx;
                              return (
                                <div
                                  key={artIdx}
                                  className={`ascii-art-line ${isArtTargeted ? 'art-selected-blue' : ''}`}
                                  onClick={() => {
                                    setHidingType('inside_ascii_art');
                                    setParagraphIndex(pIdx);
                                    setLineNumber(artGlobalLine);
                                    setPositionIndex(artIdx);
                                    setCoverWord(artLine.trim().slice(0, 24) || 'ART');
                                    setHintParaIdx(pIdx);
                                    setHintLineNum(artGlobalLine);
                                  }}
                                >
                                  {artLine}
                                </div>
                              );
                            })}
                          </div>
                          <div className="ascii-plate-caption">Click any keyboard-art line to hide a word inside it.</div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Word Placer + 10-Hint Placer */}
            <aside style={{ display: 'grid', gap: '1rem' }}>
              <form className="card form-grid" onSubmit={handleAddHiddenWord}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Sparkles size={17} /> Hide a Named Word
                </h3>

                <div className="form-field">
                  <label>Quick-Pick Valid Story Named Thing (1 Whole Word)</label>
                  <div className="NamedChipGrid" style={{ maxHeight: '130px', overflowY: 'auto' }}>
                    {(activeLevel.named_things || []).map((t) => (
                      <button
                        key={t.word}
                        type="button"
                        className={`named-chip ${wordInput.toLowerCase() === t.word.toLowerCase() ? 'selected' : ''}`}
                        onClick={() => handleValidateWord(t.word)}
                        title={`${t.category}: ${t.description}`}
                      >
                        {t.word}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-field">
                  <label>Or Type Named Word (Grammar/Pronouns Blocked)</label>
                  <input
                    required
                    value={wordInput}
                    onChange={(e) => handleValidateWord(e.target.value)}
                    placeholder="e.g., Alaric, Sunstone..."
                  />
                  {wordCheck && (
                    <div
                      style={{
                        fontSize: '0.78rem',
                        marginTop: '0.25rem',
                        color: wordCheck.valid ? 'var(--accent-green)' : 'var(--accent-red)',
                        fontWeight: 600,
                      }}
                    >
                      {wordCheck.valid ? `Valid named word: ${wordCheck.result}` : wordCheck.result}
                    </div>
                  )}
                </div>

                <div className="form-field">
                  <label>Hiding Method</label>
                  <select value={hidingType} onChange={(e) => setHidingType(e.target.value)}>
                    {HIDING_TYPES.map((ht) => (
                      <option key={ht.value} value={ht.value}>{ht.label}</option>
                    ))}
                  </select>
                </div>

                {(hidingType === 'under_word' || hidingType === 'on_top_word' || hidingType === 'inside_ascii_art') && (
                  <div className="form-field">
                    <label>
                      {hidingType === 'under_word'
                        ? 'Visible Cover Word (sits on top; hidden word invisible)'
                        : hidingType === 'on_top_word'
                        ? 'Target Matching Word on Top'
                        : 'Keyboard Art Line Anchor'}
                    </label>
                    <input
                      value={coverWord}
                      onChange={(e) => setCoverWord(e.target.value)}
                      placeholder="Click a word in the story or type cover word..."
                    />
                  </div>
                )}

                <div className="form-field">
                  <label>Opening Clue (Shown at start of level — do NOT reveal location)</label>
                  <textarea
                    required
                    rows={2}
                    value={openingClue}
                    onChange={(e) => setOpeningClue(e.target.value)}
                    placeholder="e.g., A valley mineral that burns cleanly without soot."
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={wordCheck && !wordCheck.valid}>
                  <Plus size={16} /> Hide Word at Line {lineNumber}
                </button>
              </form>

              {/* Current Hidden Words in Room */}
              <div className="card">
                <h4 style={{ margin: '0 0 0.6rem' }}>Hidden Words in {roomData.code} ({hiddenWords.length})</h4>
                <div style={{ display: 'grid', gap: '0.45rem', maxHeight: '200px', overflowY: 'auto' }}>
                  {hiddenWords.length === 0 && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                      No words hidden yet. Click a word in the story and hide one above!
                    </div>
                  )}
                  {hiddenWords.map((hw) => (
                    <div
                      key={hw.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.45rem 0.6rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-warm)',
                        fontSize: '0.8rem',
                      }}
                    >
                      <div>
                        <strong>{hw.word}</strong>{' '}
                        <span className="badge">Lv {hw.level_number} · L{hw.line_number}</span>
                        <div style={{ color: 'var(--ink-secondary)', fontSize: '0.73rem' }}>
                          {hw.hiding_type}{hw.cover_word ? ` (top: "${hw.cover_word}")` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ padding: '0.3rem 0.45rem' }}
                        onClick={() => handleDeleteHiddenWord(hw.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hint Placer (Up to 10 Places) */}
              <form className="card form-grid" onSubmit={handleAddHint}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0 }}>Place Indirect Hints</h4>
                  <span className={`badge ${hints.length >= 10 ? 'badge-red' : 'badge-amber'}`}>
                    {hints.length} / 10 Hints
                  </span>
                </div>

                <div className="form-field">
                  <label>Link to Hidden Word (Optional)</label>
                  <select value={hintWordId} onChange={(e) => setHintWordId(e.target.value)}>
                    <option value="">General Level {selectedLevelNum} Hint</option>
                    {hiddenWords
                      .filter((hw) => hw.level_number === selectedLevelNum)
                      .map((hw) => (
                        <option key={hw.id} value={hw.id}>
                          {hw.word} (Line {hw.line_number})
                        </option>
                      ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div className="form-field">
                    <label>Line Position</label>
                    <input
                      type="number"
                      min={1}
                      value={hintLineNum}
                      onChange={(e) => setHintLineNum(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-field">
                    <label>Time Quarter</label>
                    <select value={hintQuarter} onChange={(e) => setHintQuarter(Number(e.target.value))}>
                      <option value={1}>Q1 (Early)</option>
                      <option value={2}>Q2 (Mid)</option>
                      <option value={3}>Q3 (Late)</option>
                      <option value={4}>Q4 (Final)</option>
                    </select>
                  </div>
                </div>

                <div className="form-field">
                  <label>Indirect Hint Text</label>
                  <textarea
                    required
                    rows={2}
                    value={hintText}
                    onChange={(e) => setHintText(e.target.value)}
                    placeholder="e.g., Listen near the cedar workshop scales before dusk..."
                  />
                </div>

                <button type="submit" className="btn btn-blue" disabled={hints.length >= 10}>
                  <Plus size={15} /> Add Hint ({hints.length}/10)
                </button>

                {hints.length > 0 && (
                  <div style={{ display: 'grid', gap: '0.4rem', maxHeight: '150px', overflowY: 'auto' }}>
                    {hints.map((h) => (
                      <div
                        key={h.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.35rem 0.55rem',
                          background: 'var(--bg-muted)',
                          borderRadius: '6px',
                          fontSize: '0.76rem',
                        }}
                      >
                        <span>
                          <strong>#{h.hint_number}</strong> (Lv{h.level_number}·L{h.line_number}·Q{h.unlock_quarter}): {h.indirect_hint}
                        </span>
                        <button
                          type="button"
                          className="btn btn-danger"
                          style={{ padding: '0.2rem 0.4rem' }}
                          onClick={() => handleDeleteHint(h.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
