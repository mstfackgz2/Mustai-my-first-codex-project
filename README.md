# MustAI

 Proje, kendimi denemek ve gelistirmek icin hazirlanmistir. Bu calisma tamamen Codex ile gelistirilmistir.

## Proje Yapisi

- `Frontend/`: React + Vite tabanli arayuz
- `Backend/`: FastAPI tabanli API, OCR, plaka tespiti ve veritabani katmani

## Ozellikler

- Fotograf yukleyerek plaka tespiti
- Tespit edilen plaka bolgesi uzerinde OCR okuma
- Plaka kayitlari icin basit CRUD yapisi
- Metin analizi ve metin kayitlari icin ayri servis alani
- PostgreSQL ile veri saklama

## Kullanilan Teknolojiler

- Frontend: React, Vite, TypeScript
- Backend: FastAPI, SQLAlchemy, Uvicorn
- Veritabani: PostgreSQL
- Goruntu isleme: OpenCV
- OCR: EasyOCR
- Nesne tespiti: Ultralytics YOLO
- Metin analizi: Hugging Face Transformers

## Kullanilan Modeller

### 1. Plaka Tespit Modeli

- Dosya: `Backend/app/services/plate.pt`
- Altyapi: Ultralytics YOLO
- Amac: Yuklenen fotograf icindeki plaka konumunu bulmak

Model dosyasi repoya dahil degilse su konumlardan biri kullanilabilir:

- `Backend/app/services/plate.pt`
- Proje kokunde `plate.pt`

### 2. Plaka OCR

- Kutuphane: EasyOCR
- Amac: Tespit edilen plaka bolgesinden metni okumak

EasyOCR gerekli agirlik dosyalarini ilk calistirmada otomatik olarak indirir. Bu indirme islemi internet baglantisi gerektirir. Sonraki calistirmalarda onbellekten kullanilir.

### 3. Metin Analizi Modeli

- Model adi: `savasy/bert-base-turkish-sentiment-cased`
- Kaynak: Hugging Face
- Kutuphane: `transformers`
- Amac: Turkce metin duygu analizi yapmak

Bu model backend ilk kez calisirken Hugging Face uzerinden otomatik indirilir. Kod icinde `AutoTokenizer.from_pretrained(...)` ve `AutoModelForSequenceClassification.from_pretrained(...)` kullanilmaktadir.

## Model Indirme Notlari

Projede Hugging Face ve ilgili kutuphaneler uzerinden indirilen modeller vardir:

- `savasy/bert-base-turkish-sentiment-cased` modeli Hugging Face uzerinden otomatik indirilir.
- EasyOCR kendi gerekli model dosyalarini ilk calistirmada otomatik indirir.
- `plate.pt` otomatik indirilen bir model degildir. Elle eklenmesi gerekir.

Eger model indirme islemlerini temiz bir ortamda yeniden yapmak istersen once backend bagimliliklarini kurup uygulamayi calistirman yeterlidir. Internet baglantisi oldugunda gerekli Hugging Face ve EasyOCR dosyalari ilk acilista indirilecektir.

## Klasor Yapisi

```text
Backend/
  app/
    api/
    model/
    schemas/
    services/
  requirements.txt

Frontend/
  src/
  public/
  package.json
```

## Backend Kurulumu

```powershell
cd Backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Varsayilan veritabani baglantisi:

```text
postgresql://postgres:admin@localhost:5432/mustai_db
```

Istersen `DATABASE_URL` environment variable ile degistirebilirsin.

## Frontend Kurulumu

```powershell
cd Frontend
npm install
npm run dev
```

Varsayilan frontend adresi:

```text
http://127.0.0.1:5173
```

## Uretim Icin Build

```powershell
cd Frontend
npm run build
```

## GitHub Icin Notlar

Repoya sunlar dahil edilmemelidir:

- `Backend/venv`
- `Frontend/node_modules`
- `Frontend/dist`
- log dosyalari
- lokal `.db` dosyalari
- model onbellek dosyalari

Bu ignore kurallari repo kokundeki `.gitignore` icinde tanimlanmistir.
