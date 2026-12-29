Yasin Emrah Yağız (Satranç Dünyam) Ses Klipleri Klasörü
========================================================

Kendi kestiğiniz gerçek Yasin Emrah Yağız ses kliplerini (.mp3) doğrudan bu klasöre
aşağıdaki isimlerle koyabilirsiniz (veya eklenti popup'ındaki "📁 MP3" butonundan
tek tıkla yükleyebilirsiniz):

- catalovski.mp3            -> Çatal (Fork) attığında ("Çatalovski! İşte bu bu!")
- eller_havada_iste_bu.mp3  -> Şah Mat / Kazandığında ("Eller havada! İşte bu, bu, buuu!")
- tupsuz_dalarim.mp3        -> Kale rakibin 7./8. yatayına indiğinde ("Tüpsüz dalarım!")
- benimle_oynama.mp3        -> Maç başlangıcı ("Benimle oynama!")
- vezir_dustu.mp3           -> Rakip veziri yediğinde
- vezir_gitti.mp3           -> Kendi vezirini verdiğinde
- sahbatur_terfi.mp3        -> Piyon vezir olduğunda ("Şahbatur geliyor!")
- gulbatur_sah.mp3          -> Şah çektiğinde ("Gülbatur geliyor!")
- cifte_sah.mp3             -> Çifte şah çektiğinde ("Uyuturum!")
- en_passant.mp3            -> Geçerken alma ("Uyuturum!")
- tas_dustu.mp3             -> Kale yediğinde
- rok.mp3                   -> Rok attığında
- pat.mp3                   -> Pat / Berabere olduğunda
- kayip.mp3                 -> Mat olduğunda

Kendi bilgisayarındaki bir videodan/ses dosyasından FFmpeg ile 1 komutta MP3 kesmek için:
  ffmpeg -ss 00:01:23 -to 00:01:26 -i video.mp4 -vn -acodec libmp3lame -q:a 2 sounds/tupsuz_dalarim.mp3

Not: Bir olay için .mp3 dosyası yoksa eklenti otomatik olarak yerleşik Türkçe
seslendirme (TTS) + efekt + animasyonlu bildirim kullanır.
