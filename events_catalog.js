/**
 * FM Yasin Emrah Yağız (Satranç Dünyam) İkonik Replik & Olay Kataloğu.
 * Her olay için:
 *  - sounds/<file> klasörüne MP3 bırakılabilir VEYA popup içinden doğrudan MP3 yüklenebilir.
 *  - MP3 yoksa otomatik olarak Türkçe seslendirme (TTS) + efekt + animasyonlu bildirim oynatılır.
 */

window.YE_EVENTS = [
  {
    id: "fork",
    title: "Çatal (Fork)",
    emoji: "🍴",
    color: "#f59e0b",
    file: "catalovski.mp3",
    lines: [
      "ÇATALOVSKİ! İŞTE BU BU!",
      "ÇATALOVSKİ GELDİ HOCAM! İŞTE BU!",
      "İKİ TAŞ BİRDEN! ÇATALOVSKİ!",
    ],
    ttsRate: 1.15,
    ttsPitch: 1.1,
  },
  {
    id: "brilliant_sac",
    title: "Brilliant / Feda !!",
    emoji: "💎",
    color: "#06b6d4",
    file: "eller_havada_iste_bu.mp3",
    lines: [
      "VADA BRİLLİANT! İŞTE BU, BU, İŞTE BU! ELLER HAVADA!",
      "BRİLLİANT GELİYOR! İŞTE BU BE! İNANILMAZ!",
    ],
    ttsRate: 1.15,
    ttsPitch: 1.15,
  },
  {
    id: "checkmate_win",
    title: "Şah Mat (Kazandın)",
    emoji: "🏆",
    color: "#22c55e",
    file: "benimle_oynama.mp3",
    lines: [
      "SÖYLEDİM SANA ŞANSINI ZORLAMA, UĞURLAR OLSUN BENİMLE OYNAMA!",
      "ŞAH MAT! BENİMLE OYNAMA!",
    ],
    ttsRate: 1.12,
    ttsPitch: 1.15,
  },
  {
    id: "checkmate_loss",
    title: "Mat Oldun (Kayıp)",
    emoji: "💀",
    color: "#ef4444",
    file: "kayip.mp3",
    lines: [
      "Yok artık, uyuduk resmen! Bir dahakine uyuturum!",
      "Aman aman, mat olduk hocam! Rövanşta benimle oynama!",
    ],
    ttsRate: 1.05,
    ttsPitch: 0.95,
  },
  {
    id: "queen_capture",
    title: "Rakip Veziri Yedin",
    emoji: "👑",
    color: "#10b981",
    file: "vezir_dustu.mp3",
    lines: [
      "VEZİR DÜŞTÜ! İŞTE BU BU! BENİMLE OYNAMA!",
      "VEZİRİ ALDIK! UYUTUUURUM!",
    ],
    ttsRate: 1.15,
    ttsPitch: 1.15,
  },
  {
    id: "queen_blunder",
    title: "Kendi Vezirini Verdik",
    emoji: "😱",
    color: "#dc2626",
    file: "vezir_gitti.mp3",
    lines: [
      "EYVAH! Vezir gitti hocam, uyan uyan!",
      "Veziri bıraktık! Aman aman, toparla!",
    ],
    ttsRate: 1.12,
    ttsPitch: 0.92,
  },
  {
    id: "promotion",
    title: "Piyon Vezir Oldu (Terfi)",
    emoji: "🚀",
    color: "#a855f7",
    file: "sahbatur_terfi.mp3",
    lines: [
      "ŞAHBATUR GELİYOOOR! YENİ VEZİR SAHADA!",
      "VEZİR ÇIKTIK! İŞTE BU BU!",
    ],
    ttsRate: 1.15,
    ttsPitch: 1.12,
  },
  {
    id: "double_check",
    title: "Çifte Şah",
    emoji: "⚡",
    color: "#eab308",
    file: "cifte_sah.mp3",
    lines: [
      "ÇİFTE ŞAH! UYUTUUURUM!",
      "ÇİFTE ŞAH GELDİ! BENİMLE OYNAMA!",
    ],
    ttsRate: 1.18,
    ttsPitch: 1.15,
  },
  {
    id: "check",
    title: "Şah Çekme",
    emoji: "⚔️",
    color: "#f97316",
    file: "gulbatur_sah.mp3",
    lines: [
      "GÜLBATUR GELİYOR! ŞAAAH!",
      "ŞAHBATUR GELİYOOOR! ŞAH!",
    ],
    ttsRate: 1.12,
    ttsPitch: 1.08,
  },
  {
    id: "rook_7th_rank",
    title: "Kale 7./8. Yataya İndi",
    emoji: "🤿",
    color: "#0ea5e9",
    file: "tupsuz_dalarim.mp3",
    lines: [
      "TÜPSÜZ DALARIM! KALE YATAYA İNDİ!",
      "KALE RAKİBİN YATAYINDA! TÜPSÜZ DALARIM!",
    ],
    ttsRate: 1.14,
    ttsPitch: 1.1,
  },
  {
    id: "en_passant",
    title: "Geçerken Alma (En Passant)",
    emoji: "🥷",
    color: "#06b6d4",
    file: "en_passant.mp3",
    lines: [
      "GEÇERKEN ALDIK! UYUTUUURUM!",
      "EN PASSANT! İŞTE BU!",
    ],
    ttsRate: 1.12,
    ttsPitch: 1.1,
  },
  {
    id: "capture_big",
    title: "Kale / Ağır Taş Yeme",
    emoji: "💥",
    color: "#3b82f6",
    file: "tas_dustu.mp3",
    lines: [
      "Taş düştü, temiz iş! İşte bu!",
      "Kaleyi indirdik! Uyutuuurum!",
    ],
    ttsRate: 1.1,
    ttsPitch: 1.08,
  },
  {
    id: "castling",
    title: "Rok Atma",
    emoji: "🏰",
    color: "#6366f1",
    file: "rok.mp3",
    lines: [
      "Bak kaşınma bak! Yapmazsan roku, yersin oku!",
      "Rokumuzu attık, oku yemedik hocam!",
    ],
    ttsRate: 1.08,
    ttsPitch: 1.02,
  },
  {
    id: "stalemate_draw",
    title: "Pat / Berabere",
    emoji: "🤝",
    color: "#94a3b8",
    file: "pat.mp3",
    lines: [
      "Arkadaşlar bir şey oluyor! Allah'ını seven defansa gelsin!",
      "Berabere bitti hocam, az kalsın gidiyorduk!",
    ],
    ttsRate: 1.05,
    ttsPitch: 1.0,
  },
];

window.YE_EVENTS_MAP = Object.fromEntries(window.YE_EVENTS.map((e) => [e.id, e]));
