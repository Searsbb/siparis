#!/usr/bin/env python3
"""siparis-guvenlik / tara.py

Sipariş sistemi reposunu (Searsbb/siparis) yerelde, salt okunur tarar.
- İnternete çıkmaz, hiçbir dosyayı değiştirmez, sadece Python standart kütüphanesi.
- Sır (anahtar, token) bulursa değerini YAZDIRMAZ; türünü, yerini ve maskeli önizlemesini verir.

Kullanım:
  python3 -I tara.py REPO_KLASORU                      # Türkçe rapor
  python3 -I tara.py REPO_KLASORU --json sonuc.json    # raporu ayrıca JSON kaydet
  python3 -I tara.py REPO_KLASORU --onceki eski.json   # önceki taramayla karşılaştır
Çıkış kodu: kritik ya da yüksek bulgu varsa 1, yoksa 0.
"""
import argparse, hashlib, json, os, re, sys

UZANTI = {".gs", ".js", ".mjs", ".ts", ".html", ".htm", ".json", ".css", ".md", ".txt",
          ".yml", ".yaml", ".env", ".py", ".php", ".toml", ".ini", ".cfg"}
ATLA_KLASOR = {".git", "node_modules", "dist", "build", ".cache", "__pycache__", "vendor"}
MAX_BOYUT = 2_000_000
KUCUK = {"KRİTİK": "kritik", "YÜKSEK": "yüksek", "ORTA": "orta", "DÜŞÜK": "düşük", "BİLGİ": "bilgi"}
SIRA = {"KRİTİK": 0, "YÜKSEK": 1, "ORTA": 2, "DÜŞÜK": 3, "BİLGİ": 4}

# Kişisel / gizli müşteri alanları (kod içinde değişken ya da alan adı olarak)
PII = r"(vergi[_ ]?(no|num|kimlik)?|vkn|tckn|tc[_ ]?kimlik|tc_?no|kimlik[_ ]?no|tax[_ ]?id|iban)"

# innerHTML'e basılınca XSS'e yol açabilecek müşteri metni alanları ve kaçış fonksiyonları
MUSTERI_ALAN = r"(?i)\.(ad|adi|adı|firma|firmaAdi|unvan|isim|not|notu|aciklama|açıklama|adres|mesaj|yorum|telefon|tel|eposta|email|name|title|note|address|message)\b|\b(firma|unvan|isim|adres)\b"
KACIS = r"(esc|kacis|kaçış|escapeHtml|escapeHTML|htmlEsc|temizle|sanitize|DOMPurify\.sanitize|encodeURIComponent)\s*\("
KUTUPHANE = re.compile(r"\.min\.(js|css)$|(^|/)(vendor|lib|libs)/")

SIR_KALIPLARI = [
    ("Google API anahtarı", re.compile(r"AIza[0-9A-Za-z_\-]{35}"), "YÜKSEK"),
    ("Özel anahtar (private key)", re.compile(r"-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----"), "KRİTİK"),
    ("Google servis hesabı anahtarı", re.compile(r"\"type\"\s*:\s*\"service_account\""), "KRİTİK"),
    ("GitHub token", re.compile(r"\b(ghp|gho|ghs|ghu|github_pat)_[0-9A-Za-z_]{20,}"), "KRİTİK"),
    ("Slack token", re.compile(r"\bxox[baprs]-[0-9A-Za-z-]{10,}"), "YÜKSEK"),
    ("Google OAuth istemci sırrı", re.compile(r"GOCSPX-[0-9A-Za-z_\-]{20,}"), "KRİTİK"),
    ("Telegram bot token", re.compile(r"\b\d{8,10}:[0-9A-Za-z_\-]{35}\b"), "YÜKSEK"),
    ("Koda gömülü parola / sır / token",
     re.compile(r"(?i)\b(password|parola|sifre|şifre|secret|sir|api[_-]?key|token|bearer)\b\s*[:=]\s*['\"]([^'\"\s]{8,})['\"]"),
     "YÜKSEK"),
]
# Sahte / örnek değerler (yanlış alarm vermemek için)
ORNEK = re.compile(r"(?i)(xxx|example|ornek|örnek|your[_-]|changeme|placeholder|dummy|test|<.+>|\$\{|process\.env|PropertiesService)")


def maskele(s):
    s = s.strip()
    return (s[:4] + "…" + f"({len(s)} karakter)") if len(s) > 6 else "…"


class Tarayici:
    def __init__(self, kok):
        self.kok = os.path.abspath(kok)
        self.bulgular = []
        self.dis_adresler = {}
        self.dosya_sayisi = 0
        self.html_sayac = {}
        self.kutuphaneler = []

    def ekle(self, seviye, baslik, yol, satir, neden, cozum, kanit=""):
        rel = os.path.relpath(yol, self.kok)
        iz = hashlib.sha1(f"{baslik}|{rel}|{kanit}".encode()).hexdigest()[:10]
        self.bulgular.append(dict(seviye=seviye, baslik=baslik, dosya=rel, satir=satir,
                                  neden=neden, cozum=cozum, iz=iz))

    def dosyalar(self):
        for kok, klasorler, dosyalar in os.walk(self.kok):
            klasorler[:] = [k for k in klasorler if k not in ATLA_KLASOR]
            for d in dosyalar:
                yol = os.path.join(kok, d)
                uz = os.path.splitext(d)[1].lower()
                if (uz in UZANTI or d.startswith(".env") or d == ".clasp.json") and not os.path.islink(yol):
                    try:
                        if os.path.getsize(yol) <= MAX_BOYUT:
                            yield yol
                    except OSError:
                        pass

    def tara(self):
        for yol in self.dosyalar():
            try:
                with open(yol, encoding="utf-8", errors="replace") as f:
                    metin = f.read()
            except OSError:
                continue
            self.dosya_sayisi += 1
            ad = os.path.basename(yol)
            uz = os.path.splitext(ad)[1].lower()
            satirlar = metin.splitlines()
            self.sirlar(yol, satirlar)
            if ad.startswith(".env"):
                self.ekle("YÜKSEK", "Repoda .env dosyası", yol, 1,
                          ".env genelde gerçek anahtar taşır; repo herkese açıksa ya da paylaşılırsa sızar.",
                          ".env'i repodan çıkar, .gitignore'a ekle; içindeki anahtarları yenile.", ad)
            if ad == ".clasp.json" or ad == ".clasprc.json":
                if ad == ".clasprc.json":
                    self.ekle("KRİTİK", "clasp oturum dosyası repoda", yol, 1,
                              ".clasprc.json Google hesabının oturum (refresh) token'ını taşır; ele geçen hesaba girer.",
                              "Dosyayı sil, .gitignore'a ekle, Google hesabında 'Üçüncü taraf erişimi'nden clasp iznini kaldırıp yeniden bağlan.", ad)
            if ad == "appsscript.json":
                self.manifest(yol, metin)
            rel = os.path.relpath(yol, self.kok).replace(os.sep, "/")
            if uz in (".gs", ".js", ".mjs", ".ts", ".html", ".htm"):
                if KUTUPHANE.search(rel):
                    surum = re.search(r"v?(\d+\.\d+\.\d+)", metin[:4000])
                    self.kutuphaneler.append((rel, surum.group(1) if surum else "sürüm bulunamadı"))
                else:
                    self.kod(yol, satirlar, uz, metin)

    # ---- sırlar
    def sirlar(self, yol, satirlar):
        for i, s in enumerate(satirlar, 1):
            ozel_bulundu = False
            for ad, kalip, sev in SIR_KALIPLARI:
                m = kalip.search(s)
                if not m:
                    continue
                if ad.startswith("Koda gömülü") and ozel_bulundu:
                    continue
                ozel_bulundu = True
                deger = m.group(m.lastindex) if m.lastindex else m.group(0)
                if ORNEK.search(s) and ad.startswith("Koda gömülü"):
                    continue
                self.ekle(sev, f"Sır kodda: {ad}", yol, i,
                          "Kodda duran anahtar, repoyu ya da yayınlanan sayfayı gören herkese açıktır. Silmek yetmez: git geçmişinde kalır.",
                          "Değeri Apps Script'te PropertiesService.getScriptProperties() içine taşı, koddan kaldır ve anahtarı sağlayıcıda YENİLE (eskisi yanmış sayılır).",
                          f"{ad}:{maskele(deger)}")

    # ---- appsscript.json
    def manifest(self, yol, metin):
        try:
            m = json.loads(metin)
        except ValueError:
            self.ekle("DÜŞÜK", "appsscript.json okunamadı", yol, 1, "JSON bozuk.", "Dosyayı düzelt.")
            return
        web = m.get("webapp") or {}
        erisim = web.get("access", "")
        calistir = web.get("executeAs", "")
        if erisim in ("ANYONE_ANONYMOUS", "ANYONE"):
            sev = "ORTA" if calistir == "USER_DEPLOYING" else "BİLGİ"
            self.ekle(sev, f"Web uygulaması herkese açık ({erisim}, {calistir or 'executeAs yok'})", yol, 1,
                      "Adresi bilen herkes doGet/doPost'u çağırabilir ve kod SENİN hesabınla, senin Sheet'ine yazar. Müşteri sipariş formu için gerekli olabilir; o zaman her istek doğrulanmalı.",
                      "doPost'ta: alanları beyaz listeyle doğrula, uzunluk sınırı koy, LockService kullan, panel/okuma işlemlerini ayrı ve gizli bir doğrulamaya (Script Properties'teki gizli anahtar ya da ayrı, sadece sana açık dağıtım) bağla.",
                      erisim + calistir)
        kapsamlar = m.get("oauthScopes")
        if not kapsamlar:
            self.ekle("ORTA", "OAuth kapsamları tanımlanmamış", yol, 1,
                      "Kapsam yazılmazsa Apps Script koddan tahmin eder ve çoğu zaman gerekenden geniş izin ister (ör. tüm Drive).",
                      "appsscript.json'a 'oauthScopes' ekle, sadece gerekeni yaz (ör. spreadsheets.currentonly ya da tek Sheet için spreadsheets).")
        else:
            genis = {
                "https://www.googleapis.com/auth/drive": "Tüm Drive dosyaları",
                "https://mail.google.com/": "Tüm Gmail",
                "https://www.googleapis.com/auth/gmail.modify": "Gmail değiştirme",
                "https://www.googleapis.com/auth/script.external_request": "İnternete istek atma",
                "https://www.googleapis.com/auth/script.send_mail": "Senin adına e-posta gönderme",
            }
            for k in kapsamlar:
                if k in genis:
                    self.ekle("DÜŞÜK" if "external_request" in k or "send_mail" in k else "ORTA",
                              f"Geniş izin: {genis[k]}", yol, 1,
                              "Kod ele geçirilir ya da hatalı çalışırsa bu iznin tamamı kullanılabilir.",
                              "Gerçekten gerekmiyorsa kaldır; gerekiyorsa neden gerektiğini kodda yorumla.", k)

    # ---- kod
    def kod(self, yol, satirlar, uz, metin):
        doPost = re.search(r"function\s+doPost\s*\(", metin)
        doGet = re.search(r"function\s+doGet\s*\(", metin)
        if doPost or doGet:
            dogrulama = re.search(r"(?i)(token|gizli|secret|imza|signature|hmac|getScriptProperties|anahtar|apikey|sifre|şifre|password)", metin)
            if not dogrulama:
                no = metin[: (doPost or doGet).start()].count("\n") + 1
                self.ekle("ORTA", "doPost/doGet'te kimlik ya da anahtar kontrolü görünmüyor", yol, no,
                          "Herkese açık web uygulamasında bu fonksiyonlar adresi bilen herkes tarafından çağrılabilir. Sipariş kabul etmek için bu normal olabilir; ama panel verisini OKUYAN ya da değiştiren bir yol varsa veri sızar.",
                          "Sipariş kaydı dışındaki her işlemi (liste, Excel, silme) gizli bir anahtarla koru; okuma yolu müşteri tarafına hiç açılmasın.")
            if doPost and re.search(r"(appendRow|setValue|setValues)", metin) and not re.search(r"LockService", metin):
                no = metin[: doPost.start()].count("\n") + 1
                self.ekle("DÜŞÜK", "Sheet'e yazarken kilit (LockService) yok", yol, no,
                          "Aynı anda gelen iki sipariş satırları karıştırabilir ya da birini ezebilir.",
                          "doPost başında LockService.getScriptLock().waitLock(10000), sonunda releaseLock().")
        formul_koruma = re.search(r"""(\^\[=\+\-@\]|\[=\+\-@\]|startsWith\(['"]=|charAt\(0\)\s*===?\s*['"]=|'\\''|"'"\s*\+)""", metin)
        html_dosyasi = uz in (".html", ".htm")
        for i, s in enumerate(satirlar, 1):
            sl = s.strip()
            if sl.startswith("//") or sl.startswith("*"):
                continue
            if re.search(r"(appendRow|setValues?|setFormula)\s*\(", s) and re.search(r"(e\.parameter|postData|JSON\.parse|veri\.|data\.|payload|req)", s) and not formul_koruma:
                self.ekle("ORTA", "Formül enjeksiyonu riski (Sheet'e ham kullanıcı verisi)", yol, i,
                          "Müşteri bir alana '=IMPORTXML(...)' ya da '=HYPERLINK(...)' yazarsa Sheet bunu formül olarak çalıştırır; panelden Excel alınca da çalışabilir.",
                          "Yazmadan önce = + - @ ile başlayan metnin başına tek tırnak (') ekle; sayı alanlarını sayıya çevir.", sl[:60])
            if html_dosyasi and "<?!=" in s:
                self.ekle("YÜKSEK", "Kaçışsız HTML basma (<?!= ... ?>)", yol, i,
                          "<?!= değeri olduğu gibi sayfaya basar; içinde müşterinin yazdığı metin varsa sayfada kod çalıştırılabilir (XSS).",
                          "Kullanıcı verisi için <?= ... ?> kullan; <?!= sadece kendi include() çıktın için kalsın.", sl[:60])
            if re.search(r"XFrameOptionsMode\.ALLOWALL", s):
                self.ekle("DÜŞÜK", "Sayfa başka sitelere gömülebilir (ALLOWALL)", yol, i,
                          "Başka bir site paneli görünmez bir çerçeveye koyup tıklama tuzağı kurabilir.",
                          "Gerçekten gömülmesi gerekmiyorsa bu satırı kaldır.")
            if re.search(r"\.(innerHTML|outerHTML|insertAdjacentHTML)", s):
                riskli = [ifade for ifade in re.findall(r"\$\{([^{}]*)\}", s)
                          if re.search(MUSTERI_ALAN, ifade) and not re.match(KACIS, ifade.strip())]
                riskli += [m.group(1) for m in re.finditer(r"\+\s*([A-Za-z_$][\w$.]*)", s)
                           if re.search(MUSTERI_ALAN, m.group(1))]
                if riskli:
                    self.ekle("ORTA", "Müşteri metni kaçışsız HTML'e basılıyor olabilir", yol, i,
                              "Firma adı, not ya da adres gibi müşterinin yazdığı bir alan kaçış fonksiyonundan geçmeden sayfaya basılıyor görünüyor. İçine <script> ya da <img onerror=…> yazılırsa sayfada (panelde) kod çalışır (XSS).",
                              "Alanı esc(...) içine al ya da textContent kullan. Alan sayı/tarih gibi güvenli bir değerse bu uyarıyı yok say.",
                              ",".join(sorted(set(r.strip() for r in riskli)))[:80])
                else:
                    self.html_sayac[os.path.relpath(yol, self.kok)] = self.html_sayac.get(os.path.relpath(yol, self.kok), 0) + 1
            if re.search(r"\b(eval|new Function)\s*\(", s):
                self.ekle("YÜKSEK", "eval / new Function", yol, i,
                          "Dışarıdan gelen metin çalıştırılabilir.", "Kaldır; JSON için JSON.parse kullan.", sl[:60])
            m = re.search(r"<script[^>]+src=['\"](https?://[^'\"]+)['\"][^>]*>", s, re.I)
            if m and "integrity=" not in s:
                self.ekle("DÜŞÜK", "Dış script bütünlük (SRI) kontrolsüz", yol, i,
                          "O sunucu ele geçerse senin sayfanda istediği kodu çalıştırır; panelde bu tüm müşteri verisi demek.",
                          "Sürüm sabitle ve integrity=\"sha384-…\" crossorigin=\"anonymous\" ekle, ya da dosyayı repoya koy.", m.group(1))
            for m in re.finditer(r"https?://([A-Za-z0-9.\-]+)", s):
                self.dis_adresler.setdefault(m.group(1).lower(), set()).add(os.path.relpath(yol, self.kok))
            if re.search(r"(localStorage|sessionStorage)\.setItem", s) and re.search(PII, s, re.I):
                self.ekle("YÜKSEK", "Kişisel veri tarayıcı deposunda", yol, i,
                          "localStorage'daki vergi/TC numarası aynı cihazı kullanan herkesin ve sayfadaki her scriptin erişimindedir.",
                          "Bu alanları tarayıcıda saklama; gerekiyorsa sadece sunucuda (Sheet) tut.", sl[:60])
            if re.search(r"(wa\.me|whatsapp\.com|\?[^'\"]*=|encodeURIComponent)", s) and re.search(PII, s, re.I):
                self.ekle("ORTA", "Kişisel veri adres (URL) içinde olabilir", yol, i,
                          "Adreste duran bilgi tarayıcı geçmişine, sunucu kayıtlarına ve Cloudflare loglarına yazılır.",
                          "Vergi/TC numarasını URL'e koyma; gerekiyorsa POST gövdesinde gönder.", sl[:60])
            if re.search(r"(Logger\.log|console\.(log|info|warn|error))\s*\(", s) and re.search(r"(postData|e\.parameter|payload|" + PII + r")", s, re.I):
                self.ekle("ORTA", "Müşteri verisi loglanıyor", yol, i,
                          "Apps Script kayıtları (Executions) ve tarayıcı konsolu ayrı bir yerde, ayrı yetkiyle saklanır; kişisel veri orada unutulur.",
                          "Logda sadece sipariş numarası / alan adı yaz, değeri yazma.", sl[:60])
            if re.search(r"(?i)\bMailApp\.sendEmail|GmailApp\.sendEmail|UrlFetchApp\.fetch", s):
                self.ekle("BİLGİ", "Veri dışarı gönderen çağrı", yol, i,
                          "Bu satır veriyi Google dışına ya da e-postaya taşıyor olabilir; içinde kişisel veri varsa KVKK açısından nereye gittiği bilinmeli.",
                          "Hedefi ve gönderilen alanları kontrol et; vergi/TC numarası gerekmiyorsa gönderme.", sl[:60])

    def rapor(self, onceki=None):
        b = sorted(self.bulgular, key=lambda x: (SIRA[x["seviye"]], x["dosya"], x["satir"]))
        say = {k: sum(1 for x in b if x["seviye"] == k) for k in SIRA}
        print(f"Tarama: {self.dosya_sayisi} dosya, {len(b)} bulgu "
              + ", ".join(f"{v} {KUCUK[k]}" for k, v in say.items() if v)
              + " — yerel, dışarı hiçbir şey gönderilmedi")
        if onceki is not None:
            eski = {x["iz"] for x in onceki}
            yeni = {x["iz"] for x in b}
            print(f"Önceki taramaya göre: {len(eski - yeni)} çözülmüş, {len(eski & yeni)} duruyor, {len(yeni - eski)} yeni")
        print()
        for n, x in enumerate(b, 1):
            yeni_mi = "" if onceki is None or x["iz"] in {y['iz'] for y in onceki} else "  [YENİ]"
            print(f"{n}. [{x['seviye']}] {x['baslik']} — {x['dosya']}:{x['satir']}{yeni_mi}")
            print(f"   Neden: {x['neden']}")
            print(f"   Çözüm: {x['cozum']}")
        if self.html_sayac:
            print("\ninnerHTML kullanılan ama müşteri alanı görünmeyen satırlar (sabit metin, sayı, kaçışlı alan; risk düşük):")
            for d, n in sorted(self.html_sayac.items()):
                print(f"   - {d}: {n} satır")
        if self.kutuphaneler:
            print("\nHazır kütüphaneler (içi taranmadı; sürümü güncel ve resmi kaynaktan mı bak):")
            for d, v in self.kutuphaneler:
                print(f"   - {d} ({v})")
        if self.dis_adresler:
            print("\nKodun konuştuğu dış adresler (beklenmeyen var mı bak):")
            for h in sorted(self.dis_adresler):
                print(f"   - {h}  ({', '.join(sorted(self.dis_adresler[h])[:3])})")
        print("\nNot: Bu tarama kalıp aramasıdır. Bulunmayan sorun 'yok' demek değildir; SKILL.md'deki elle kontrol listesi ayrıca yapılmalı.")
        return b


def main():
    p = argparse.ArgumentParser(description="Sipariş sistemi reposunu yerelde, salt okunur tarar.")
    p.add_argument("repo")
    p.add_argument("--json", help="Bulguları bu dosyaya JSON olarak yaz (repo dışında bir yol ver)")
    p.add_argument("--onceki", help="Önceki taramanın JSON dosyası (karşılaştırma için)")
    a = p.parse_args()
    if not os.path.isdir(a.repo):
        sys.exit(f"Klasör yok: {a.repo}")
    t = Tarayici(a.repo)
    if a.json and os.path.abspath(a.json).startswith(t.kok + os.sep):
        sys.exit("JSON'u repo içine yazmam; repo dışında bir yol ver.")
    t.tara()
    onceki = None
    if a.onceki:
        with open(a.onceki, encoding="utf-8") as f:
            onceki = json.load(f)
    b = t.rapor(onceki)
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(b, f, ensure_ascii=False, indent=1)
    sys.exit(1 if any(x["seviye"] in ("KRİTİK", "YÜKSEK") for x in b) else 0)


if __name__ == "__main__":
    main()
