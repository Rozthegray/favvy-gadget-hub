import Foundation
import AppKit
import CoreGraphics

let inURL = URL(fileURLWithPath: "public/logo.png")
let lightURL = URL(fileURLWithPath: "public/logo.png")
let darkURL = URL(fileURLWithPath: "public/logo-dark.png")

guard let nsImg = NSImage(contentsOf: inURL),
      let cgImg = nsImg.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fputs("❌ Could not load public/logo.png\n", stderr)
    exit(1)
}

let w = cgImg.width
let h = cgImg.height
let bpr = w * 4
var pixels = [UInt8](repeating: 0, count: h * bpr)
let cs = CGColorSpaceCreateDeviceRGB()

guard let ctx = CGContext(
    data: &pixels,
    width: w,
    height: h,
    bitsPerComponent: 8,
    bytesPerRow: bpr,
    space: cs,
    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
) else { exit(1) }

ctx.draw(cgImg, in: CGRect(x: 0, y: 0, width: w, height: h))

// 1. Strip any outer white background via edge flood-fill so logo is 100% transparent
let corners = [0, (w - 1) * 4, (h - 1) * bpr, (h - 1) * bpr + (w - 1) * 4]
let isWhiteBg = corners.contains { pixels[$0 + 3] > 200 && pixels[$0] > 235 && pixels[$0 + 1] > 235 && pixels[$0 + 2] > 235 }

if isWhiteBg {
    var visited = [Bool](repeating: false, count: w * h)
    var queue = [Int]()
    func enqueue(_ x: Int, _ y: Int) {
        let idx = y * w + x
        if visited[idx] { return }
        let o = idx * 4
        if pixels[o + 3] > 10 && pixels[o] > 230 && pixels[o + 1] > 230 && pixels[o + 2] > 230 {
            visited[idx] = true
            queue.append(idx)
        }
    }
    for x in 0..<w { enqueue(x, 0); enqueue(x, h - 1) }
    for y in 0..<h { enqueue(0, y); enqueue(w - 1, y) }

    var head = 0
    while head < queue.count {
        let idx = queue[head]; head += 1
        let o = idx * 4
        pixels[o] = 0; pixels[o + 1] = 0; pixels[o + 2] = 0; pixels[o + 3] = 0
        let x = idx % w, y = idx / w
        if x > 0 { enqueue(x - 1, y) }
        if x + 1 < w { enqueue(x + 1, y) }
        if y > 0 { enqueue(x, y - 1) }
        if y + 1 < h { enqueue(x, y + 1) }
    }
}

// 2. Find tight bounding box to trim excess transparent padding
var minX = w, maxX = 0, minY = h, maxY = 0
for y in 0..<h {
    for x in 0..<w {
        if pixels[y * bpr + x * 4 + 3] > 15 {
            if x < minX { minX = x }
            if x > maxX { maxX = x }
            if y < minY { minY = y }
            if y > maxY { maxY = y }
        }
    }
}
let cropRect = CGRect(x: minX, y: minY, width: max(1, maxX - minX + 1), height: max(1, maxY - minY + 1))

func saveCropped(_ buf: inout [UInt8], to url: URL) {
    buf.withUnsafeMutableBytes { ptr in
        guard let c = CGContext(
            data: ptr.baseAddress,
            width: w,
            height: h,
            bitsPerComponent: 8,
            bytesPerRow: bpr,
            space: cs,
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ), let full = c.makeImage(),
           let cropped = full.cropping(to: cropRect) else { return }
        let rep = NSBitmapImageRep(cgImage: cropped)
        if let data = rep.representation(using: .png, properties: [:]) {
            try? data.write(to: url)
        }
    }
}

// Save crisp trimmed light-mode logo
var lightPixels = pixels
saveCropped(&lightPixels, to: lightURL)

// 3. Create dark-mode logo: turn black text in bottom 48% of cropped logo into pure white (keeping gold VY untouched)
var darkPixels = pixels
let textStartY = minY + Int(Double(maxY - minY) * 0.52)
for y in textStartY...maxY {
    for x in minX...maxX {
        let o = y * bpr + x * 4
        let a = darkPixels[o + 3]
        if a > 10 {
            // Un-premultiply to check true RGB
            let af = Double(a) / 255.0
            let r = Double(darkPixels[o]) / af
            let g = Double(darkPixels[o + 1]) / af
            let b = Double(darkPixels[o + 2]) / af
            // Near-black/neutral dark pixels -> pure white (premultiplied = a)
            if r < 95 && g < 95 && b < 95 && abs(r - g) < 25 {
                darkPixels[o] = a
                darkPixels[o + 1] = a
                darkPixels[o + 2] = a
            }
        }
    }
}

saveCropped(&darkPixels, to: darkURL)
print("✅ Generated transparent public/logo.png & white-text public/logo-dark.png")
