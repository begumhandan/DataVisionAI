const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { exec } = require('child_process');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.static('public'));
app.use(express.json());

// Configure Multer for file upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, './');
    },
    filename: function (req, file, cb) {
        cb(null, 'input.csv');
    }
});

const upload = multer({ storage: storage });

// Helper to determine primitive type
function inferType(value) {
    if (!value || value.trim() === '') return null;
    if (!isNaN(value) && value.trim() !== '') return 'numeric';

    // Date parsing improvements
    // Matches YYYY-MM-DD, DD/MM/YYYY, DD.MM.YYYY
    if (value.length > 5 && (value.includes('-') || value.includes('/') || value.includes('.'))) {
        const timestamp = Date.parse(value.replace(/\./g, '/')); // Replace dots with slashes for JS parser
        if (!isNaN(timestamp)) return 'datetime';
    }

    return 'string';
}

// 1. Upload Endpoint
app.post('/upload', upload.single('file'), (req, res) => {
    const results = [];
    const headers = [];

    fs.createReadStream('input.csv')
        .pipe(csv({ separator: req.body.separator || ',' }))
        .on('headers', (headerList) => {
            headerList.forEach(h => headers.push(h));
        })
        .on('data', (data) => results.push(data))
        .on('end', () => {
            if (results.length === 0) {
                return res.json({ columns: [], types: {} });
            }

            // 1. Sütun Analizi (İlk 20 satıra bakarak)
            const columnTypes = {};
            const sampleSize = Math.min(results.length, 20);

            headers.forEach(col => {
                let numericCount = 0;
                let dateCount = 0;
                let stringValues = [];
                let definedCount = 0;

                for (let i = 0; i < sampleSize; i++) {
                    const val = results[i][col];
                    const type = inferType(val);

                    if (type) definedCount++;
                    if (type === 'numeric') numericCount++;
                    if (type === 'datetime') dateCount++;
                    if (type === 'string') stringValues.push(val);
                }

                // Majority voting logic
                if (definedCount === 0) {
                    columnTypes[col] = 'text'; // Default to text if all empty
                } else if (dateCount / definedCount > 0.8) {
                    columnTypes[col] = 'datetime';
                } else if (numericCount / definedCount > 0.8) {
                    columnTypes[col] = 'numeric';
                } else {
                    // Categorical vs Text distinction
                    // Simple heuristic: Average length & Unique ratio
                    const avgLen = stringValues.reduce((a, b) => a + b.length, 0) / (stringValues.length || 1);
                    const uniqueCount = new Set(stringValues).size;

                    // If short entries and some repetition -> categorical
                    // If long entries -> text
                    if (avgLen > 50) {
                        columnTypes[col] = 'text';
                    } else {
                        columnTypes[col] = 'categorical';
                    }
                }
            });

            // 2. Grafik Önerme Motoru (Kurallara göre)
            const suggestions = [];
            const cols = Object.keys(columnTypes);

            const dateCols = cols.filter(c => columnTypes[c] === 'datetime');
            const numCols = cols.filter(c => columnTypes[c] === 'numeric');
            const catCols = cols.filter(c => columnTypes[c] === 'categorical');

            // Kural 1: datetime + numeric
            if (dateCols.length > 0 && numCols.length > 0) {
                suggestions.push({ type: 'line', priority: 10 });
                suggestions.push({ type: 'area', priority: 8 });
                suggestions.push({ type: 'stacked_area', priority: 6 });
            }

            // Kural 2: categorical + numeric
            if (catCols.length > 0 && numCols.length > 0) {
                suggestions.push({ type: 'bar', priority: 9 });
                suggestions.push({ type: 'donut', priority: 5 });
                suggestions.push({ type: 'boxplot', priority: 4 });

                if (catCols.length >= 2) {
                    suggestions.push({ type: 'grouped_bar', priority: 7 });
                }
            }

            // Kural 3: 2+ numeric
            if (numCols.length >= 2) {
                suggestions.push({ type: 'scatter', priority: 8 });
                suggestions.push({ type: 'bubble', priority: 6 });
            }

            // Kural 4: 1 numeric
            if (numCols.length === 1) {
                suggestions.push({ type: 'histogram', priority: 7 });
            }

            // Kural 5: 2+ categorical
            if (catCols.length >= 2) {
                suggestions.push({ type: 'heatmap', priority: 7 });
                // grouped_bar already handled in Rule 2 logic roughly, but adding here if not present
                if (!suggestions.find(s => s.type === 'grouped_bar')) {
                    suggestions.push({ type: 'grouped_bar', priority: 6 });
                }
            }

            // Sıralama ve Seçme (Top 5)
            // Remove duplicates, keep highest priority
            const uniqueSuggestions = {};
            suggestions.forEach(s => {
                if (!uniqueSuggestions[s.type] || uniqueSuggestions[s.type].priority < s.priority) {
                    uniqueSuggestions[s.type] = s;
                }
            });

            const sortedCharts = Object.values(uniqueSuggestions)
                .sort((a, b) => b.priority - a.priority)
                .map(s => s.type)
                .slice(0, 5);

            // 3. Eksen Önerme (Seçilen grafiğe göre)
            const bestChart = sortedCharts[0];
            let recX = null;
            let recY = null;
            let recColor = 'None';

            if (['line', 'area', 'stacked_area'].includes(bestChart)) {
                recX = dateCols[0] || catCols[0];
                recY = numCols[0];
                recColor = catCols[0] || 'None';
            } else if (['bar', 'donut', 'pie', 'boxplot'].includes(bestChart)) {
                recX = catCols[0];
                recY = numCols[0];
                recColor = (bestChart === 'bar' && catCols.length > 1) ? catCols[1] : (catCols[0] || 'None');
            } else if (['grouped_bar'].includes(bestChart)) {
                recX = catCols[0];
                recY = numCols[0];
                recColor = catCols[1] || catCols[0];
            } else if (['scatter', 'bubble'].includes(bestChart)) {
                recX = numCols[0];
                recY = numCols[1] || numCols[0];
                recColor = catCols[0] || 'None';
            } else if (bestChart === 'heatmap') {
                recX = catCols[0];
                recY = catCols[1] || dateCols[0];
                recColor = numCols[0]; // Heatmap intensity
            } else if (bestChart === 'histogram') {
                recX = numCols[0];
                recColor = catCols[0] || 'None';
            }

            res.json({
                columns: headers,
                types: columnTypes,
                recommendedChart: bestChart,
                recommendedX: recX,
                recommendedY: recY,
                recommendedColor: recColor,
                allRecommendations: sortedCharts,
                summary: "AI Classification & Axis Recommendation Complete"
            });
        });
});

// 2. Plot Endpoint
app.post('/plot', (req, res) => {
    const { chartType, xColumn, yColumn, colorColumn } = req.body;

    const x = xColumn || 'Tarih';
    const y = yColumn || 'Satis_Miktari';
    const color = colorColumn || 'Kategori';
    const type = chartType || 'line';

    const command = `python plot.py "${x}" "${y}" "${color}" "${type}"`;

    console.log(`Executing: ${command}`);

    exec(command, (error, stdout, stderr) => {
        if (error) {
            console.error(`exec error: ${error}`);
            console.error(`stderr: ${stderr}`);
            return res.status(500).json({ error: "Plot Generation Failed", details: stderr });
        }

        console.log(`stdout: ${stdout}`);
        res.json({
            success: true,
            imagePath: '/chart_output.png',
            timestamp: Date.now()
        });
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
