# Cevaba Dikkat

Türkçe açık uçlu bilimsel öğrenci cevaplarını, açıklanabilir bir prototip yaklaşımıyla sıralayan yerel web uygulaması.

## Çalıştırma

İki ayrı terminal açın.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

```bash
cd frontend
npm install
npm run dev
```

Arayüz: `http://localhost:5173`  
API dokümantasyonu: `http://localhost:8000/docs`

İlk değerlendirmede üç yerel model Hugging Face'ten indirilir; bu nedenle ilk gerçek analiz ağ hızına göre uzun sürebilir. `requirements.txt`, NVIDIA GPU bulunmayan bilgisayarlar için CPU-uyumlu PyTorch sürümünü kurar.

- `dbmdz/bert-base-turkish-128k-cased`: attention kullanmadan cümle doğallığı için MLM sinyali
- `helizac/pair-acceptability-turkish-large`: ikinci kabul-edilebilirlik denetimi
- `emrecan/bert-base-turkish-cased-allnli_tr`: doğru cevap–öğrenci cümlesi NLI karşılaştırması

Bir model yüklenemezse yalnızca onun sinyali atlanır ve sonuç ayrıntısında açıkça not edilir; sistem bu hatayı doğruluk sonucu gibi sunmaz.

## Puanlama

- **Kalite kapısı:** Öğrenci yanıtı cümlelere bölünür. MLM ve kabul-edilebilirlik sinyali birlikte düşük olan cümle NLI'a gönderilmez.
- **T — Terminoloji:** Öğretmen terimlerinin lemma + n-gram kapsaması. Ağırlıklar: `0.33`, `0.66`, `1.00`. Formül değişmeden `T = bulunan ağırlık / toplam ağırlık × 100` olarak kalır.
- **N — NLI etkisi:** Öğretmenin doğru cevabı öncül, her öğrenci cümlesi hipotezdir. Doğrulama `+p`, nötr `0`, çelişki `−p` etkisi verir. Bir çelişki varsa en güçlü çelişki baskın uygulanır.
- **S — Final:** `clip(0, 100, 0.30 × T + 0.70 × N)`.

Bu uygulama öğretmenin kararını destekleyen deneysel bir sistemdir; kesin bilimsel doğruluk veya öğrencinin yeteneği hakkında hüküm vermez.

## Test ve üretim derlemesi

```bash
PYTHONPATH=backend python3 -m unittest discover -s backend/tests -v
cd frontend && npm run build
```

## Mevcut sınırlar

Türkçe lemma katmanı, harici Java servis gerektirmeden uygulamayı çalıştırabilmek için hafif ve deterministik bir ek-normalizasyonu kullanır. Üretim/araştırma değerlendirmesinde bu modülün Zemberek gibi tam bir Türkçe morfolojik analiz servisiyle değiştirilmesi önerilir; bunun için `backend/app/text.py` bağımsız tutulmuştur.

NLI yalnızca öğretmenin girdiği doğru cevabın kapsadığı iddiaları karşılaştırabilir. Bu nedenle doğru cevap kısa, açık ve cevaplanması beklenen bilimsel ilişkiyi içerecek biçimde yazılmalıdır.
