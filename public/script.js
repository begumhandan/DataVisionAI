
const uploadBtn = document.getElementById('uploadBtn');
const generateBtn = document.getElementById('generateBtn');
const csvFileInput = document.getElementById('csvFile');
const separatorSelect = document.getElementById('separator');
const chartControls = document.getElementById('chartControls');
const xAxisSelect = document.getElementById('xAxis');
const yAxisSelect = document.getElementById('yAxis');
// const colorAxisSelect = document.getElementById('colorAxis'); // Removed
const chartTypeSelect = document.getElementById('chartType');
const chartImage = document.getElementById('chartImage');
const canvasContainer = document.getElementById('canvas-container');
const loadingIndicator = document.getElementById('loading');
const placeholderText = document.querySelector('.placeholder-text');
const actionBar = document.getElementById('actionBar');
const downloadLink = document.getElementById('downloadLink');

// Upload Handler
uploadBtn.addEventListener('click', async () => {
    const file = csvFileInput.files[0];
    if (!file) {
        alert("Lütfen bir CSV dosyası seçin.");
        return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('separator', separatorSelect.value);

    try {
        uploadBtn.innerText = "Yükleniyor...";
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();

        if (data.columns && data.columns.length > 0) {
            populateDropdowns(data.columns, data.types);
            chartControls.classList.remove('locked');
            uploadBtn.innerText = "Yüklendi ✓";

            // Auto-select smart defaults if names match common patterns
            // autoSelectDefaults(data.columns); // Override with AI Logic below

            // AI Recommendation & Auto-Config
            if (data.recommendedChart) {
                chartTypeSelect.value = data.recommendedChart;

                // Apply Axes
                if (data.recommendedX) xAxisSelect.value = data.recommendedX;
                if (data.recommendedY) yAxisSelect.value = data.recommendedY;
                // if (data.recommendedColor) colorAxisSelect.value = data.recommendedColor;

                // Explicit Notification
                const notification = document.createElement('div');
                notification.style.position = 'fixed';
                notification.style.top = '20px';
                notification.style.right = '20px';
                notification.style.background = 'rgba(100, 255, 218, 0.9)';
                notification.style.color = '#0a192f';
                notification.style.padding = '20px';
                notification.style.borderRadius = '8px';
                notification.style.zIndex = '1000';
                notification.style.boxShadow = '0 5px 15px rgba(0,0,0,0.3)';
                notification.innerHTML = `
                    <div style="font-weight: bold; margin-bottom: 5px; font-size: 1.1rem;">🤖 AI Analizi Tamamlandı</div>
                    <div>Önerilen Grafik: <b>${data.recommendedChart.toUpperCase()}</b></div>
                    <div style="font-size: 0.85rem; margin-top: 5px; opacity: 0.8;">
                        X: ${data.recommendedX || '-'} <br>
                        Y: ${data.recommendedY || '-'}
                    </div>
                `;

                document.body.appendChild(notification);

                // Highlight Dropdowns
                [chartTypeSelect, xAxisSelect, yAxisSelect].forEach(el => {
                    el.style.border = "2px solid #64ffda";
                    el.style.boxShadow = "0 0 10px rgba(100, 255, 218, 0.3)";
                });

                setTimeout(() => {
                    notification.style.opacity = '0';
                    setTimeout(() => notification.remove(), 500);

                    [chartTypeSelect, xAxisSelect, yAxisSelect].forEach(el => {
                        el.style.border = "1px solid rgba(255, 255, 255, 0.1)";
                        el.style.boxShadow = "none";
                    });
                }, 5000);
            }
        } else {
            alert("CSV okunamadı veya boş.");
            uploadBtn.innerText = "Veriyi Yükle";
        }
    } catch (error) {
        console.error(error);
        alert("Yükleme hatası.");
        uploadBtn.innerText = "Veriyi Yükle";
    }
});

function populateDropdowns(columns, types) {
    xAxisSelect.innerHTML = '';
    yAxisSelect.innerHTML = '';
    // colorAxisSelect.innerHTML = '<option value="None">Seçiniz (Opsiyonel)</option>';

    columns.forEach(col => {
        const type = types[col];

        // Add to all initially, but we could filter
        const optionX = new Option(`${col} (${type})`, col);
        xAxisSelect.add(optionX);

        const optionY = new Option(`${col} (${type})`, col);
        yAxisSelect.add(optionY);

        // const optionColor = new Option(`${col}`, col);
        // colorAxisSelect.add(optionColor);
    });
}

// Generate Handler
generateBtn.addEventListener('click', async () => {
    const chartType = chartTypeSelect.value;
    const xColumn = xAxisSelect.value;
    const yColumn = yAxisSelect.value;
    const colorColumn = "None"; // Fixed to None

    if (!xColumn || !yColumn) {
        alert("Lütfen X ve Y eksenlerini seçin.");
        return;
    }

    // UI Updates
    placeholderText.classList.add('hidden');
    chartImage.classList.add('hidden');
    loadingIndicator.classList.remove('hidden');
    actionBar.classList.add('hidden');

    try {
        const response = await fetch('/plot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chartType, xColumn, yColumn, colorColumn })
        });

        const data = await response.json();

        if (data.success) {
            // Update Image
            const timestamp = new Date().getTime();
            chartImage.src = `${data.imagePath}?t=${timestamp}`;
            chartImage.onload = () => {
                loadingIndicator.classList.add('hidden');
                chartImage.classList.remove('hidden');
                actionBar.classList.remove('hidden');
            };

            // Update Download Link
            downloadLink.href = `${data.imagePath}?t=${timestamp}`;
        } else {
            console.error(data.details);
            alert("Grafik oluşturulamadı: " + (data.error || "Bilinmeyen hata"));
            loadingIndicator.classList.add('hidden');
            placeholderText.classList.remove('hidden');
        }
    } catch (error) {
        console.error(error);
        alert("Sunucu hatası.");
        loadingIndicator.classList.add('hidden');
        placeholderText.classList.remove('hidden');
    }
});
