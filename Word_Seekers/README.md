# The Meridian Chronicle — Word Hide & Seek

An informative knowledge-atlas website with a built-in multiplayer **Hide & Seek** game built using **React.js (JavaScript + Vite)** and **Python + Django + Django REST Framework**.

## Features Implemented
- **Informative Encyclopedia Mode (`Chronicle Atlas`)**: 4 progressive story volumes (*Oakhaven*, *Solis*, *Veyra*, *Astralon*) paired with typewriter/keyboard-art illustrations (`Plate I-A` through `Plate IV-C`) and named-entity directories.
- **>1.5× Named Character Scaling Across Levels**:
  - Level 1 (*Novice*): **6** named characters (9 named things)
  - Level 2 (*Adept*): **10** named characters (15 named things) — `1.67x`
  - Level 3 (*Scholar*): **16** named characters (23 named things) — `1.60x`
  - Level 4 (*Archivist*): **25** named characters (35 named things) — `1.56x`
- **Single Whole Named Word Rule**: Backend & frontend validation strictly rejects multi-word strings, grammar words, and pronouns.
- **Hider Studio (`Hider Studio`)**:
  - Create shareable rooms (e.g. `CHRONO`) and hide words using 5 methods:
    1. `under_word` — Buried under another visible cover word (top word shows; hidden word invisible)
    2. `between_lines` — Tucked inside inter-line spacing gaps
    3. `on_top_word` — Layered on top of the matching word
    4. `inside_ascii_art` — Woven into typewriter keyboard-art plates
    5. `margin_fold` — Hidden in an archival margin fold tab
  - Place **up to 10 indirect hints** per room with line positions and quarter unlocks.
- **Seeker Gameplay (`Seeker Hunt`)**:
  - Responsive level countdown timer, **Quarter-Time Bonus Bar (`Q1–Q4`)**, and live **Player Position** (`Paragraph`, `Line`, `Scroll %`).
  - Opening clue at the start of every level (describes *what*, never *where*).
  - Click any word/spot to turn it **BLUE** before shouting; live **Notice Board** alerts right/wrong/warm/cold status.
  - **Within-5-Lines Proximity Hint Offer**: Gives the seeker a choice to accept (small point deduction) or decline an indirect hint.
  - Fixed **Bottom-Corner Shoutout Box** to shout the discovered word out loud.
- **Leaderboard Page (`Leaderboard`)**: Displays overall players' points, time taken, found words, hints used, role, and room.

## Running Locally

### 1. Start Django + DRF Backend
```powershell
backend\.venv\Scripts\python.exe backend\manage.py runserver 8000
```

### 2. Start React Frontend (in a second terminal)
```powershell
cd frontend
npm.cmd run dev
```

Or run `.\start_dev.ps1` from the project root to start both servers.
