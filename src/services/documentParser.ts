export interface ParsedDocumentResult {
  text: string;
  fileName: string;
  originalLength: number;
  truncated: boolean;
  pageCount?: number;
  fileType: 'pdf' | 'docx' | 'text';
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

async function decompressBytes(
  data: Uint8Array,
  format: 'deflate-raw' | 'deflate'
): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Trình duyệt hiện tại không hỗ trợ DecompressionStream để giải nén tệp.');
  }
  const stream = new DecompressionStream(format);
  const writer = stream.writable.getWriter();
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  void writer.write(copy);
  void writer.close();

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Đọc file .docx trực tiếp bằng bộ giải nén ZIP + XML của trình duyệt (không cần thư viện ngoài).
 */
async function extractDocxText(arrayBuffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const decoder = new TextDecoder('utf-8');

  // Tìm từ Central Directory (signature 0x02014b50) để đảm bảo đọc chính xác kích thước nén
  let pos = 0;
  let documentXmlBytes: Uint8Array | null = null;
  let compressionMethod = 0;

  // Quét local file headers trước (fallback cho trường hợp đơn giản)
  // Ưu tiên tìm End of Central Directory (0x06054b50)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset !== -1) {
    const cdSize = view.getUint32(eocdOffset + 12, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    let ptr = cdOffset;
    const end = Math.min(bytes.length, cdOffset + cdSize);

    while (ptr + 46 <= end && view.getUint32(ptr, true) === 0x02014b50) {
      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOffset = view.getUint32(ptr + 42, true);
      const entryName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));

      if (entryName === 'word/document.xml' && localHeaderOffset + 30 <= bytes.length) {
        const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
        const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
        documentXmlBytes = bytes.subarray(dataStart, dataStart + compSize);
        compressionMethod = method;
        break;
      }

      ptr += 46 + nameLen + extraLen + commentLen;
    }
  } else {
    while (pos + 30 <= bytes.length && view.getUint32(pos, true) === 0x04034b50) {
      const method = view.getUint16(pos + 8, true);
      const compSize = view.getUint32(pos + 18, true);
      const nameLen = view.getUint16(pos + 26, true);
      const extraLen = view.getUint16(pos + 28, true);
      const entryName = decoder.decode(bytes.subarray(pos + 30, pos + 30 + nameLen));
      const dataStart = pos + 30 + nameLen + extraLen;

      if (entryName === 'word/document.xml' && compSize > 0) {
        documentXmlBytes = bytes.subarray(dataStart, dataStart + compSize);
        compressionMethod = method;
        break;
      }
      pos = dataStart + compSize;
    }
  }

  if (!documentXmlBytes) {
    throw new Error('Không tìm thấy nội dung word/document.xml bên trong tệp .docx.');
  }

  let xmlBytes = documentXmlBytes;
  if (compressionMethod === 8) {
    xmlBytes = await decompressBytes(documentXmlBytes, 'deflate-raw');
  } else if (compressionMethod !== 0) {
    throw new Error(`Phương thức nén DOCX không được hỗ trợ (${compressionMethod}).`);
  }

  const xml = decoder.decode(xmlBytes);
  // Tách đoạn văn theo </w:p> và gom text từ <w:t>
  const paragraphs = xml.split(/<\/w:p>/i);
  const extractedLines: string[] = [];

  for (const para of paragraphs) {
    const tokens: string[] = [];
    const textRegex = /<w:t[^>]*>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\s*\/>/gi;
    let match: RegExpExecArray | null;
    while ((match = textRegex.exec(para)) !== null) {
      if (match[1] !== undefined) {
        tokens.push(decodeXmlEntities(match[1]));
      } else if (match[0].toLowerCase().includes('tab')) {
        tokens.push('\t');
      } else {
        tokens.push('\n');
      }
    }
    const line = tokens.join('').trim();
    if (line) extractedLines.push(line);
  }

  return extractedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function extractPdfStringsFromStream(decoded: string): string[] {
  const results: string[] = [];

  // Giải mã literal PDF string (...) hỗ trợ escape
  const unescapePdfString = (raw: string): string =>
    raw
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\');

  // Dạng mảng [...] TJ
  const tjArrayRegex = /\[([\s\S]*?)\]\s*TJ/g;
  let arrMatch: RegExpExecArray | null;
  while ((arrMatch = tjArrayRegex.exec(decoded)) !== null) {
    const inner = arrMatch[1];
    const strParts: string[] = [];
    const litRegex = /\(([^\\)]*(?:\\.[^\\)]*)*)\)/g;
    let litMatch: RegExpExecArray | null;
    while ((litMatch = litRegex.exec(inner)) !== null) {
      strParts.push(unescapePdfString(litMatch[1]));
    }
    const joined = strParts.join('').trim();
    if (joined) results.push(joined);
  }

  // Dạng đơn (...) Tj
  const tjSingleRegex = /\(([^\\)]*(?:\\.[^\\)]*)*)\)\s*Tj/g;
  let singleMatch: RegExpExecArray | null;
  while ((singleMatch = tjSingleRegex.exec(decoded)) !== null) {
    const val = unescapePdfString(singleMatch[1]).trim();
    if (val) results.push(val);
  }

  return results;
}

/**
 * Đọc văn bản từ tệp .pdf bằng bộ tách stream thuần trình duyệt (không cần worker CDN).
 */
async function extractPdfText(arrayBuffer: ArrayBuffer): Promise<{ text: string; pageCount: number }> {
  const bytes = new Uint8Array(arrayBuffer);
  const latin1Decoder = new TextDecoder('latin1');
  const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
  const raw = latin1Decoder.decode(bytes);

  const pageMatches = raw.match(/\/Type\s*\/Page\b/g);
  const pageCount = Math.max(1, pageMatches ? pageMatches.length : 1);

  const collected: string[] = [];
  let cursor = 0;

  while (cursor < raw.length) {
    const streamIdx = raw.indexOf('stream', cursor);
    if (streamIdx === -1) break;

    let dataStart = streamIdx + 6;
    if (raw[dataStart] === '\r' && raw[dataStart + 1] === '\n') dataStart += 2;
    else if (raw[dataStart] === '\n' || raw[dataStart] === '\r') dataStart += 1;
    else {
      cursor = streamIdx + 6;
      continue;
    }

    const endStreamIdx = raw.indexOf('endstream', dataStart);
    if (endStreamIdx === -1) break;

    let dataEnd = endStreamIdx;
    while (dataEnd > dataStart && (raw[dataEnd - 1] === '\n' || raw[dataEnd - 1] === '\r')) {
      dataEnd -= 1;
    }

    const dictHeader = raw.slice(Math.max(0, streamIdx - 320), streamIdx);
    const isFlate = /\/FlateDecode\b/.test(dictHeader);
    const streamBytes = bytes.subarray(dataStart, dataEnd);

    let streamText = '';
    if (isFlate) {
      try {
        const inflated = await decompressBytes(streamBytes, 'deflate');
        streamText = utf8Decoder.decode(inflated);
      } catch {
        // Bỏ qua các stream ảnh / FlateDecode tùy biến
      }
    } else if (/BT\b/.test(raw.slice(dataStart, Math.min(dataEnd, dataStart + 4096)))) {
      streamText = utf8Decoder.decode(streamBytes);
    }

    if (streamText && (streamText.includes('Tj') || streamText.includes('TJ'))) {
      const pieces = extractPdfStringsFromStream(streamText);
      if (pieces.length > 0) {
        collected.push(pieces.join(' '));
      }
    }

    cursor = endStreamIdx + 9;
  }

  const text = collected.join('\n').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) {
    throw new Error(
      'Không trích xuất được lớp văn bản từ tệp PDF này (có thể là PDF scan ảnh hoặc mã hóa). Hãy thử dán văn bản trực tiếp hoặc dùng tệp .docx / .txt.'
    );
  }

  return { text, pageCount };
}

export async function extractTextFromFile(
  file: File,
  maxChars = 12000
): Promise<ParsedDocumentResult> {
  const lower = file.name.toLowerCase();
  const limit = Math.max(1000, Math.min(30000, Math.round(maxChars)));

  if (lower.endsWith('.pdf')) {
    const arrayBuffer = await file.arrayBuffer();
    const { text: fullText, pageCount } = await extractPdfText(arrayBuffer);
    const truncated = fullText.length > limit;
    return {
      text: truncated ? fullText.slice(0, limit) : fullText,
      fileName: file.name,
      originalLength: fullText.length,
      truncated,
      pageCount,
      fileType: 'pdf',
    };
  }

  if (lower.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    const fullText = await extractDocxText(arrayBuffer);
    const truncated = fullText.length > limit;
    return {
      text: truncated ? fullText.slice(0, limit) : fullText,
      fileName: file.name,
      originalLength: fullText.length,
      truncated,
      fileType: 'docx',
    };
  }

  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    const fullText = (await file.text()).trim();
    const truncated = fullText.length > limit;
    return {
      text: truncated ? fullText.slice(0, limit) : fullText,
      fileName: file.name,
      originalLength: fullText.length,
      truncated,
      fileType: 'text',
    };
  }

  throw new Error('Định dạng tệp chưa được hỗ trợ. Vui lòng chọn .pdf, .docx, .txt hoặc .md.');
}
