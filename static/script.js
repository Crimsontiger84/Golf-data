const fileInput = document.getElementById('fileInput');
const uploadPrompt = document.getElementById('uploadPrompt');
const previewContainer = document.getElementById('previewContainer');
const imagePreview = document.getElementById('imagePreview');
const analyzeBtn = document.getElementById('analyzeBtn');
const cancelBtn = document.getElementById('cancelBtn');

const uploadSection = document.getElementById('uploadSection');
const loadingSection = document.getElementById('loadingSection');
const resultsSection = document.getElementById('resultsSection');
const errorSection = document.getElementById('errorSection');

let selectedFile = null;

// Handle file selection
fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
        handleFile(e.target.files[0]);
    }
});

// Drag and drop support
uploadSection.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadSection.classList.add('border-emerald-500');
});

uploadSection.addEventListener('dragleave', (e) => {
    e.preventDefault();
    uploadSection.classList.remove('border-emerald-500');
});

uploadSection.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadSection.classList.remove('border-emerald-500');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
    }
});

function handleFile(file) {
    if (!file.type.startsWith('image/')) {
        showError('이미지 파일만 업로드 가능합니다.');
        return;
    }
    
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        uploadPrompt.classList.add('hidden');
        previewContainer.classList.remove('hidden');
        previewContainer.classList.add('flex');
        // Hide file input so it doesn't block buttons
        fileInput.classList.add('hidden');
    };
    reader.readAsDataURL(file);
}

cancelBtn.addEventListener('click', () => {
    fileInput.value = '';
    selectedFile = null;
    uploadPrompt.classList.remove('hidden');
    previewContainer.classList.add('hidden');
    previewContainer.classList.remove('flex');
    fileInput.classList.remove('hidden');
});

analyzeBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    // Show loading
    uploadSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
    loadingSection.classList.add('flex');
    errorSection.classList.add('hidden');

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
        const response = await fetch('/analyze', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`분석 중 오류가 발생했습니다. (${response.status})`);
        }

        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }

        displayResults(data);
        
    } catch (error) {
        showError(error.message || '서버 통신 중 알 수 없는 오류가 발생했습니다.');
    }
});

function displayResults(data) {
    loadingSection.classList.add('hidden');
    loadingSection.classList.remove('flex');
    resultsSection.classList.remove('hidden');

    // Populate summary table
    const tbody = document.getElementById('summaryTableBody');
    tbody.innerHTML = '';
    if (data.summary && Array.isArray(data.summary)) {
        data.summary.forEach((item, index) => {
            const tr = document.createElement('tr');
            tr.className = index % 2 === 0 ? 'bg-gray-800/50' : '';
            tr.innerHTML = `
                <td class="py-3 px-4 font-medium text-gray-200">${item.label}</td>
                <td class="py-3 px-4 text-emerald-400 font-bold">${item.value}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Populate text
    document.getElementById('diagnosisText').textContent = data.diagnosis || '진단 결과가 없습니다.';
    document.getElementById('prescriptionText').textContent = data.prescription || '처방전이 없습니다.';
}

function showError(message) {
    loadingSection.classList.add('hidden');
    loadingSection.classList.remove('flex');
    uploadSection.classList.add('hidden');
    errorSection.classList.remove('hidden');
    document.getElementById('errorText').textContent = message;
}

function resetApp() {
    fileInput.value = '';
    selectedFile = null;
    
    uploadPrompt.classList.remove('hidden');
    previewContainer.classList.add('hidden');
    previewContainer.classList.remove('flex');
    fileInput.classList.remove('hidden');

    resultsSection.classList.add('hidden');
    errorSection.classList.add('hidden');
    uploadSection.classList.remove('hidden');
}
