
import './style.css';
import { createWorker } from 'tesseract.js';

const uploadInput = document.getElementById('upload');
const progressBar = document.getElementById('progress');
const progressSection = document.querySelector('.progress-section');
const progressText = document.getElementById('progress-text');
const outputTextarea = document.getElementById('output');
const imagePreview = document.getElementById('image-preview');
const statsDiv = document.getElementById('stats');

let worker = null;

async function initWorker() {
    worker = await createWorker('tur+eng', 1, {
        logger: (m) => {
            if (m.status === 'recognizing text') {
                const progress = Math.round(m.progress * 100);
                progressBar.value = progress;
                progressText.textContent = `İşleniyor... ${progress}%`;
            }
        },
    });
}

uploadInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
        alert('Lütfen bir görüntü dosyası seçin!');
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        imagePreview.innerHTML = `<img src="${event.target.result}" alt="Preview" />`;
        imagePreview.classList.add('active');
    };
    reader.readAsDataURL(file);

    try {
        outputTextarea.value = '';
        statsDiv.classList.remove('active');
        progressSection.classList.add('active');

        progressBar.value = 0;
        progressText.textContent = 'Başlatılıyor...';

        await new Promise(resolve => setTimeout(resolve, 50));

        if (!worker) {
            await initWorker();
        }

        const { data } = await worker.recognize(file);
        const detectedText = data.text || 'Metin bulunamadı.';

        const stats = [];

        if (data.confidence !== undefined) {
            stats.push(`Güven: ${data.confidence.toFixed(1)}%`);
        }

        if (data.words && data.words.length > 0) {
            stats.push(`Kelime: ${data.words.length}`);
        }

        if (data.lines && data.lines.length > 0) {
            stats.push(`Satır: ${data.lines.length}`);
        }

        if (data.paragraphs && data.paragraphs.length > 0) {
            stats.push(`Paragraf: ${data.paragraphs.length}`);
        }

        if (data.blocks && data.blocks.length > 0) {
            stats.push(`Blok: ${data.blocks.length}`);
        }

        const charCount = detectedText.replace(/\s/g, '').length;
        if (charCount > 0) {
            stats.push(`Karakter: ${charCount}`);
        }

        if (stats.length > 0) {
            statsDiv.textContent = stats.join(' • ');
            statsDiv.classList.add('active');
        }

        outputTextarea.value = detectedText;

        progressBar.value = 100;
        progressText.textContent = '✅ Tamamlandı!';

    } catch (error) {
        console.error('OCR hatası:', error);
        outputTextarea.value = `Hata oluştu: ${error.message}`;
        progressText.textContent = '❌ Hata oluştu!';
    }
});