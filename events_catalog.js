/**
 * FM Yasin Emrah Yağız (Satranç Dünyam) İkonik Replik & Olay Kataloğu.
 * Her replik yalnızca satrançta gerçek anlamına birebir uyan anda tetiklenir.
 */

window.YE_EVENTS = [
  {
    id: "brilliant_sac",
    title: "Brilliant / Feda !!",
    emoji: "💎",
    color: "#06b6d4",
    file: "eller_havada_iste_bu.mp3",
    lines: [
      "Vada brilliant! İşte bu, bu, işte bu! Eller havada! İnanılmaz!",
    ],
  },
  {
    id: "checkmate_win",
    title: "Şah Mat (Kazandın)",
    emoji: "🏆",
    color: "#22c55e",
    file: "benimle_oynama.mp3",
    lines: [
      "Söyledim sana şansını zorlama, uğurlar olsun benimle oynama!",
    ],
  },
  {
    id: "fork",
    title: "Çatal (Fork)",
    emoji: "🍴",
    color: "#f59e0b",
    file: "catalovski.mp3",
    lines: [
      "Taktiğin kralı var be! Çatalowskiler, şiş kebaplar, denizli tavalar!",
    ],
  },
  {
    id: "passed_pawn_march",
    title: "Gülbatur (Piyon 6./7. Yatay)",
    emoji: "🐎",
    color: "#f97316",
    file: "gulbatur_sah.mp3",
    lines: [
      "Tamam bunu da sür bir şey olmaz! Hadi Gül Batur, hadi Gül Batur! Sür bunu!",
    ],
  },
  {
    id: "promotion",
    title: "Piyon Vezir Oldu (Terfi)",
    emoji: "🚀",
    color: "#a855f7",
    file: "sahbatur_terfi.mp3",
    lines: [
      "Sürüyorum sürüyor, vezir çıkıyorum, vezir çıkıyor!",
    ],
  },
  {
    id: "rook_7th_rank",
    title: "Kale 7./8. Yataya İndi",
    emoji: "🤿",
    color: "#0ea5e9",
    file: "tupsuz_dalarim.mp3",
    lines: [
      "Hocam ben buraya dalarım! Vallahi dalarım! Dalaman kurtulaman!",
    ],
  },
  {
    id: "queen_capture",
    title: "Rakip Veziri Yedin",
    emoji: "👑",
    color: "#10b981",
    file: "vezir_dustu.mp3",
    lines: [
      "Aha vezir düştü! Selametle kardeşim, vezir ızgara, yelkenler fora!",
    ],
  },
  {
    id: "queen_blunder",
    title: "Kendi Vezirini Verdin",
    emoji: "😱",
    color: "#dc2626",
    file: "vezir_gitti.mp3",
    lines: [
      "Oğlum veziri verdim! Korkmayın oğlum ya, geri alırız be!",
    ],
  },
  {
    id: "rook_blunder",
    title: "Kendi Kaleni Verdin",
    emoji: "💥",
    color: "#e11d48",
    file: "tas_dustu.mp3",
    lines: [
      "Oğlum kale gitti! Defansa gelin! Kale düştü arkadaşlar!",
    ],
  },
  {
    id: "castling",
    title: "Rok Atma",
    emoji: "🏰",
    color: "#6366f1",
    file: "rok.mp3",
    lines: [
      "Bak kaşınma bak! Yapmazsan roku, yersin oku!",
    ],
  },
  {
    id: "sneaky_trap",
    title: "Sinsi Taktik (En Passant / Çifte Şah)",
    emoji: "😴",
    color: "#8b5cf6",
    file: "uyuturum.mp3",
    lines: [
      "Haydi Yasin! Uyuturum, uyuturum!",
    ],
  },
  {
    id: "defense_alarm",
    title: "Defans Alarmı (Pat / Kritik Tehdit)",
    emoji: "🛡️",
    color: "#94a3b8",
    file: "pat.mp3",
    lines: [
      "Arkadaşlar bir şey oluyor! Allah'ını seven defansa gelsin!",
    ],
  },
  {
    id: "checkmate_loss",
    title: "Mat Oldun (Kayıp)",
    emoji: "💀",
    color: "#ef4444",
    file: "kayip.mp3",
    lines: [
      "Bu adam da ne yapıyor ya? Mat olduk, mat etti adam bizi! Tamam terk...",
    ],
  },
];

window.YE_EVENTS_MAP = Object.fromEntries(window.YE_EVENTS.map((e) => [e.id, e]));
