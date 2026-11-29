import Foundation
import Vision
import CoreImage
import AppKit

// Batch cutout tool using Apple Vision (VNGenerateForegroundInstanceMaskRequest)
// Usage: cutout_batch <input_image> <output_dir> <cols> <rows> <target_size> <bottom_align:0|1> <name0> [name1 ...]

let args = CommandLine.arguments
guard args.count >= 8 else {
    fputs("Usage: cutout_batch <input> <outDir> <cols> <rows> <size> <bottomAlign:0|1> <name0> [name1 ...]\n", stderr)
    exit(1)
}

let inputPath = args[1]
let outDir = args[2]
let cols = Int(args[3]) ?? 2
let rows = Int(args[4]) ?? 2
let targetSize = Int(args[5]) ?? 448
let bottomAlign = (args[6] == "1")
let names = Array(args[7...])

let ciContext = CIContext(options: [.useSoftwareRenderer: false])

func removeBackground(from cgImage: CGImage) -> CGImage? {
    let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
    let request = VNGenerateForegroundInstanceMaskRequest()
    do {
        try handler.perform([request])
        guard let result = request.results?.first else {
            fputs("No foreground mask detected\n", stderr)
            return nil
        }
        let maskPixelBuffer = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
        let inputCI = CIImage(cgImage: cgImage)
        let maskCI = CIImage(cvPixelBuffer: maskPixelBuffer)
        let clearBG = CIImage(color: CIColor(red: 0, green: 0, blue: 0, alpha: 0)).cropped(to: inputCI.extent)

        let blend = CIFilter(name: "CIBlendWithMask")!
        blend.setValue(inputCI, forKey: kCIInputImageKey)
        blend.setValue(clearBG, forKey: kCIInputBackgroundImageKey)
        blend.setValue(maskCI, forKey: kCIInputMaskImageKey)
        guard let outputCI = blend.outputImage else { return nil }
        return ciContext.createCGImage(outputCI, from: inputCI.extent)
    } catch {
        fputs("Vision error: \(error)\n", stderr)
        return nil
    }
}

func trimAndFit(cgImage: CGImage, targetSize: Int, pad: Int, bottomAlign: Bool) -> CGImage? {
    let w = cgImage.width
    let h = cgImage.height
    let bytesPerRow = w * 4
    var pixels = [UInt8](repeating: 0, count: h * bytesPerRow)
    let colorSpace = CGColorSpaceCreateDeviceRGB()
    guard let ctx = CGContext(
        data: &pixels, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bytesPerRow,
        space: colorSpace, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return nil }
    ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: w, height: h))

    var minX = w, minY = h, maxX = 0, maxY = 0
    for y in 0..<h {
        let rowStart = y * bytesPerRow
        for x in 0..<w {
            let alpha = pixels[rowStart + x * 4 + 3]
            if alpha > 20 {
                if x < minX { minX = x }
                if x > maxX { maxX = x }
                if y < minY { minY = y }
                if y > maxY { maxY = y }
            }
        }
    }
    if minX > maxX || minY > maxY { return nil }
    let cropRect = CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1)
    guard let cropped = cgImage.cropping(to: cropRect) else { return nil }

    let avail = CGFloat(targetSize - pad * 2)
    let cw = CGFloat(cropped.width)
    let ch = CGFloat(cropped.height)
    let scale = min(avail / cw, avail / ch)
    let drawW = cw * scale
    let drawH = ch * scale
    let drawX = (CGFloat(targetSize) - drawW) / 2.0
    let drawY = bottomAlign ? CGFloat(pad) : (CGFloat(targetSize) - drawH) / 2.0

    guard let outCtx = CGContext(
        data: nil, width: targetSize, height: targetSize, bitsPerComponent: 8, bytesPerRow: targetSize * 4,
        space: colorSpace, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return nil }
    outCtx.interpolationQuality = .high
    outCtx.draw(cropped, in: CGRect(x: drawX, y: drawY, width: drawW, height: drawH))
    return outCtx.makeImage()
}

func savePNG(_ cgImage: CGImage, to path: String) -> Bool {
    let rep = NSBitmapImageRep(cgImage: cgImage)
    guard let data = rep.representation(using: .png, properties: [:]) else { return false }
    do {
        try data.write(to: URL(fileURLWithPath: path))
        return true
    } catch {
        fputs("Write error: \(error)\n", stderr)
        return false
    }
}

guard let nsImg = NSImage(contentsOfFile: inputPath),
      let fullCG = nsImg.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fputs("Failed to load image: \(inputPath)\n", stderr)
    exit(1)
}

try? FileManager.default.createDirectory(atPath: outDir, withIntermediateDirectories: true)
let cellW = fullCG.width / cols
let cellH = fullCG.height / rows
var idx = 0
for r in 0..<rows {
    for c in 0..<cols {
        if idx >= names.count { break }
        let name = names[idx]
        // Slight inset (2px) avoids any seam at quadrant midpoint
        let rect = CGRect(x: c * cellW + 2, y: r * cellH + 2, width: cellW - 4, height: cellH - 4)
        if let cell = fullCG.cropping(to: rect),
           let cut = removeBackground(from: cell),
           let fitted = trimAndFit(cgImage: cut, targetSize: targetSize, pad: 12, bottomAlign: bottomAlign) {
            let file = "\(outDir)/\(name).png"
            if savePNG(fitted, to: file) {
                print("OK \(file)")
            } else {
                fputs("FAIL save \(file)\n", stderr)
            }
        } else {
            fputs("WARN cell \(r),\(c) (\(name)) failed\n", stderr)
        }
        idx += 1
    }
}
