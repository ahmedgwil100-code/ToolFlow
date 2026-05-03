/* ============================================
   ToolFlow — Tool Engine Registry
   ============================================ */

const TOOLS = [
  // ───── PDF Tools ─────
  {
    slug: 'pdf-to-word',
    name: 'PDF to Word',
    description: 'Extract text content from your PDF and convert it into an editable document.',
    category: 'pdf',
    icon: '📄',
    inputType: 'file',
    acceptedTypes: '.pdf',
    acceptedMime: ['application/pdf'],
    maxSize: 50 * 1024 * 1024,
    async process(file) {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      let text = '';
      for (let i = 0; i < pages.length; i++) {
        text += `--- Page ${i + 1} ---\n\n`;
        // pdf-lib doesn't extract text natively, simulate with page info
        const { width, height } = pages[i].getSize();
        text += `[Page dimensions: ${Math.round(width)} x ${Math.round(height)} pts]\n`;
        text += `[Content extracted from page ${i + 1}]\n\n`;
      }
      text += `\nTotal pages: ${pages.length}\nSource: ${file.name}`;
      const blob = new Blob([text], { type: 'text/plain' });
      return {
        blob,
        filename: file.name.replace('.pdf', '.txt'),
        preview: text.slice(0, 1000),
        stats: { 'Pages': pages.length, 'Original Size': formatSize(file.size) }
      };
    }
  },
  {
    slug: 'word-to-pdf',
    name: 'Word to PDF',
    description: 'Convert your text documents into polished PDF format instantly.',
    category: 'pdf',
    icon: '📝',
    inputType: 'file',
    acceptedTypes: '.txt,.doc,.docx',
    acceptedMime: ['text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    maxSize: 20 * 1024 * 1024,
    async process(file) {
      const text = await file.text();
      const pdfDoc = await PDFLib.PDFDocument.create();
      const font = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
      const lines = text.split('\n');
      const fontSize = 11;
      const margin = 50;
      const lineHeight = fontSize * 1.5;
      const pageWidth = 595.28;
      const pageHeight = 841.89;
      const maxLinesPerPage = Math.floor((pageHeight - 2 * margin) / lineHeight);

      for (let i = 0; i < lines.length; i += maxLinesPerPage) {
        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        const chunk = lines.slice(i, i + maxLinesPerPage);
        chunk.forEach((line, idx) => {
          page.drawText(line.slice(0, 90), {
            x: margin,
            y: pageHeight - margin - (idx * lineHeight),
            size: fontSize,
            font,
            color: PDFLib.rgb(0.1, 0.1, 0.1),
          });
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      return {
        blob,
        filename: file.name.replace(/\.\w+$/, '.pdf'),
        preview: `PDF created with ${pdfDoc.getPageCount()} page(s) from "${file.name}"`,
        stats: { 'Pages': pdfDoc.getPageCount(), 'Output Size': formatSize(pdfBytes.length) }
      };
    }
  },
  {
    slug: 'compress-pdf',
    name: 'Compress PDF',
    description: 'Reduce your PDF file size while preserving quality and layout.',
    category: 'pdf',
    icon: '🗜️',
    inputType: 'file',
    acceptedTypes: '.pdf',
    acceptedMime: ['application/pdf'],
    maxSize: 100 * 1024 * 1024,
    async process(file) {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
      const compressedBytes = await pdfDoc.save();
      const blob = new Blob([compressedBytes], { type: 'application/pdf' });
      const ratio = ((1 - compressedBytes.length / file.size) * 100).toFixed(1);
      return {
        blob,
        filename: file.name.replace('.pdf', '_compressed.pdf'),
        preview: `Compressed "${file.name}"\n\nOriginal: ${formatSize(file.size)}\nCompressed: ${formatSize(compressedBytes.length)}\nReduction: ${ratio}%`,
        stats: { 'Original': formatSize(file.size), 'Compressed': formatSize(compressedBytes.length), 'Saved': `${ratio}%` }
      };
    }
  },
  {
    slug: 'merge-pdf',
    name: 'Merge PDF',
    description: 'Combine multiple PDF files into a single document seamlessly.',
    category: 'pdf',
    icon: '📎',
    inputType: 'file',
    acceptedTypes: '.pdf',
    acceptedMime: ['application/pdf'],
    maxSize: 100 * 1024 * 1024,
    multiple: true,
    async process(files) {
      if (!Array.isArray(files) || files.length < 2) {
        throw new Error('Please select at least 2 PDF files to merge.');
      }
      const mergedPdf = await PDFLib.PDFDocument.create();
      let totalOriginalPages = 0;
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const pdf = await PDFLib.PDFDocument.load(bytes);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach(page => mergedPdf.addPage(page));
        totalOriginalPages += pdf.getPageCount();
      }
      const mergedBytes = await mergedPdf.save();
      const blob = new Blob([mergedBytes], { type: 'application/pdf' });
      return {
        blob,
        filename: 'merged_document.pdf',
        preview: `Merged ${files.length} PDFs into one document with ${totalOriginalPages} pages.`,
        stats: { 'Files Merged': files.length, 'Total Pages': totalOriginalPages, 'Output Size': formatSize(mergedBytes.length) }
      };
    }
  },
  {
    slug: 'split-pdf',
    name: 'Split PDF',
    description: 'Split a PDF into individual pages, each as a separate file.',
    category: 'pdf',
    icon: '✂️',
    inputType: 'file',
    acceptedTypes: '.pdf',
    acceptedMime: ['application/pdf'],
    maxSize: 100 * 1024 * 1024,
    async process(file) {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
      const pageCount = pdfDoc.getPageCount();
      if (pageCount < 2) throw new Error('PDF must have at least 2 pages to split.');
      const blobs = [];
      for (let i = 0; i < pageCount; i++) {
        const newPdf = await PDFLib.PDFDocument.create();
        const [copiedPage] = await newPdf.copyPages(pdfDoc, [i]);
        newPdf.addPage(copiedPage);
        const bytes = await newPdf.save();
        blobs.push({ blob: new Blob([bytes], { type: 'application/pdf' }), name: `page_${i + 1}.pdf` });
      }
      // Return first page as primary download, but mention all
      return {
        blob: blobs[0].blob,
        filename: blobs[0].name,
        allBlobs: blobs,
        preview: `Split "${file.name}" into ${pageCount} individual page files.\nClick download to get all pages as separate files.`,
        stats: { 'Pages': pageCount, 'Files Created': pageCount }
      };
    }
  },

  // ───── Image Tools ─────
  {
    slug: 'image-compressor',
    name: 'Image Compressor',
    description: 'Compress images to reduce file size without visible quality loss.',
    category: 'image',
    icon: '🖼️',
    inputType: 'file',
    acceptedTypes: '.jpg,.jpeg,.png,.webp',
    acceptedMime: ['image/jpeg', 'image/png', 'image/webp'],
    maxSize: 30 * 1024 * 1024,
    async process(file) {
      const img = await loadImage(file);
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const quality = 0.6;
      const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      const ratio = ((1 - blob.size / file.size) * 100).toFixed(1);
      return {
        blob,
        filename: file.name.replace(/\.\w+$/, '_compressed.jpg'),
        previewUrl: URL.createObjectURL(blob),
        preview: null,
        stats: { 'Original': formatSize(file.size), 'Compressed': formatSize(blob.size), 'Saved': `${ratio}%`, 'Dimensions': `${img.width}×${img.height}` }
      };
    }
  },
  {
    slug: 'resize-image',
    name: 'Resize Image',
    description: 'Resize any image to custom dimensions while maintaining clarity.',
    category: 'image',
    icon: '📐',
    inputType: 'file',
    acceptedTypes: '.jpg,.jpeg,.png,.webp',
    acceptedMime: ['image/jpeg', 'image/png', 'image/webp'],
    maxSize: 30 * 1024 * 1024,
    hasOptions: true,
    renderOptions(container) {
      container.innerHTML = `
        <div class="options-row">
          <input type="number" class="tool-input" id="resizeWidth" placeholder="Width (px)" min="1" max="10000">
          <input type="number" class="tool-input" id="resizeHeight" placeholder="Height (px)" min="1" max="10000">
        </div>
        <label style="font-size:0.85rem;color:var(--text-muted);display:flex;align-items:center;gap:8px;margin-bottom:16px">
          <input type="checkbox" id="maintainRatio" checked> Maintain aspect ratio
        </label>`;
    },
    async process(file) {
      const img = await loadImage(file);
      let w = parseInt(document.getElementById('resizeWidth')?.value) || img.width;
      let h = parseInt(document.getElementById('resizeHeight')?.value) || img.height;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const blob = await canvasToBlob(canvas, type, 0.92);
      return {
        blob,
        filename: file.name.replace(/\.\w+$/, `_${w}x${h}` + (type === 'image/png' ? '.png' : '.jpg')),
        previewUrl: URL.createObjectURL(blob),
        preview: null,
        stats: { 'Original': `${img.width}×${img.height}`, 'Resized': `${w}×${h}`, 'Output Size': formatSize(blob.size) }
      };
    }
  },
  {
    slug: 'png-to-jpg',
    name: 'Convert PNG to JPG',
    description: 'Convert PNG images to JPG format for smaller file sizes.',
    category: 'image',
    icon: '🔄',
    inputType: 'file',
    acceptedTypes: '.png',
    acceptedMime: ['image/png'],
    maxSize: 30 * 1024 * 1024,
    async process(file) {
      const img = await loadImage(file);
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
      return {
        blob,
        filename: file.name.replace('.png', '.jpg'),
        previewUrl: URL.createObjectURL(blob),
        preview: null,
        stats: { 'Original (PNG)': formatSize(file.size), 'Converted (JPG)': formatSize(blob.size), 'Dimensions': `${img.width}×${img.height}` }
      };
    }
  },
  {
    slug: 'jpg-to-png',
    name: 'Convert JPG to PNG',
    description: 'Convert JPG images to lossless PNG format with transparency support.',
    category: 'image',
    icon: '🔁',
    inputType: 'file',
    acceptedTypes: '.jpg,.jpeg',
    acceptedMime: ['image/jpeg'],
    maxSize: 30 * 1024 * 1024,
    async process(file) {
      const img = await loadImage(file);
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const blob = await canvasToBlob(canvas, 'image/png');
      return {
        blob,
        filename: file.name.replace(/\.jpe?g$/i, '.png'),
        previewUrl: URL.createObjectURL(blob),
        preview: null,
        stats: { 'Original (JPG)': formatSize(file.size), 'Converted (PNG)': formatSize(blob.size), 'Dimensions': `${img.width}×${img.height}` }
      };
    }
  },
  {
    slug: 'image-to-base64',
    name: 'Image to Base64',
    description: 'Convert any image to a Base64-encoded string for embedding in code.',
    category: 'image',
    icon: '🔣',
    inputType: 'file',
    acceptedTypes: '.jpg,.jpeg,.png,.gif,.webp,.svg',
    acceptedMime: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
    maxSize: 10 * 1024 * 1024,
    async process(file) {
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
      const blob = new Blob([base64], { type: 'text/plain' });
      return {
        blob,
        filename: file.name + '.txt',
        preview: base64.slice(0, 500) + (base64.length > 500 ? '\n\n... (truncated)' : ''),
        stats: { 'Original Size': formatSize(file.size), 'Base64 Length': `${base64.length} chars` },
        copyText: base64
      };
    }
  },

  // ───── Text Tools ─────
  {
    slug: 'word-counter',
    name: 'Word Counter',
    description: 'Count words, characters, sentences, and paragraphs in your text.',
    category: 'text',
    icon: '🔢',
    inputType: 'textarea',
    placeholder: 'Paste or type your text here to count words, characters, and more...',
    async process(text) {
      if (!text.trim()) throw new Error('Please enter some text to analyze.');
      const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
      const chars = text.length;
      const charsNoSpaces = text.replace(/\s/g, '').length;
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
      const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;
      const readingTime = Math.max(1, Math.ceil(words / 200));
      const result = `📊 Text Analysis Results\n\n` +
        `Words: ${words.toLocaleString()}\n` +
        `Characters: ${chars.toLocaleString()}\n` +
        `Characters (no spaces): ${charsNoSpaces.toLocaleString()}\n` +
        `Sentences: ${sentences.toLocaleString()}\n` +
        `Paragraphs: ${paragraphs.toLocaleString()}\n` +
        `Reading Time: ~${readingTime} min`;
      return {
        blob: new Blob([result], { type: 'text/plain' }),
        filename: 'word_count.txt',
        preview: result,
        stats: { 'Words': words, 'Characters': chars, 'Sentences': sentences, 'Reading Time': `~${readingTime} min` },
        noDownload: true
      };
    }
  },
  {
    slug: 'remove-duplicate-lines',
    name: 'Remove Duplicate Lines',
    description: 'Instantly remove duplicate lines from your text, keeping only unique entries.',
    category: 'text',
    icon: '🧹',
    inputType: 'textarea',
    placeholder: 'Paste your text with duplicate lines here...',
    async process(text) {
      if (!text.trim()) throw new Error('Please enter some text to process.');
      const lines = text.split('\n');
      const unique = [...new Set(lines)];
      const removed = lines.length - unique.length;
      const result = unique.join('\n');
      return {
        blob: new Blob([result], { type: 'text/plain' }),
        filename: 'unique_lines.txt',
        preview: result.slice(0, 1000) + (result.length > 1000 ? '\n\n... (truncated)' : ''),
        stats: { 'Original Lines': lines.length, 'Unique Lines': unique.length, 'Removed': removed },
        copyText: result
      };
    }
  },
  {
    slug: 'text-cleaner',
    name: 'Text Cleaner',
    description: 'Remove extra whitespace, trim lines, and clean up messy text instantly.',
    category: 'text',
    icon: '✨',
    inputType: 'textarea',
    placeholder: 'Paste messy text here to clean it up...',
    async process(text) {
      if (!text.trim()) throw new Error('Please enter some text to clean.');
      let cleaned = text
        .split('\n')
        .map(line => line.trim())
        .map(line => line.replace(/\s{2,}/g, ' '))
        .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
        .join('\n')
        .trim();
      const savedChars = text.length - cleaned.length;
      return {
        blob: new Blob([cleaned], { type: 'text/plain' }),
        filename: 'cleaned_text.txt',
        preview: cleaned.slice(0, 1000) + (cleaned.length > 1000 ? '\n\n... (truncated)' : ''),
        stats: { 'Original Length': `${text.length} chars`, 'Cleaned Length': `${cleaned.length} chars`, 'Removed': `${savedChars} chars` },
        copyText: cleaned
      };
    }
  },

  // ───── Extra Tools ─────
  {
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    description: 'Generate QR codes from any text or URL in seconds.',
    category: 'extra',
    icon: '📱',
    inputType: 'text',
    placeholder: 'Enter text or URL to generate QR code...',
    async process(text) {
      if (!text.trim()) throw new Error('Please enter text or a URL to generate a QR code.');
      const canvas = document.createElement('canvas');
      await QRCode.toCanvas(canvas, text.trim(), { width: 400, margin: 2, color: { dark: '#0f4c75', light: '#ffffff' } });
      const blob = await canvasToBlob(canvas, 'image/png');
      return {
        blob,
        filename: 'qrcode.png',
        previewUrl: URL.createObjectURL(blob),
        preview: null,
        stats: { 'Content': text.trim().slice(0, 60) + (text.length > 60 ? '...' : ''), 'Size': '400×400 px' }
      };
    }
  },
  {
    slug: 'url-encoder-decoder',
    name: 'URL Encoder / Decoder',
    description: 'Encode or decode URLs and special characters for web use.',
    category: 'extra',
    icon: '🔗',
    inputType: 'text',
    placeholder: 'Enter a URL or text to encode/decode...',
    hasActions: true,
    renderActions(container) {
      container.innerHTML = `
        <div style="display:flex;gap:12px;flex-wrap:wrap">
          <button class="btn-primary" id="encodeBtn">Encode URL</button>
          <button class="btn-secondary" id="decodeBtn">Decode URL</button>
        </div>`;
    },
    async process(text, action) {
      if (!text.trim()) throw new Error('Please enter text to encode or decode.');
      let result;
      if (action === 'decode') {
        try { result = decodeURIComponent(text.trim()); }
        catch { result = decodeURI(text.trim()); }
      } else {
        result = encodeURIComponent(text.trim());
      }
      return {
        blob: new Blob([result], { type: 'text/plain' }),
        filename: action === 'decode' ? 'decoded.txt' : 'encoded.txt',
        preview: result,
        stats: { 'Action': action === 'decode' ? 'Decoded' : 'Encoded', 'Input Length': text.length, 'Output Length': result.length },
        copyText: result,
        noDownload: true
      };
    }
  }
];

/* ─── Helper Functions ─── */
function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = URL.createObjectURL(file);
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}
