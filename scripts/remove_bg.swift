import Foundation
import AppKit
import CoreImage
import Vision

@available(macOS 14.0, *)
func runVisionCutout(inputURL: URL, outputURL: URL) -> Bool {
    guard let inputImage = CIImage(contentsOf: inputURL) else { return false }
    let request = VNGenerateForegroundInstanceMaskRequest()
    let handler = VNImageRequestHandler(ciImage: inputImage, options: [:])

    do {
        try handler.perform([request])
        guard let result = request.results?.first else { return false }
        let maskedBuffer = try result.generateMaskedImage(
            ofInstances: result.allInstances,
            from: handler,
            croppedToInstancesExtent: true
        )
        let outputCI = CIImage(cvPixelBuffer: maskedBuffer)
        let context = CIContext(options: nil)
        guard let cgImage = context.createCGImage(outputCI, from: outputCI.extent) else { return false }
        let rep = NSBitmapImageRep(cgImage: cgImage)
        guard let pngData = rep.representation(using: .png, properties: [:]) else { return false }
        try pngData.write(to: outputURL)
        return true
    } catch {
        return false
    }
}

func runEdgeFloodFillCutout(inputURL: URL, outputURL: URL) -> Bool {
    guard let nsImage = NSImage(contentsOf: inputURL),
          let cgImage = nsImage.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
        return false
    }

    let w = cgImage.width
    let h = cgImage.height
    if w < 10 || h < 10 { return false }

    let bytesPerRow = w * 4
    var pixels = [UInt8](repeating: 0, count: h * bytesPerRow)
    let colorSpace = CGColorSpaceCreateDeviceRGB()

    guard let ctx = CGContext(
        data: &pixels,
        width: w,
        height: h,
        bitsPerComponent: 8,
        bytesPerRow: bytesPerRow,
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return false }

    ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: w, height: h))

    // If corners are already transparent, keep native transparency
    let cornerOffsets = [0, (w - 1) * 4, (h - 1) * bytesPerRow, (h - 1) * bytesPerRow + (w - 1) * 4]
    let alreadyTransparent = cornerOffsets.allSatisfy { pixels[$0 + 3] < 20 }

    if !alreadyTransparent {
        // Sample background color from top-left corner
        let bgR = Int(pixels[0])
        let bgG = Int(pixels[1])
        let bgB = Int(pixels[2])
        let tol = 32

        var visited = [Bool](repeating: false, count: w * h)
        var queue = [Int]()
        queue.reserveCapacity(w * 2 + h * 2)

        func tryEnqueue(_ x: Int, _ y: Int) {
            let idx = y * w + x
            if visited[idx] { return }
            let o = idx * 4
            let dr = abs(Int(pixels[o]) - bgR)
            let dg = abs(Int(pixels[o + 1]) - bgG)
            let db = abs(Int(pixels[o + 2]) - bgB)
            if dr <= tol && dg <= tol && db <= tol {
                visited[idx] = true
                queue.append(idx)
            }
        }

        for x in 0..<w {
            tryEnqueue(x, 0)
            tryEnqueue(x, h - 1)
        }
        for y in 0..<h {
            tryEnqueue(0, y)
            tryEnqueue(w - 1, y)
        }

        var head = 0
        while head < queue.count {
            let idx = queue[head]
            head += 1
            let o = idx * 4
            pixels[o] = 0
            pixels[o + 1] = 0
            pixels[o + 2] = 0
            pixels[o + 3] = 0

            let x = idx % w
            let y = idx / w
            if x > 0 { tryEnqueue(x - 1, y) }
            if x + 1 < w { tryEnqueue(x + 1, y) }
            if y > 0 { tryEnqueue(x, y - 1) }
            if y + 1 < h { tryEnqueue(x, y + 1) }
        }
    }

    guard let outCG = ctx.makeImage() else { return false }
    let rep = NSBitmapImageRep(cgImage: outCG)
    guard let pngData = rep.representation(using: .png, properties: [:]) else { return false }
    do {
        try pngData.write(to: outputURL)
        return true
    } catch {
        return false
    }
}

guard CommandLine.arguments.count == 3 else {
    fputs("Usage: remove-bg <input> <output.png>\n", stderr)
    exit(1)
}

let inputURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outputURL = URL(fileURLWithPath: CommandLine.arguments[2])

var ok = false
if #available(macOS 14.0, *) {
    ok = runVisionCutout(inputURL: inputURL, outputURL: outputURL)
}
if !ok {
    ok = runEdgeFloodFillCutout(inputURL: inputURL, outputURL: outputURL)
}

exit(ok ? 0 : 3)
