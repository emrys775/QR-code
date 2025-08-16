class QRCodeGenerator {
    constructor() {
        this.selectedFile = null;
        this.initializeElements();
        this.bindEvents();
    }

    initializeElements() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.fileInfo = document.getElementById('fileInfo');
        this.fileName = document.getElementById('fileName');
        this.fileSize = document.getElementById('fileSize');
        this.removeFile = document.getElementById('removeFile');
        this.generateBtn = document.getElementById('generateBtn');
        this.resultSection = document.getElementById('resultSection');
        this.qrCanvas = document.getElementById('qrCanvas');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.qrSize = document.getElementById('qrSize');
        this.errorCorrection = document.getElementById('errorCorrection');
        this.foregroundColor = document.getElementById('foregroundColor');
        this.backgroundColor = document.getElementById('backgroundColor');
    }

    bindEvents() {
        // File input events
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.removeFile.addEventListener('click', () => this.clearFile());
        
        // Drag and drop events
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
        
        // Generate button
        this.generateBtn.addEventListener('click', () => this.generateQRCode());
        
        // Download button
        this.downloadBtn.addEventListener('click', () => this.downloadQRCode());
    }

    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.processFile(file);
        }
    }

    processFile(file) {
        this.selectedFile = file;
        this.displayFileInfo(file);
        this.generateBtn.disabled = false;
    }

    displayFileInfo(file) {
        this.fileName.textContent = file.name;
        this.fileSize.textContent = this.formatFileSize(file.size);
        this.fileInfo.style.display = 'flex';
        this.uploadArea.style.display = 'none';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    clearFile() {
        this.selectedFile = null;
        this.fileInput.value = '';
        this.fileInfo.style.display = 'none';
        this.uploadArea.style.display = 'block';
        this.generateBtn.disabled = true;
        this.resultSection.style.display = 'none';
    }

    async generateQRCode() {
        if (!this.selectedFile) {
            alert('Please select a file first.');
            return;
        }

        this.generateBtn.classList.add('loading');
        this.generateBtn.textContent = 'Generating...';
        this.generateBtn.disabled = true;

        try {
            // Convert file to base64
            const base64Data = await this.fileToBase64(this.selectedFile);
            
            // Create data URL with file information
            const fileData = {
                name: this.selectedFile.name,
                size: this.selectedFile.size,
                type: this.selectedFile.type,
                lastModified: this.selectedFile.lastModified,
                data: base64Data
            };

            // Convert to JSON string for QR code
            const qrData = JSON.stringify(fileData);

            // Generate QR code
            const options = {
                width: parseInt(this.qrSize.value),
                height: parseInt(this.qrSize.value),
                errorCorrectionLevel: this.errorCorrection.value,
                color: {
                    dark: this.foregroundColor.value,
                    light: this.backgroundColor.value
                },
                margin: 2
            };

            await QRCode.toCanvas(this.qrCanvas, qrData, options);
            this.resultSection.style.display = 'block';
            
            // Scroll to result
            this.resultSection.scrollIntoView({ behavior: 'smooth' });

        } catch (error) {
            console.error('Error generating QR code:', error);
            alert('Error generating QR code. The file might be too large.');
        } finally {
            this.generateBtn.classList.remove('loading');
            this.generateBtn.textContent = 'Generate QR Code';
            this.generateBtn.disabled = false;
        }
    }

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            // Check file size (limit to 1MB for QR code practicality)
            if (file.size > 1024 * 1024) {
                reject(new Error('File is too large. Please select a file smaller than 1MB.'));
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                // Remove data URL prefix to get just the base64 data
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    downloadQRCode() {
        const link = document.createElement('a');
        link.download = `qr-code-${this.selectedFile.name}.png`;
        link.href = this.qrCanvas.toDataURL();
        link.click();
    }
}

// Initialize the QR Code Generator when the page loads
document.addEventListener('DOMContentLoaded', () => {
    // Wait for QRCode library to load
    if (typeof QRCode !== 'undefined') {
        new QRCodeGenerator();
    } else {
        // Retry after a short delay if QRCode is not loaded yet
        setTimeout(() => {
            if (typeof QRCode !== 'undefined') {
                new QRCodeGenerator();
            } else {
                console.error('QRCode library failed to load');
                alert('QRCode library failed to load. Please refresh the page.');
            }
        }, 1000);
    }
});

// Add some utility functions for better user experience
window.addEventListener('beforeunload', (e) => {
    // Warn user if they're about to leave with unsaved work
    const generator = window.qrGenerator;
    if (generator && generator.selectedFile && !generator.resultSection.style.display) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// Handle paste events for quick file upload
document.addEventListener('paste', (e) => {
    const items = e.clipboardData.items;
    for (let item of items) {
        if (item.kind === 'file') {
            const file = item.getAsFile();
            if (file && window.qrGenerator) {
                window.qrGenerator.processFile(file);
                e.preventDefault();
            }
        }
    }
});

// Store generator instance globally for utility functions
window.addEventListener('load', () => {
    setTimeout(() => {
        if (typeof QRCode !== 'undefined') {
            window.qrGenerator = new QRCodeGenerator();
        }
    }, 100);
});