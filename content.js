/**
 * Yasin Emrah Yağız — Çatalovski Satranç Eklentisi (Content Script)
 * Hem Lichess.org hem Chess.com üzerinde:
 *  - Aktif tahtayı (<cg-board> / <wc-chess-board> / <chess-board>) ve yönü otomatik algılar
 *  - SAN hamle listesi (chess.js) + DOM taş farkı yedeği ile her hamleyi güvenilir yakalar
 *  - Çatal, şah mat, vezir düşmesi, kale 7./8. yatay (tüpsüz dalarım), terfi, rok,
 *    çifte şah, en passant ve pat anlarında gerçek MP3 klipleri + animasyonlu kart çalar
 */

(() => {
  const IS_CHESS_COM = window.location.hostname.endsWith("chess.com");
  const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

  const EVENT_PRIORITY = {
    checkmate_win: 100,
    checkmate_loss: 100,
    brilliant_sac: 96,
    fork: 90,
    queen_capture: 85,
    queen_blunder: 85,
    heavy_material_down: 82,
    promotion: 78,
    rook_7th_rank: 72,
    passed_pawn_march: 68,
    skewer_hit: 66,
    rook_blunder: 64,
    diagonal_blunder: 62,
    knight_trapped: 58,
    castling: 50,
    opp_castling: 44,
  };

  const DEFAULT_SETTINGS = {
    enabled: true,
    volume: 0.9,
    ttsFallback: false,
    showToast: true,
    onlyMyMoves: false,
    disabledEvents: {},
  };

  let settings = { ...DEFAULT_SETTINGS };
  let customSounds = {};
  let ChessCtor = null;
  let lastProcessedSanKey = "";
  let lastSanCount = -1;
  let lastDomSnapshot = null;
  let lastGameUrl = "";
  let liveChess = null;
  let lastBoardFen = "";
  let toastTimer = null;
  let activeAudio = null;
  let activeAudioPriority = 0;
  let lastTriggerTime = 0;
  let triggeredHeavyDownInGame = false;
  let lastTrappedKnightTime = 0;
  const clipRotationIdx = {};

  // Unlock browser audio on first user interaction
  let sharedAudioCtx = null;
  function unlockAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
      }
      if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
        sharedAudioCtx.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
  }
  window.addEventListener("pointerdown", unlockAudio, { passive: true });
  window.addEventListener("keydown", unlockAudio, { passive: true });

  async function loadChessJs() {
    if (ChessCtor) return ChessCtor;
    try {
      const mod = await import(chrome.runtime.getURL("vendor/chess.js"));
      ChessCtor = mod.Chess;
      return ChessCtor;
    } catch (err) {
      console.warn("[Yasin Emrah] chess.js yüklenemedi:", err);
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // 1. Reliable Audio & Meme Toast Engine
  // ---------------------------------------------------------------------------
  function playChime(type = "hype") {
    try {
      unlockAudio();
      const ctx = sharedAudioCtx;
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes =
        type === "loss"
          ? [320, 260, 190]
          : type === "win"
          ? [523, 659, 784, 1046]
          : [440, 587, 880];

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === "loss" ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(
          Math.max(0.02, 0.18 * settings.volume),
          now + i * 0.08 + 0.02
        );
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.22);
      });
    } catch {
      // ignore
    }
  }

  function speakTurkish(text, rate = 1.12, pitch = 1.08) {
    if (!settings.ttsFallback || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "tr-TR";
      utter.volume = Math.max(0, Math.min(1, settings.volume));
      utter.rate = rate;
      utter.pitch = pitch;
      const voices = window.speechSynthesis.getVoices();
      const trVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("tr"));
      if (trVoice) utter.voice = trVoice;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
    }
  }

  function tryPlayAudioUrl(url, priority) {
    return new Promise((resolve) => {
      try {
        if (activeAudio) {
          activeAudio.pause();
          activeAudio.currentTime = 0;
          activeAudio = null;
          activeAudioPriority = 0;
        }
        const audio = new Audio(url);
        audio.preload = "auto";
        audio.volume = Math.max(0, Math.min(1, settings.volume));
        activeAudio = audio;
        activeAudioPriority = priority;

        audio.onended = () => {
          if (activeAudio === audio) {
            activeAudio = null;
            activeAudioPriority = 0;
          }
        };
        audio.onerror = () => {
          if (activeAudio === audio) {
            activeAudio = null;
            activeAudioPriority = 0;
          }
          resolve(false);
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise
            .then(() => resolve(true))
            .catch(() => {
              if (activeAudio === audio) {
                activeAudio = null;
                activeAudioPriority = 0;
              }
              resolve(false);
            });
        } else {
          resolve(true);
        }
      } catch {
        resolve(false);
      }
    });
  }

  function showToast(ev, lineText) {
    if (!settings.showToast) return;
    let toast = document.getElementById("ye-meme-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ye-meme-toast";
      document.body.appendChild(toast);
    }
    const avatarUrl = chrome.runtime.getURL("icons/icon48.png");
    toast.style.setProperty("--ye-accent", ev.color || "#ef4444");
    toast.innerHTML = `
      <img src="${avatarUrl}" class="ye-toast-avatar" alt="Yasin Emrah" />
      <div class="ye-toast-body">
        <div class="ye-toast-tag">${ev.emoji || "♟️"} SATRANÇ DÜNYAM • ${ev.title}</div>
        <div class="ye-toast-line">${lineText}</div>
      </div>
    `;
    toast.classList.remove("ye-toast-show");
    void toast.offsetWidth;
    toast.classList.add("ye-toast-show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("ye-toast-show");
    }, 4500);
  }

  async function triggerEvent(eventId, isManualTest = false) {
    if (!settings.enabled && !isManualTest) return;
    if (!isManualTest && settings.disabledEvents && settings.disabledEvents[eventId]) return;
    const ev = window.YE_EVENTS_MAP && window.YE_EVENTS_MAP[eventId];
    if (!ev) return;

    const prio = EVENT_PRIORITY[eventId] || 50;
    const now = Date.now();

    // Prevent minor events from cutting off a currently playing major clip (like Çatalovski or Eller Havada!)
    if (!isManualTest) {
      if (now - lastTriggerTime < 900 && prio <= activeAudioPriority) return;
      if (activeAudio && !activeAudio.paused && prio < activeAudioPriority) return;
    }
    lastTriggerTime = now;

    const filesList = Array.isArray(ev.files) && ev.files.length ? ev.files : ev.file ? [ev.file] : [];
    const rotIdx = (clipRotationIdx[eventId] || 0) % Math.max(1, filesList.length);
    clipRotationIdx[eventId] = rotIdx + 1;
    const chosenFile = filesList[rotIdx] || null;
    const line = (ev.lines && ev.lines[rotIdx % ev.lines.length]) || ev.title;
    showToast(ev, line);

    // 1. Custom uploaded audio in chrome.storage.local
    if (customSounds && customSounds[eventId]) {
      const ok = await tryPlayAudioUrl(customSounds[eventId], prio);
      if (ok) return;
    }

    // 2. Bundled sounds/<file> inside extension folder
    if (chosenFile) {
      const ok = await tryPlayAudioUrl(chrome.runtime.getURL(`sounds/${chosenFile}`), prio);
      if (ok) return;
    }

    // 3. Fallback: Web Audio chime + Turkish TTS
    const chimeKind =
      eventId === "checkmate_loss" || eventId === "queen_blunder"
        ? "loss"
        : eventId === "checkmate_win" || eventId === "fork"
        ? "win"
        : "hype";
    playChime(chimeKind);
    speakTurkish(line, ev.ttsRate, ev.ttsPitch);
  }

  // ---------------------------------------------------------------------------
  // 2. Board & Orientation Detection (Lichess + Chess.com)
  // ---------------------------------------------------------------------------
  function isIgnoredPage() {
    const path = window.location.pathname.replace(/\/+$/, "").toLowerCase() || "/";
    if (IS_CHESS_COM) {
      return path === "/" || path === "/home" || /^\/[a-z]{2}(\/home)?$/.test(path);
    }
    return path === "/" || path === "/lobby" || path === "/tv" || path.startsWith("/tv/");
  }

  function findActiveBoard() {
    if (isIgnoredPage()) return null;

    if (IS_CHESS_COM) {
      const candidates = [
        ...document.querySelectorAll("wc-chess-board"),
        ...document.querySelectorAll("chess-board"),
        ...document.querySelectorAll(".board"),
      ];
      const seen = new Set();
      let bestBoard = null;
      let bestArea = 0;
      for (const board of candidates) {
        if (seen.has(board)) continue;
        seen.add(board);
        if (board.closest(".board-preview, .mini-board, .game-preview, .archived-games-preview")) {
          continue;
        }
        const root = board.shadowRoot || board;
        if (root.querySelectorAll(".piece").length < 2) continue;
        const rect = board.getBoundingClientRect();
        if (rect.width >= 180 && rect.height >= 180) {
          const area = rect.width * rect.height;
          if (area > bestArea) {
            bestArea = area;
            bestBoard = board;
          }
        }
      }
      return bestBoard;
    }

    for (const board of document.querySelectorAll("cg-board")) {
      if (board.closest(".lobby__tv, .mini-game, .mini-board, .tv-feed, .featured-game, .games-list")) {
        continue;
      }
      const rect = board.getBoundingClientRect();
      if (rect.width >= 200 && rect.height >= 200) return board;
    }
    return null;
  }

  function getOrientation(board) {
    if (!board) return "w";
    if (IS_CHESS_COM) {
      if (board.classList.contains("flipped") || board.hasAttribute("flipped")) return "b";
      const root = board.shadowRoot || board;
      const firstCoord = root.querySelector("svg.coordinates text");
      if (firstCoord && (firstCoord.textContent || "").trim() === "1") return "b";
      return "w";
    }
    const wrap = board.closest(".cg-wrap");
    return wrap && wrap.classList.contains("orientation-black") ? "b" : "w";
  }

  // ---------------------------------------------------------------------------
  // 3. SAN Move List Extraction (Lichess + Chess.com)
  // ---------------------------------------------------------------------------
  const ICON_CLASS_TO_LETTER = {
    king: "K",
    queen: "Q",
    rook: "R",
    bishop: "B",
    knight: "N",
  };

  function extractChessComNodeSan(node) {
    if (!node) return "";
    if (node.nodeType === 3) return node.textContent || "";
    if (node.nodeType !== 1) return "";
    if (node.hasAttribute("data-figurine")) {
      return node.getAttribute("data-figurine") || "";
    }
    if (
      node.classList.contains("classification-icon") ||
      node.classList.contains("move-time") ||
      node.classList.contains("eval")
    ) {
      return "";
    }
    // Handle icon-font-chess piece classes when data-figurine is absent
    for (const cls of node.classList) {
      const m = cls.match(/^(king|queen|rook|bishop|knight)-(white|black)$/);
      if (m && ICON_CLASS_TO_LETTER[m[1]]) {
        return ICON_CLASS_TO_LETTER[m[1]];
      }
    }
    let out = "";
    for (const child of node.childNodes) out += extractChessComNodeSan(child);
    return out;
  }

  function domPiecesToBoardFen(pieces) {
    const grid = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (const p of pieces || []) {
      if (p.file < 1 || p.file > 8 || p.rank < 1 || p.rank > 8) continue;
      const row = 8 - p.rank;
      const col = p.file - 1;
      grid[row][col] = p.color === "w" ? p.type.toUpperCase() : p.type;
    }
    return grid
      .map((row) => {
        let out = "";
        let empty = 0;
        for (const cell of row) {
          if (!cell) empty++;
          else {
            if (empty) {
              out += String(empty);
              empty = 0;
            }
            out += cell;
          }
        }
        if (empty) out += String(empty);
        return out;
      })
      .join("/");
  }

  function inferCastlingFromPieces(pieces) {
    const at = new Map();
    for (const p of pieces || []) {
      at.set(`${p.file},${p.rank}`, `${p.color}${p.type}`);
    }
    let rights = "";
    if (at.get("5,1") === "wk") {
      if (at.get("8,1") === "wr") rights += "K";
      if (at.get("1,1") === "wr") rights += "Q";
    }
    if (at.get("5,8") === "bk") {
      if (at.get("8,8") === "br") rights += "k";
      if (at.get("1,8") === "br") rights += "q";
    }
    return rights || "-";
  }

  function findMatchingLegalMove(chessBefore, targetBoardFen) {
    try {
      for (const mv of chessBefore.moves({ verbose: true })) {
        const probe = new ChessCtor(chessBefore.fen());
        probe.move(mv);
        if (probe.fen().split(" ")[0] === targetBoardFen) {
          return { chessAfter: probe, lastMove: mv };
        }
      }
    } catch {
      // ignore
    }
    return null;
  }

  function cleanSan(raw) {
    let s = String(raw || "")
      .replace(/^\d+\.+\s*/, "")
      .replace(/\s+/g, "")
      .trim();
    while (s.length && (s.endsWith("!") || s.endsWith("?"))) s = s.slice(0, -1);
    const map = {
      "♔": "K",
      "♕": "Q",
      "♖": "R",
      "♗": "B",
      "♘": "N",
      "♚": "K",
      "♛": "Q",
      "♜": "R",
      "♝": "B",
      "♞": "N",
    };
    for (const [k, v] of Object.entries(map)) s = s.replaceAll(k, v);
    s = s.replace("0-0-0", "O-O-O").replace("0-0", "O-O");
    // Support Turkish SAN letters (Ş->K, V->Q, F->B, A->N)
    const trMap = { "Ş": "K", V: "Q", F: "B", A: "N" };
    if (trMap[s[0]]) s = trMap[s[0]] + s.slice(1);
    return s;
  }

  function readSanMoves() {
    const moves = [];
    if (IS_CHESS_COM) {
      const container = document.querySelector(
        "wc-simple-move-list, vertical-move-list, .vertical-move-list-component, wc-move-list, .move-list"
      );
      if (!container) return moves;
      let nodes = container.querySelectorAll(".main-line-ply");
      if (!nodes.length) nodes = container.querySelectorAll(".node");
      if (!nodes.length) nodes = container.querySelectorAll("[data-ply]");
      for (const n of nodes) {
        const s = cleanSan(extractChessComNodeSan(n));
        if (s && /^(O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?[+#]?)$/.test(s)) {
          moves.push(s);
        }
        if (n.classList.contains("selected") || n.querySelector(".selected")) break;
      }
      return moves;
    }

    const l4x = document.querySelector("l4x");
    if (l4x) {
      for (const el of l4x.querySelectorAll("kwdb")) {
        const s = cleanSan(el.textContent);
        if (s) moves.push(s);
        if (el.classList.contains("a1t")) break;
      }
    } else {
      const tview = document.querySelector(".tview2");
      if (tview) {
        const active = tview.querySelector("move.active");
        for (const el of tview.querySelectorAll(":scope > move")) {
          const sanEl = el.querySelector("san") || el;
          const s = cleanSan(sanEl.textContent);
          if (s) moves.push(s);
          if (active && el === active) break;
        }
      }
    }
    return moves;
  }

  // ---------------------------------------------------------------------------
  // 4. DOM Board Snapshot Fallback (works even without SAN list / custom FEN)
  // ---------------------------------------------------------------------------
  const LICHESS_ROLE_MAP = { pawn: "p", knight: "n", bishop: "b", rook: "r", queen: "q", king: "k" };

  function readDomPieces(board, orientation) {
    const pieces = [];
    const boardRect = board.getBoundingClientRect();
    if (!boardRect.width || !boardRect.height) return pieces;
    const sqW = boardRect.width / 8;
    const sqH = boardRect.height / 8;

    if (IS_CHESS_COM) {
      const root = board.shadowRoot || board;
      for (const node of root.querySelectorAll(".piece")) {
        if (node.classList.contains("dragging")) return null; // wait until animation ends
        let color = null;
        let type = null;
        let file = null;
        let rank = null;
        for (const cls of node.classList) {
          const pm = cls.match(/^([wb])([pnbrqk])$/);
          if (pm) {
            color = pm[1];
            type = pm[2];
          }
          const sm1 = cls.match(/^square-([1-8])([1-8])$/);
          if (sm1) {
            file = parseInt(sm1[1], 10);
            rank = parseInt(sm1[2], 10);
          }
          const sm2 = cls.match(/^square-([a-h])([1-8])$/);
          if (sm2) {
            file = sm2[1].charCodeAt(0) - 96;
            rank = parseInt(sm2[2], 10);
          }
        }
        if (!color || !type) continue;
        if (!file || !rank) {
          const r = node.getBoundingClientRect();
          const col = Math.floor((r.left + r.width / 2 - boardRect.left) / sqW);
          const row = Math.floor((r.top + r.height / 2 - boardRect.top) / sqH);
          file = orientation === "w" ? col + 1 : 8 - col;
          rank = orientation === "w" ? 8 - row : row + 1;
        }
        pieces.push({ color, type, file, rank });
      }
      return pieces;
    }

    for (const node of board.querySelectorAll("piece")) {
      if (node.classList.contains("ghost")) continue;
      if (node.classList.contains("dragging") || node.classList.contains("anim")) return null;
      let color = null;
      let type = null;
      for (const cls of node.classList) {
        if (cls === "white") color = "w";
        else if (cls === "black") color = "b";
        else if (LICHESS_ROLE_MAP[cls]) type = LICHESS_ROLE_MAP[cls];
      }
      if (!color || !type) continue;
      const r = node.getBoundingClientRect();
      const col = Math.floor((r.left + r.width / 2 - boardRect.left) / sqW);
      const row = Math.floor((r.top + r.height / 2 - boardRect.top) / sqH);
      const file = orientation === "w" ? col + 1 : 8 - col;
      const rank = orientation === "w" ? 8 - row : row + 1;
      pieces.push({ color, type, file, rank });
    }
    return pieces;
  }

  function detectDomDiffEvent(prev, curr, myColor) {
    if (!prev || !curr || prev.length < 2 || curr.length < 2) return null;
    const countOf = (list, c, t) => list.filter((p) => p.color === c && p.type === t).length;
    const oppColor = myColor === "w" ? "b" : "w";

    // Queen captured / lost
    if (countOf(curr, oppColor, "q") < countOf(prev, oppColor, "q")) return "queen_capture";
    if (!settings.onlyMyMoves && countOf(curr, myColor, "q") < countOf(prev, myColor, "q")) {
      return "queen_blunder";
    }
    // Pawn promoted to Queen
    if (countOf(curr, myColor, "q") > countOf(prev, myColor, "q")) return "promotion";
    // Rook lost by us -> "Oğlum kale gitti! Defansa gelin!"
    if (!settings.onlyMyMoves && countOf(curr, myColor, "r") < countOf(prev, myColor, "r")) {
      return "rook_blunder";
    }

    // Our King moved 2 files -> Castling!
    const prevK = prev.find((p) => p.color === myColor && p.type === "k");
    const currK = curr.find((p) => p.color === myColor && p.type === "k");
    if (prevK && currK && Math.abs(currK.file - prevK.file) === 2) return "castling";

    // Our Rook newly entered enemy 7th/8th rank -> Tüpsüz dalarım!
    const isBack = (r) => (myColor === "w" ? r >= 7 : r <= 2);
    const prevBackRooks = prev.filter((p) => p.color === myColor && p.type === "r" && isBack(p.rank)).length;
    const currBackRooks = curr.filter((p) => p.color === myColor && p.type === "r" && isBack(p.rank)).length;
    if (currBackRooks > prevBackRooks) return "rook_7th_rank";

    // Our Pawn newly pushed to 6th/7th rank (Gülbatur!)
    const isDeepPawn = (r) => (myColor === "w" ? r === 6 || r === 7 : r === 3 || r === 2);
    const prevDeepPawns = prev.filter((p) => p.color === myColor && p.type === "p" && isDeepPawn(p.rank)).length;
    const currDeepPawns = curr.filter((p) => p.color === myColor && p.type === "p" && isDeepPawn(p.rank)).length;
    if (currDeepPawns > prevDeepPawns) return "passed_pawn_march";

    return null;
  }

  // ---------------------------------------------------------------------------
  // 5. Tactical Event Detection with chess.js
  // ---------------------------------------------------------------------------
  function isForkMove(chessAfter, lastMove) {
    try {
      const mover = lastMove.color;
      const enemy = mover === "w" ? "b" : "w";
      const fenParts = chessAfter.fen().split(" ");
      fenParts[1] = mover;
      fenParts[3] = "-";
      const probe = new ChessCtor(fenParts.join(" "));
      const attacks = new Set(probe.moves({ square: lastMove.to, verbose: true }).map((m) => m.to));
      const board = chessAfter.board();
      let targets = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const cell = board[r][c];
          if (!cell || cell.color !== enemy || cell.type === "p") continue;
          if (!attacks.has(cell.square)) continue;
          if (
            cell.type === "k" ||
            PIECE_VALUES[cell.type] > PIECE_VALUES[lastMove.piece] ||
            !chessAfter.isAttacked(cell.square, enemy)
          ) {
            targets++;
          }
        }
      }
      return targets >= 2;
    } catch {
      return false;
    }
  }

  function isDoubleCheck(chessAfter, mover) {
    if (!chessAfter.isCheck()) return false;
    try {
      const enemy = mover === "w" ? "b" : "w";
      const board = chessAfter.board();
      let enemyKingSq = null;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const cell = board[r][c];
          if (cell && cell.color === enemy && cell.type === "k") {
            enemyKingSq = cell.square;
            break;
          }
        }
      }
      if (!enemyKingSq) return false;
      const fenParts = chessAfter.fen().split(" ");
      fenParts[1] = mover;
      fenParts[3] = "-";
      const probe = new ChessCtor(fenParts.join(" "));
      const attackingMoves = probe.moves({ verbose: true }).filter((m) => m.to === enemyKingSq);
      const uniqueAttackers = new Set(attackingMoves.map((m) => m.from));
      return uniqueAttackers.size >= 2;
    } catch {
      return false;
    }
  }

  function hasChessComBrilliantBadge() {
    if (!IS_CHESS_COM) return false;
    const activeNode = document.querySelector(
      ".node.selected, .main-line-ply.selected, .node:last-child, .main-line-ply:last-child"
    );
    if (!activeNode) return false;
    if (
      activeNode.querySelector(
        ".brilliant, [class*='brilliant'], [data-classification='brilliant']"
      )
    ) {
      return true;
    }
    return (activeNode.textContent || "").includes("!!");
  }

  /**
   * Pure chess.js Brilliant / Tactical Sacrifice Detector (zero engine required!):
   * Detects when YOU sacrifice a valuable piece (N/B/R/Q) onto an enemy-attacked square
   * (undefended or capturable by a cheaper piece) with immediate tactical impact:
   *  - Gives Check (e.g. Greek Gift Bxh7+, Nxf7+, Rxf7+, Qxh7+), OR
   *  - Lands a Fork, OR
   *  - Smashes a defended target directly adjacent to the enemy King!
   */
  function isBrilliantSacrifice(chessAfter, lastMove) {
    try {
      if (hasChessComBrilliantBadge()) return true;

      const mover = lastMove.color;
      const enemy = mover === "w" ? "b" : "w";
      const pieceVal = PIECE_VALUES[lastMove.piece] || 1;
      if (pieceVal < 3 || lastMove.piece === "k") return false;

      // Must actually risk material (attacked by enemy, and not an equal/higher capture)
      if (!chessAfter.isAttacked(lastMove.to, enemy)) return false;
      const capturedVal = lastMove.captured ? PIECE_VALUES[lastMove.captured] || 1 : 0;
      if (capturedVal >= pieceVal) return false;

      // Check if enemy can actually capture the sacrificed piece for net material gain
      const enemyReplies = chessAfter.moves({ verbose: true }).filter((m) => m.to === lastMove.to);
      if (!enemyReplies.length) return false;

      const isDefended = chessAfter.isAttacked(lastMove.to, mover);
      const canWinMaterial = enemyReplies.some((em) => {
        const attackerVal = PIECE_VALUES[em.piece] || 1;
        return !isDefended || attackerVal < pieceVal;
      });
      if (!canWinMaterial) return false;

      // Must have immediate tactical punch (so random blunders don't count as Brilliant!)
      if (chessAfter.isCheck()) return true;
      if (isForkMove(chessAfter, lastMove)) return true;

      // Capturing a target right next to the enemy King (King-shelter demolition!)
      if (lastMove.captured) {
        const board = chessAfter.board();
        let ekFile = -1;
        let ekRank = -1;
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const cell = board[r][c];
            if (cell && cell.color === enemy && cell.type === "k") {
              ekFile = cell.square.charCodeAt(0) - 97;
              ekRank = parseInt(cell.square[1], 10);
              break;
            }
          }
        }
        if (ekFile >= 0) {
          const toFile = lastMove.to.charCodeAt(0) - 97;
          const toRank = parseInt(lastMove.to[1], 10);
          if (Math.abs(toFile - ekFile) <= 1 && Math.abs(toRank - ekRank) <= 1) {
            return true;
          }
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  function isPassedPawnPush(chessAfter, lastMove) {
    if (lastMove.piece !== "p" || lastMove.promotion) return false;
    const toRank = parseInt(lastMove.to[1], 10);
    const isDeep = lastMove.color === "w" ? toRank >= 6 : toRank <= 3;
    if (!isDeep) return false;
    // Check if no enemy pawns stand ahead on same or adjacent files (true passed pawn / Gülbatur!)
    const fileIdx = lastMove.to.charCodeAt(0) - 97;
    const enemy = lastMove.color === "w" ? "b" : "w";
    const board = chessAfter.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        if (!cell || cell.color !== enemy || cell.type !== "p") continue;
        const ef = cell.square.charCodeAt(0) - 97;
        const er = parseInt(cell.square[1], 10);
        if (Math.abs(ef - fileIdx) <= 1) {
          if (lastMove.color === "w" && er > toRank) return false;
          if (lastMove.color === "b" && er < toRank) return false;
        }
      }
    }
    return true;
  }

  function isHangingQueenBlunder(chessAfter, lastMove) {
    // Only trigger "vezir_gitti" if our Queen was genuinely blundered (NOT a fair Queen-for-Queen trade!)
    if (lastMove.piece === "q" && chessAfter.isAttacked(lastMove.to, chessAfter.turn())) {
      return false;
    }
    return true;
  }

  function getMaterialBalance(chess, myColor) {
    const vals = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    let diff = 0;
    for (const row of chess.board()) {
      for (const cell of row) {
        if (!cell) continue;
        diff += cell.color === myColor ? vals[cell.type] : -vals[cell.type];
      }
    }
    return diff;
  }

  /**
   * Detects when one of OUR knights is trapped / about to be grilled ("Atımız ızgara olmasın!"):
   * Knight has 0 safe escape squares (every legal jump square is attacked by enemy pawns or
   * defended/cheaper pieces) and is advanced/exposed or currently under threat.
   */
  function hasTrappedKnight(chess, myColor) {
    if (chess.turn() !== myColor) return false;
    if (Date.now() - lastTrappedKnightTime < 25000) return false;
    const enemy = myColor === "w" ? "b" : "w";
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        if (!cell || cell.color !== myColor || cell.type !== "n") continue;
        const rank = parseInt(cell.square[1], 10);
        const isExposed =
          chess.isAttacked(cell.square, enemy) ||
          (myColor === "w" ? rank >= 5 : rank <= 4);
        if (!isExposed) continue;

        const moves = chess.moves({ square: cell.square, verbose: true });
        if (moves.length === 0) {
          lastTrappedKnightTime = Date.now();
          return true;
        }
        const hasSafeEscape = moves.some((mv) => {
          const probe = new ChessCtor(chess.fen());
          probe.move(mv);
          if (!probe.isAttacked(mv.to, enemy)) return true;
          // Safe if capturing equal/higher piece or enemy only attacks with higher piece while defended
          const capVal = mv.captured ? PIECE_VALUES[mv.captured] || 1 : 0;
          return capVal >= 3;
        });
        if (!hasSafeEscape) {
          lastTrappedKnightTime = Date.now();
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Detects when opponent's Bishop or Queen just captured our undefended piece along a long diagonal (>= 3 squares).
   */
  function isLongDiagonalBlunder(chessAfter, lastMove) {
    if (lastMove.piece !== "b" && lastMove.piece !== "q") return false;
    if (!lastMove.captured || lastMove.captured === "p") return false;
    const df = Math.abs(lastMove.to.charCodeAt(0) - lastMove.from.charCodeAt(0));
    const dr = Math.abs(parseInt(lastMove.to[1], 10) - parseInt(lastMove.from[1], 10));
    if (df !== dr || df < 3) return false;
    // Only if our piece was genuinely lost (not a fair recapture of equal/higher value)
    const capVal = PIECE_VALUES[lastMove.captured] || 1;
    const attackerVal = PIECE_VALUES[lastMove.piece] || 1;
    const canRecapture = chessAfter.isAttacked(lastMove.to, chessAfter.turn());
    return !canRecapture || capVal > attackerVal;
  }

  /**
   * Detects when opponent's slider (B/R/Q) gives a Skewer (attacks our King or Queen with
   * another valuable piece of ours directly behind it on the same ray).
   */
  function isSkewerAgainstUs(chessAfter, lastMove, myColor) {
    if (!["b", "r", "q"].includes(lastMove.piece)) return false;
    const dirs =
      lastMove.piece === "b"
        ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
        : lastMove.piece === "r"
        ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
        : [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
    const sf = lastMove.to.charCodeAt(0) - 97;
    const sr = parseInt(lastMove.to[1], 10) - 1;
    const files = "abcdefgh";

    for (const [df, dr] of dirs) {
      let first = null;
      let second = null;
      for (let step = 1; step < 8; step++) {
        const nf = sf + df * step;
        const nr = sr + dr * step;
        if (nf < 0 || nf > 7 || nr < 0 || nr > 7) break;
        const piece = chessAfter.get(`${files[nf]}${nr + 1}`);
        if (!piece) continue;
        if (!first) {
          if (piece.color !== myColor) break;
          first = piece;
        } else {
          if (piece.color === myColor) second = piece;
          break;
        }
      }
      if (
        first &&
        second &&
        ["k", "q", "r"].includes(first.type) &&
        ["q", "r", "b", "n"].includes(second.type) &&
        (PIECE_VALUES[first.type] >= PIECE_VALUES[second.type] || first.type === "r")
      ) {
        return true;
      }
    }
    return false;
  }

  function classifySanMove(chess, lastMove, myColor) {
    const isMine = lastMove.color === myColor;
    if (settings.onlyMyMoves && !isMine && !chess.isGameOver()) return null;

    if (chess.isCheckmate()) return isMine ? "checkmate_win" : "checkmate_loss";
    if (chess.isStalemate() || chess.isDraw()) return null;
    if (isMine && isBrilliantSacrifice(chess, lastMove)) return "brilliant_sac";
    if (isMine && isForkMove(chess, lastMove)) return "fork";
    if (lastMove.captured === "q") {
      if (isMine) return "queen_capture";
      if (isHangingQueenBlunder(chess, lastMove)) return "queen_blunder";
      return null;
    }

    // Check -6+ material deficit ("Oğlum bittik biz ya! Bu 2600!")
    if (!isMine && !triggeredHeavyDownInGame && getMaterialBalance(chess, myColor) <= -6) {
      triggeredHeavyDownInGame = true;
      return "heavy_material_down";
    }

    if (isMine && lastMove.promotion) return "promotion";
    if (isMine && lastMove.piece === "r") {
      const fromRank = parseInt(lastMove.from[1], 10);
      const toRank = parseInt(lastMove.to[1], 10);
      if (
        (lastMove.color === "w" && toRank >= 7 && fromRank < 7) ||
        (lastMove.color === "b" && toRank <= 2 && fromRank > 2)
      ) {
        return "rook_7th_rank";
      }
    }
    if (isMine && isPassedPawnPush(chess, lastMove)) return "passed_pawn_march";

    if (!isMine) {
      if (isSkewerAgainstUs(chess, lastMove, myColor)) return "skewer_hit";
      if (isLongDiagonalBlunder(chess, lastMove)) return "diagonal_blunder";
      if (
        lastMove.captured === "r" &&
        !(lastMove.piece === "r" && chess.isAttacked(lastMove.to, chess.turn()))
      ) {
        return "rook_blunder";
      }
      if (hasTrappedKnight(chess, myColor)) return "knight_trapped";
    }

    if (lastMove.flags.includes("k") || lastMove.flags.includes("q")) {
      return isMine ? "castling" : "opp_castling";
    }
    return null;
  }

  async function scanBoard() {
    if (!settings.enabled) return;
    const board = findActiveBoard();
    if (!board) return;

    const Chess = await loadChessJs();
    if (!Chess) return;

    const myColor = getOrientation(board);
    const url = window.location.origin + window.location.pathname;
    const sanMoves = readSanMoves();
    const domPieces = readDomPieces(board, myColor);
    const domBoardFen = domPieces && domPieces.length >= 2 ? domPiecesToBoardFen(domPieces) : null;

    // New game / URL change (reset per-game flags and sync liveChess)
    if (url !== lastGameUrl) {
      lastGameUrl = url;
      lastSanCount = sanMoves.length;
      lastProcessedSanKey = `${url}|${sanMoves.length}|${sanMoves[sanMoves.length - 1] || ""}`;
      lastDomSnapshot = domPieces && domBoardFen ? { sig: domBoardFen, pieces: domPieces } : null;
      lastBoardFen = domBoardFen || "";
      triggeredHeavyDownInGame = false;
      lastTrappedKnightTime = 0;
      liveChess = null;
      if (domBoardFen) {
        const castling = inferCastlingFromPieces(domPieces);
        try {
          liveChess = new Chess(`${domBoardFen} w ${castling} - 0 1`);
        } catch {
          liveChess = new Chess();
        }
      }
      return;
    }

    // Also reset liveChess if a brand-new game starts on the SAME URL (e.g. Chess.com /play/computer Rematch!)
    const STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
    if (domBoardFen === STARTING_FEN && lastBoardFen && lastBoardFen !== STARTING_FEN) {
      liveChess = new Chess();
      lastBoardFen = STARTING_FEN;
      lastSanCount = 0;
      lastProcessedSanKey = "";
      triggeredHeavyDownInGame = false;
      lastTrappedKnightTime = 0;
      lastDomSnapshot = domPieces ? { sig: domBoardFen, pieces: domPieces } : null;
      return;
    }

    // Strategy A: SAN move list advanced (verified with chess.js)
    let handledMove = false;
    if (sanMoves.length > lastSanCount && sanMoves.length > 0) {
      const sanKey = `${url}|${sanMoves.length}|${sanMoves[sanMoves.length - 1]}`;
      if (sanKey !== lastProcessedSanKey) {
        lastProcessedSanKey = sanKey;
        lastSanCount = sanMoves.length;

        const chess = new Chess();
        let lastMove = null;
        let allOk = true;
        for (const san of sanMoves) {
          try {
            lastMove = chess.move(san);
            if (!lastMove) {
              allOk = false;
              break;
            }
          } catch {
            allOk = false;
            break;
          }
        }
        if (allOk && lastMove) {
          handledMove = true;
          liveChess = chess;
          lastBoardFen = chess.fen().split(" ")[0];
          const evId = classifySanMove(chess, lastMove, myColor);
          if (evId) triggerEvent(evId);
        }
      }
    } else if (sanMoves.length < lastSanCount) {
      lastSanCount = sanMoves.length;
    }

    // Strategy B: Direct DOM Board -> Exact Legal Move Matcher (100% independent of move list!)
    if (!handledMove && domPieces && domBoardFen && domBoardFen !== lastBoardFen) {
      let matched = null;
      if (liveChess) {
        // Try current turn first
        matched = findMatchingLegalMove(liveChess, domBoardFen);
        // If turn was out of sync (e.g. joined mid-game on Black's turn), try flipped turn!
        if (!matched) {
          const parts = liveChess.fen().split(" ");
          parts[1] = parts[1] === "w" ? "b" : "w";
          parts[3] = "-";
          try {
            matched = findMatchingLegalMove(new Chess(parts.join(" ")), domBoardFen);
          } catch {
            // ignore
          }
        }
      }

      if (matched) {
        liveChess = matched.chessAfter;
        lastBoardFen = domBoardFen;
        const evId = classifySanMove(matched.chessAfter, matched.lastMove, myColor);
        if (evId) triggerEvent(evId);
      } else {
        // Fallback: simple piece-diff event + resync liveChess to new DOM position
        if (lastDomSnapshot && lastDomSnapshot.sig !== domBoardFen) {
          const evId = detectDomDiffEvent(lastDomSnapshot.pieces, domPieces, myColor);
          if (evId) triggerEvent(evId);
        }
        lastBoardFen = domBoardFen;
        const castling = inferCastlingFromPieces(domPieces);
        try {
          liveChess = new Chess(`${domBoardFen} ${myColor} ${castling} - 0 1`);
        } catch {
          try {
            liveChess = new Chess(`${domBoardFen} w ${castling} - 0 1`);
          } catch {
            liveChess = null;
          }
        }
      }
      lastDomSnapshot = { sig: domBoardFen, pieces: domPieces };
    } else if (domPieces && domBoardFen && !lastBoardFen) {
      lastBoardFen = domBoardFen;
      lastDomSnapshot = { sig: domBoardFen, pieces: domPieces };
      const castling = inferCastlingFromPieces(domPieces);
      try {
        liveChess = new Chess(`${domBoardFen} w ${castling} - 0 1`);
      } catch {
        liveChess = new Chess();
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Init, Storage Sync & Live Popup Test Messages
  // ---------------------------------------------------------------------------
  chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
    settings = { ...DEFAULT_SETTINGS, ...stored };
  });
  chrome.storage.local.get({ customSounds: {} }, (stored) => {
    customSounds = stored.customSounds || {};
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync") {
      for (const k of Object.keys(changes)) settings[k] = changes[k].newValue;
    }
    if (area === "local" && changes.customSounds) {
      customSounds = changes.customSounds.newValue || {};
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === "PLAY_TEST_EVENT" && msg.eventId) {
      triggerEvent(msg.eventId, true);
      sendResponse({ ok: true });
      return true;
    }
    if (msg && msg.type === "GET_BOARD_STATUS") {
      const board = findActiveBoard();
      sendResponse({
        ok: true,
        site: IS_CHESS_COM ? "Chess.com" : "Lichess",
        detected: Boolean(board),
        fen: lastBoardFen || null,
      });
      return true;
    }
    return false;
  });

  setInterval(scanBoard, 350);
})();
