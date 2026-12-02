// Minimal POSIX ustar writer (no dependencies). Local copy of the S³ Studio
// writer (apps/s3studio/frontend/js/tar.js); keep the two in sync. Enough for
// the gr8s `@gr8s-cloud-files` upload, which the server reads with archive/tar.

function encodeStr(target, str, offset, length) {
    const bytes = new TextEncoder().encode(str)
    target.set(bytes.subarray(0, length), offset)
}

function octal(n, length) {
    // length includes the trailing NUL that tar expects
    return n.toString(8).padStart(length - 1, '0') + '\0'
}

function header(name, size) {
    const b = new Uint8Array(512)
    const enc = new TextEncoder()
    const nameBytes = enc.encode(name)

    let prefix = ''
    let shortName = name
    if (nameBytes.length > 100) {
        // ustar split: prefix (<=155) + '/' + name (<=100)
        const parts = name.split('/')
        let i = parts.length - 1
        shortName = parts[i]
        while (i > 0 && enc.encode(parts.slice(i - 1).join('/')).length <= 100) {
            i--
            shortName = parts.slice(i).join('/')
        }
        prefix = parts.slice(0, i).join('/')
        if (enc.encode(prefix).length > 155 || enc.encode(shortName).length > 100) {
            throw new Error(`path too long for tar: ${name}`)
        }
    }

    encodeStr(b, shortName, 0, 100)
    encodeStr(b, octal(0o644, 8), 100, 8)          // mode
    encodeStr(b, octal(0, 8), 108, 8)              // uid
    encodeStr(b, octal(0, 8), 116, 8)              // gid
    encodeStr(b, octal(size, 12), 124, 12)         // size
    encodeStr(b, octal(Math.floor(Date.now() / 1000), 12), 136, 12) // mtime
    encodeStr(b, '        ', 148, 8)               // checksum placeholder (spaces)
    b[156] = '0'.charCodeAt(0)                     // typeflag: regular file
    encodeStr(b, 'ustar\0', 257, 6)
    encodeStr(b, '00', 263, 2)
    if (prefix) encodeStr(b, prefix, 345, 155)

    let sum = 0
    for (let i = 0; i < 512; i++) sum += b[i]
    encodeStr(b, sum.toString(8).padStart(6, '0') + '\0 ', 148, 8)
    return b
}

// tar builds an uncompressed tar from [{ name, data: Uint8Array }].
export function buildTar(files) {
    const chunks = []
    let total = 0
    const push = (u8) => { chunks.push(u8); total += u8.length }
    for (const f of files) {
        if (!f.name || f.data == null) continue
        push(header(f.name, f.data.length))
        push(f.data)
        const rem = f.data.length % 512
        if (rem !== 0) push(new Uint8Array(512 - rem))
    }
    push(new Uint8Array(1024)) // two zero blocks terminate the archive

    const out = new Uint8Array(total)
    let off = 0
    for (const c of chunks) { out.set(c, off); off += c.length }
    return out
}
