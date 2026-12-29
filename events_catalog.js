/**
 * FM Yasin Emrah Yağız (Satranç Dünyam) İkonik Replik & Olay Kataloğu.
 * Her olay yalnızca gerçek anlamına birebir uyan satranç anında çalar.
 * Birden fazla klibi olan olaylar (files[]) her seferinde rastgele/sırayla çeşitlilik sunar.
 */

window.YE_EVENTS = [
  {
    id: "brilliant_sac",
    title: "Brilliant / Feda !!",
    emoji: "💎",
    color: "#06b6d4",
    files: [
      "eller_havada_iste_bu.mp3",
      "vada_brilliant_2.mp3",
      "geliyor_brilliant.mp3",
      "tisortumu_yirtacaktim.mp3",
    ],
    lines: [
      "Vada brilliant! İşte bu, bu, işte bu! Eller havada!",
      "Brilantım bu! Vada brilliant! İşte bu!",
      "Geliyor oğlum, Brilliant move! Havasını alacağız!",
      "Tişörtümü yırtacaktım, ne fedaydı ya!",
    ],
  },
  {
    id: "checkmate_win",
    title: "Şah Mat (Kazandın)",
    emoji: "🏆",
    color: "#22c55e",
    files: ["benimle_oynama.mp3", "en_buyuk_kim.mp3", "en_guzel_biziz.mp3"],
    lines: [
      "Söyledim sana şansını zorlama, uğurlar olsun benimle oynama!",
      "İşte bu, bu, bu! En büyük kim?! En büyük biziz hocam!",
      "En güzel biziz, en özel de biziz! İşte bu be!",
    ],
  },
  {
    id: "fork",
    title: "Çatal (Fork)",
    emoji: "🍴",
    color: "#f59e0b",
    files: ["catalovski.mp3"],
    lines: ["Taktiğin kralı var be! Çatalowskiler, şiş kebaplar, denizli tavalar!"],
  },
  {
    id: "passed_pawn_march",
    title: "Gülbatur (Geçer Piyon 6./7. Yatay)",
    emoji: "🐎",
    color: "#f97316",
    files: ["gulbatur_sah.mp3"],
    lines: ["Tamam, hadi Gül Batur! Hadi Gül Batur!"],
  },
  {
    id: "promotion",
    title: "Piyon Vezir Oldu (Terfi)",
    emoji: "🚀",
    color: "#a855f7",
    files: ["sahbatur_terfi.mp3"],
    lines: ["Sürüyorum sürüyor, vezir çıkıyorum, vezir çıkıyor!"],
  },
  {
    id: "rook_7th_rank",
    title: "Kale 7./8. Yataya İndi",
    emoji: "🤿",
    color: "#0ea5e9",
    files: ["tupsuz_dalarim.mp3"],
    lines: ["Hocam ben buraya dalarım! Vallahi dalarım! Dalaman kurtulaman!"],
  },
  {
    id: "queen_capture",
    title: "Rakip Veziri Yedin",
    emoji: "👑",
    color: "#10b981",
    files: ["vezir_dustu.mp3"],
    lines: ["Aha vezir düştü! Selametle kardeşim, vezir ızgara, yelkenler fora!"],
  },
  {
    id: "queen_blunder",
    title: "Veziri Boşa Koydun",
    emoji: "😱",
    color: "#dc2626",
    files: ["vezir_gitti.mp3"],
    lines: ["Dur Allah aşkına! Arkadaşlar veziri verdim!"],
  },
  {
    id: "rook_blunder",
    title: "Kaleyi Boşa Verdin",
    emoji: "💥",
    color: "#e11d48",
    files: ["tas_dustu.mp3", "beles_kale.mp3", "defansa_gelin_kale.mp3"],
    lines: [
      "Kale düştü! Arkadaşlar kale düştü!",
      "Beleş kale verdim abi! Bu benim yıkılışım abi!",
      "Allah'ını seven defansa gelsin! Kale gitti oğlum!",
    ],
  },
  {
    id: "knight_trapped",
    title: "At Sıkıştı (Izgara Tehlikesi)",
    emoji: "🐴",
    color: "#f59e0b",
    files: ["atimiz_izgara.mp3"],
    lines: ["Bir dakika oğlum, atımız ızgara olmasın! Hocam atı geri gel!"],
  },
  {
    id: "diagonal_blunder",
    title: "Çaprazı Uyuduk (Uzun Çapraz)",
    emoji: "😵",
    color: "#f97316",
    files: ["caprazi_uyuduk.mp3"],
    lines: ["Ben bu hamleye güvendim, bunu kaçırdım abi! Çaprazı uyuduk!"],
  },
  {
    id: "skewer_hit",
    title: "Şiş Yedin (Fil / Kale / Vezir)",
    emoji: "🍢",
    color: "#ef4444",
    files: ["ay_sisteydik.mp3", "sisledi_abi.mp3"],
    lines: [
      "Bak ben sana söyleyeyim, ay şişteydik abi!",
      "Adam ilmek ilmek işledi bizi abi! Şişledi, aldı bizi!",
    ],
  },
  {
    id: "castling",
    title: "Rok Attın",
    emoji: "🏰",
    color: "#6366f1",
    files: ["rok.mp3"],
    lines: ["Bak kaşınma bak! Yapmazsan roku, yersin oku!"],
  },
  {
    id: "opp_castling",
    title: "Rakip Rok Attı (Gemileri Yaktı)",
    emoji: "⛵",
    color: "#6366f1",
    files: ["gemileri_yakti.mp3"],
    lines: ["Aa rok attı, rok attı! O gemileri yaktı!"],
  },
  {
    id: "heavy_material_down",
    title: "6+ Puan Geri Düştün",
    emoji: "🤯",
    color: "#ef4444",
    files: ["oglum_bittik.mp3"],
    lines: ["Oğlum bittik biz ya! Bu 1600 falan değil ya, bu 2600!"],
  },
  {
    id: "checkmate_loss",
    title: "Mat Oldun (Kayıp)",
    emoji: "💀",
    color: "#ef4444",
    files: ["kayip.mp3", "boyle_sans_olmaz.mp3"],
    lines: [
      "Mat olduk, mat etti adam bizi! Tamam terk...",
      "Böyle şans olmaz abi! Mat olduk değil mi?",
    ],
  },
];

window.YE_EVENTS_MAP = Object.fromEntries(window.YE_EVENTS.map((e) => [e.id, e]));
