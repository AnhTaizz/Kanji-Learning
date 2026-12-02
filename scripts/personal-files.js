'use strict';
// Bound untrusted files before reading/JSON parsing. Supports the measured ~95 MB archive.
async function readPersonalFile(file){if(!file||typeof file.text!=='function'||!Number.isFinite(file.size)||file.size<1||file.size>256*1024*1024)throw Error('File trống hoặc lớn hơn 256 MiB. Giữ bản gốc; dùng bộ archive nhỏ hơn để khôi phục.');return JSON.parse(await file.text())}
