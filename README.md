# Yapay Zeka Destekli Veri Görselleştirme Uygulaması

Bu proje, **Dr. Öğr. Üyesi Nurettin Şenyer ve Arş. Gör. Ömer Durmuş danışmanlığında geliştirdiğim**, kullanıcıların yüklediği veri setlerini otomatik analiz eden ve en uygun grafik türlerini öneren yapay zeka tabanlı bir veri görselleştirme platformudur.

## � Amaç

Bu projedeki temel amaç, kullanıcıların veri analizi sürecini hızlandırmak ve sezgisel bir görselleştirme öneri sistemi geliştirmektir.

## �🚀 Özellikler

- 📁 CSV dosyası yükleme  
- 🤖 AI destekli kolon türü analizi (numeric, categorical, datetime)  
- 📊 Veri yapısına göre otomatik grafik önerileri  
- 🎚 X/Y ekseni otomatik seçim  
- 🌈 Grafik türleri: line, bar, scatter, donut, area, heatmap, histogram, boxplot, bubble, grouped bar  
- 🎨 Modern dark-mode dashboard UI  
- 🧠 Backend → Node.js + Express  
- 📈 Grafik üretimi → Chart.js + R (ggplot2)

## 🧩 Mimari

- **Frontend:** React / HTML+CSS+JS (Dark Dashboard)  
- **Backend:** Node.js + Express, Multer  
- **R Script:** ggplot2 ile çizim + PNG çıktısı  

## 📦 Kurulum

Proje bağımlılıklarını yüklemek ve başlatmak için:

```bash
npm install
npm run dev
```

### R için Gerekli Paketler

Grafik çizimlerinin (ggplot2) sorunsuz çalışması için R ortamında aşağıdaki paketlerin yüklü olması gerekir:

```r
install.packages("ggplot2")
install.packages("dplyr")
install.packages("lubridate")
```

## 📹 Demo Videosu

Projeyi çalışırken görmek için demo videosunu izleyebilirsiniz:

[YouTube Demo Videosu](https://www.youtube.com/watch?v=0XgBv3H-p7I)
