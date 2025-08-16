// Simple QR Code implementation using HTML5 Canvas
// This is a lightweight alternative to external libraries

class SimpleQRCode {
    constructor() {
        this.modules = [];
        this.moduleCount = 0;
    }

    static toCanvas(canvas, text, options = {}) {
        return new Promise((resolve, reject) => {
            try {
                const qr = new SimpleQRCode();
                qr.make(text);
                qr.renderToCanvas(canvas, options);
                resolve();
            } catch (error) {
                reject(error);
            }
        });
    }

    make(text) {
        // Simple QR code generation - this is a basic implementation
        // For production use, you'd want a more complete QR code library
        const data = this.encodeText(text);
        this.moduleCount = this.calculateSize(data.length);
        this.modules = this.createMatrix(this.moduleCount);
        this.addData(data);
        this.addPatterns();
    }

    encodeText(text) {
        // Simple text encoding - convert to bytes
        const bytes = [];
        for (let i = 0; i < text.length; i++) {
            const code = text.charCodeAt(i);
            if (code < 128) {
                bytes.push(code);
            } else {
                // Simple UTF-8 encoding for non-ASCII characters
                bytes.push(0xC0 | (code >> 6));
                bytes.push(0x80 | (code & 0x3F));
            }
        }
        return bytes;
    }

    calculateSize(dataLength) {
        // Calculate QR code size based on data length
        if (dataLength <= 25) return 21;
        if (dataLength <= 47) return 25;
        if (dataLength <= 77) return 29;
        if (dataLength <= 114) return 33;
        if (dataLength <= 154) return 37;
        if (dataLength <= 195) return 41;
        return 45; // Maximum for this simple implementation
    }

    createMatrix(size) {
        const matrix = [];
        for (let i = 0; i < size; i++) {
            matrix[i] = new Array(size).fill(false);
        }
        return matrix;
    }

    addData(data) {
        // Simple data placement - zigzag pattern
        let dataIndex = 0;
        let direction = -1; // -1 for up, 1 for down
        
        for (let col = this.moduleCount - 1; col > 0; col -= 2) {
            if (col === 6) col--; // Skip timing column
            
            for (let i = 0; i < this.moduleCount; i++) {
                for (let c = 0; c < 2; c++) {
                    const x = col - c;
                    const y = direction === -1 ? this.moduleCount - 1 - i : i;
                    
                    if (!this.isReserved(x, y) && dataIndex < data.length * 8) {
                        const bit = (data[Math.floor(dataIndex / 8)] >> (7 - (dataIndex % 8))) & 1;
                        this.modules[y][x] = bit === 1;
                        dataIndex++;
                    }
                }
            }
            direction *= -1;
        }
    }

    addPatterns() {
        // Add finder patterns (corners)
        this.addFinderPattern(0, 0);
        this.addFinderPattern(this.moduleCount - 7, 0);
        this.addFinderPattern(0, this.moduleCount - 7);
        
        // Add timing patterns
        for (let i = 8; i < this.moduleCount - 8; i++) {
            this.modules[6][i] = i % 2 === 0;
            this.modules[i][6] = i % 2 === 0;
        }
    }

    addFinderPattern(x, y) {
        for (let dy = -1; dy <= 7; dy++) {
            for (let dx = -1; dx <= 7; dx++) {
                const px = x + dx;
                const py = y + dy;
                
                if (px >= 0 && px < this.moduleCount && py >= 0 && py < this.moduleCount) {
                    if ((dx >= 0 && dx <= 6 && (dy === 0 || dy === 6)) ||
                        (dy >= 0 && dy <= 6 && (dx === 0 || dx === 6)) ||
                        (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)) {
                        this.modules[py][px] = true;
                    } else {
                        this.modules[py][px] = false;
                    }
                }
            }
        }
    }

    isReserved(x, y) {
        // Check if position is reserved for patterns
        // Finder patterns
        if ((x <= 8 && y <= 8) || 
            (x >= this.moduleCount - 8 && y <= 8) || 
            (x <= 8 && y >= this.moduleCount - 8)) {
            return true;
        }
        
        // Timing patterns
        if (x === 6 || y === 6) {
            return true;
        }
        
        return false;
    }

    renderToCanvas(canvas, options = {}) {
        const ctx = canvas.getContext('2d');
        const size = options.width || 512;
        const margin = options.margin || 4;
        const moduleSize = Math.floor((size - 2 * margin) / this.moduleCount);
        const actualSize = moduleSize * this.moduleCount + 2 * margin;
        
        canvas.width = actualSize;
        canvas.height = actualSize;
        
        // Background
        ctx.fillStyle = options.color?.light || '#ffffff';
        ctx.fillRect(0, 0, actualSize, actualSize);
        
        // Modules
        ctx.fillStyle = options.color?.dark || '#000000';
        for (let y = 0; y < this.moduleCount; y++) {
            for (let x = 0; x < this.moduleCount; x++) {
                if (this.modules[y][x]) {
                    ctx.fillRect(
                        margin + x * moduleSize,
                        margin + y * moduleSize,
                        moduleSize,
                        moduleSize
                    );
                }
            }
        }
    }
}

// Make it available globally
window.QRCode = {
    toCanvas: SimpleQRCode.toCanvas
};