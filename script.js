// ============================================
// IMAGE STEGANOGRAPHY - LSB TECHNIQUE
// ============================================

// Global variables
let originalImage = null;
let originalImageData = null;
let stegoImage = null;
let originalFileSize = 0; // Store original file size

// DOM Elements
const imageInput = document.getElementById('imageInput');
const messageInput = document.getElementById('messageInput');
const encodeBtn = document.getElementById('encodeBtn');
const downloadBtn = document.getElementById('downloadBtn');
const statusMessage = document.getElementById('statusMessage');
const previewSection = document.getElementById('previewSection');
const messageInfo = document.getElementById('messageInfo');

// Canvas elements
const originalCanvas = document.getElementById('originalCanvas');
const stegoCanvas = document.getElementById('stegoCanvas');
const hiddenCanvas = document.getElementById('hiddenCanvas');

// ============================================
// EVENT LISTENERS
// ============================================

// Update message character count
messageInput.addEventListener('input', () => {
    const length = messageInput.value.length;
    messageInfo.textContent = `Message length: ${length} characters`;
});

// Handle image selection
imageInput.addEventListener('change', handleImageSelect);

// Handle encode button click
encodeBtn.addEventListener('click', encodeMessage);

// Handle download button click
downloadBtn.addEventListener('click', downloadStegoImage);

// ============================================
// IMAGE HANDLING
// ============================================

/**
 * Handle image file selection
 * Loads the image and prepares it for processing
 */
function handleImageSelect(event) {
    const file = event.target.files[0];
    
    if (!file) {
        return;
    }

    // Validate file type
    if (!file.type.match('image/png') && !file.type.match('image/jpeg')) {
        showStatus('Please select a PNG or JPG image.', 'error');
        return;
    }

    // Store original file size
    originalFileSize = file.size;

    // Read the image file
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const img = new Image();
        
        img.onload = function() {
            originalImage = img;
            showStatus('Image loaded successfully! Now enter your message.', 'success');
        };
        
        img.onerror = function() {
            showStatus('Error loading image. Please try another file.', 'error');
        };
        
        img.src = e.target.result;
    };
    
    reader.readAsDataURL(file);
}

// ============================================
// TEXT TO BINARY CONVERSION
// ============================================

/**
 * Convert text message to binary string
 * Each character is converted to 8-bit binary
 * @param {string} text - The message to convert
 * @returns {string} Binary representation of the text
 */
function textToBinary(text) {
    let binary = '';
    
    for (let i = 0; i < text.length; i++) {
        // Get character code and convert to 8-bit binary
        const charCode = text.charCodeAt(i);
        const binaryChar = charCode.toString(2).padStart(8, '0');
        binary += binaryChar;
    }
    
    return binary;
}

/**
 * Add delimiter to mark the end of the message
 * Uses a special pattern: 16 zeros to mark end of message
 * @param {string} binary - Binary message
 * @returns {string} Binary message with delimiter
 */
function addDelimiter(binary) {
    return binary + '0000000000000000'; // 16 zeros as delimiter
}

// ============================================
// LSB STEGANOGRAPHY ALGORITHM
// ============================================

/**
 * Main encoding function
 * Hides the secret message inside the image using LSB technique
 */
function encodeMessage() {
    // Validate inputs
    if (!originalImage) {
        showStatus('Please select an image first.', 'error');
        return;
    }

    const message = messageInput.value.trim();
    
    if (!message) {
        showStatus('Please enter a message to hide.', 'error');
        return;
    }

    // Convert message to binary
    const binaryMessage = textToBinary(message);
    const binaryWithDelimiter = addDelimiter(binaryMessage);

    // Setup hidden canvas for processing
    const ctx = hiddenCanvas.getContext('2d');
    hiddenCanvas.width = originalImage.width;
    hiddenCanvas.height = originalImage.height;
    
    // Draw original image to canvas
    ctx.drawImage(originalImage, 0, 0);
    
    // Get pixel data
    const imageData = ctx.getImageData(0, 0, hiddenCanvas.width, hiddenCanvas.height);
    const pixels = imageData.data;

    // Calculate maximum capacity
    // Each pixel has 3 color channels (RGB), each can store 1 bit
    const maxBits = (pixels.length / 4) * 3;
    
    // Validate message fits in image
    if (binaryWithDelimiter.length > maxBits) {
        const maxChars = Math.floor(maxBits / 8) - 2; // -2 for delimiter
        showStatus(`Message too long! Maximum ${maxChars} characters for this image.`, 'error');
        return;
    }

    // Embed the binary message into pixel data using LSB technique
    embedMessageInPixels(pixels, binaryWithDelimiter);

    // Update the canvas with modified pixel data
    ctx.putImageData(imageData, 0, 0);

    // Display results
    displayResults(imageData);
    
    showStatus('Encoding successful! Message hidden in image.', 'success');
}

/**
 * Embed binary message into pixel data using LSB technique
 * Modifies the least significant bit of RGB values
 * @param {Uint8ClampedArray} pixels - Pixel data array
 * @param {string} binaryMessage - Binary message to embed
 */
function embedMessageInPixels(pixels, binaryMessage) {
    let bitIndex = 0;
    
    // Loop through pixels (RGBA format: R, G, B, A, R, G, B, A, ...)
    for (let i = 0; i < pixels.length && bitIndex < binaryMessage.length; i++) {
        // Skip alpha channel (every 4th value)
        if ((i + 1) % 4 === 0) {
            continue;
        }

        // Get the current pixel value
        let pixelValue = pixels[i];
        
        // Get the current bit from the message
        const messageBit = parseInt(binaryMessage[bitIndex]);
        
        // Modify the least significant bit (LSB)
        // Clear the LSB and set it to the message bit
        pixelValue = (pixelValue & 0xFE) | messageBit;
        
        // Update pixel value
        pixels[i] = pixelValue;
        
        bitIndex++;
    }
}

// ============================================
// DISPLAY AND DOWNLOAD
// ============================================

/**
 * Display original and stego images side by side
 * @param {ImageData} stegoImageData - Modified image data with hidden message
 */
function displayResults(stegoImageData) {
    // Display original image
    const originalCtx = originalCanvas.getContext('2d');
    originalCanvas.width = originalImage.width;
    originalCanvas.height = originalImage.height;
    originalCtx.drawImage(originalImage, 0, 0);
    
    // Display stego image
    const stegoCtx = stegoCanvas.getContext('2d');
    stegoCanvas.width = originalImage.width;
    stegoCanvas.height = originalImage.height;
    stegoCtx.putImageData(stegoImageData, 0, 0);
    
    // Update info text
    document.getElementById('originalInfo').textContent = 
        `${originalImage.width} × ${originalImage.height} pixels`;
    document.getElementById('stegoInfo').textContent = 
        `${originalImage.width} × ${originalImage.height} pixels`;
    
    // Display original file size
    document.getElementById('originalSize').textContent = 
        `File size: ${formatFileSize(originalFileSize)}`;
    
    // Calculate stego image size from canvas
    stegoCanvas.toBlob(function(blob) {
        const stegoFileSize = blob.size;
        document.getElementById('stegoSize').textContent = 
            `File size: ${formatFileSize(stegoFileSize)}`;
    }, 'image/png');
    
    // Show preview section
    previewSection.style.display = 'block';
    
    // Scroll to preview
    previewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Download the stego image
 */
function downloadStegoImage() {
    // Convert canvas to blob
    stegoCanvas.toBlob(function(blob) {
        // Create download link
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'stego-image.png';
        a.click();
        
        // Cleanup
        URL.revokeObjectURL(url);
        
        showStatus('Stego image downloaded successfully!', 'success');
    });
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Format file size in human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Display status message to user
 * @param {string} message - Status message
 * @param {string} type - Message type ('success' or 'error')
 */
function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 5000);
    }
}

// ============================================
// ACADEMIC NOTES
// ============================================

/*
STEGANOGRAPHY CONCEPT:
Steganography is the practice of hiding information within another 
message or physical object to avoid detection. Unlike cryptography, 
which scrambles data, steganography hides the existence of the data.

LSB TECHNIQUE EXPLANATION:
The Least Significant Bit (LSB) technique works by modifying the 
rightmost bit of each color channel (RGB) in a pixel. Since changing 
the LSB only alters the color value by ±1, the change is imperceptible 
to the human eye.

Example:
Original RGB: (11010110, 10101100, 11110001) = (214, 172, 241)
Binary message bit: 1
Modified RGB: (11010111, 10101100, 11110001) = (215, 172, 241)
The human eye cannot distinguish between these colors!

CAPACITY CALCULATION:
- Each pixel has 3 color channels (R, G, B)
- Each channel can store 1 bit
- So 1 pixel = 3 bits of data
- For a 1000×1000 image: 1,000,000 pixels × 3 = 3,000,000 bits
- That's 375,000 bytes or ~375 KB of hidden data!

SECURITY CONSIDERATIONS:
- LSB is easily detectable with statistical analysis
- For better security, combine with encryption
- Use in combination with other steganographic techniques
- Consider using random pixel selection instead of sequential
*/
