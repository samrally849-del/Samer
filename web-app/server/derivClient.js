'use strict';

const tls = require('node:tls');
const crypto = require('node:crypto');

/**
 * Minimal zero-dependency RFC 6455 WebSocket request/response helper over TLS
 * so Deriv WebSocket v3 works on both Node 18/20 (tls fallback) and Node 22+ (global WebSocket).
 */
function openDerivSocketSession(urlString, onOpenSendFn, onMessageFn, timeoutMs = 18000) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finishResolve = (val) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(val);
      }
    };
    const finishReject = (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    };

    const timer = setTimeout(() => {
      finishReject(new Error('انتهت مهلة الاتصال بخادم Deriv WebSocket.'));
    }, timeoutMs);

    if (typeof globalThis.WebSocket === 'function') {
      try {
        const ws = new globalThis.WebSocket(urlString);
        ws.onopen = () => onOpenSendFn((obj) => ws.send(JSON.stringify(obj)));
        ws.onmessage = (evt) => {
          onMessageFn(
            evt.data,
            (obj) => ws.send(JSON.stringify(obj)),
            (val) => {
              try { ws.close(); } catch (_) {}
              finishResolve(val);
            },
            (err) => {
              try { ws.close(); } catch (_) {}
              finishReject(err);
            }
          );
        };
        ws.onerror = () => finishReject(new Error('تعذر الاتصال بخادم Deriv WebSocket.'));
        return;
      } catch (_) {
        // Fallback to raw TLS RFC 6455 client below
      }
    }

    const parsed = new URL(urlString);
    const socket = tls.connect(
      {
        host: parsed.hostname,
        port: Number(parsed.port || 443),
        servername: parsed.hostname
      },
      () => {
        const key = crypto.randomBytes(16).toString('base64');
        const pathWithQuery = parsed.pathname + parsed.search;
        const headers = [
          `GET ${pathWithQuery} HTTP/1.1`,
          `Host: ${parsed.host}`,
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Key: ${key}`,
          'Sec-WebSocket-Version: 13',
          '\r\n'
        ].join('\r\n');
        socket.write(headers);
      }
    );

    let handshakeDone = false;
    let buffer = Buffer.alloc(0);

    function sendFrame(payloadObj) {
      const data = Buffer.from(JSON.stringify(payloadObj), 'utf8');
      const mask = crypto.randomBytes(4);
      let header;
      if (data.length < 126) {
        header = Buffer.alloc(6);
        header[0] = 0x81;
        header[1] = 0x80 | data.length;
        mask.copy(header, 2);
      } else if (data.length < 65536) {
        header = Buffer.alloc(8);
        header[0] = 0x81;
        header[1] = 0x80 | 126;
        header.writeUInt16BE(data.length, 2);
        mask.copy(header, 4);
      } else {
        header = Buffer.alloc(14);
        header[0] = 0x81;
        header[1] = 0x80 | 127;
        header.writeBigUInt64BE(BigInt(data.length), 2);
        mask.copy(header, 10);
      }
      const masked = Buffer.alloc(data.length);
      for (let i = 0; i < data.length; i++) {
        masked[i] = data[i] ^ mask[i % 4];
      }
      socket.write(Buffer.concat([header, masked]));
    }

    function closeSocket() {
      try { socket.end(); socket.destroy(); } catch (_) {}
    }

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!handshakeDone) {
        const sep = buffer.indexOf('\r\n\r\n');
        if (sep === -1) return;
        const head = buffer.slice(0, sep).toString('utf8');
        if (!head.includes('101')) {
          closeSocket();
          finishReject(new Error('فشل مصادقة WebSocket مع خادم Deriv.'));
          return;
        }
        handshakeDone = true;
        buffer = buffer.slice(sep + 4);
        onOpenSendFn(sendFrame);
      }

      while (buffer.length >= 2) {
        const byte0 = buffer[0];
        const byte1 = buffer[1];
        const opcode = byte0 & 0x0f;
        const isMasked = (byte1 & 0x80) !== 0;
        let len = byte1 & 0x7f;
        let offset = 2;
        if (len === 126) {
          if (buffer.length < 4) return;
          len = buffer.readUInt16BE(2);
          offset = 4;
        } else if (len === 127) {
          if (buffer.length < 10) return;
          len = Number(buffer.readBigUInt64BE(2));
          offset = 10;
        }
        if (isMasked) offset += 4;
        if (buffer.length < offset + len) return;

        let payload = buffer.slice(offset, offset + len);
        buffer = buffer.slice(offset + len);

        if (opcode === 0x8) {
          closeSocket();
          return;
        }
        if (opcode === 0x9) {
          // Ping -> reply Pong
          const pong = Buffer.from([0x8a, 0x80, 0, 0, 0, 0]);
          socket.write(pong);
          continue;
        }
        if (opcode === 0x1 || opcode === 0x0) {
          onMessageFn(
            payload.toString('utf8'),
            sendFrame,
            (val) => {
              closeSocket();
              finishResolve(val);
            },
            (err) => {
              closeSocket();
              finishReject(err);
            }
          );
        }
      }
    });

    socket.on('error', () => {
      closeSocket();
      finishReject(new Error('تعذر الاتصال بخادم Deriv WebSocket. تحقق من الإنترنت و App ID.'));
    });
  });
}

module.exports = { openDerivSocketSession };
