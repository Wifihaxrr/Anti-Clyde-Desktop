import Foundation
import Vision
import CoreImage
import AppKit

// Master photorealistic asset processor for Anti-Clyde Desktop
// Uses Apple Vision (VNGenerateForegroundInstanceMaskRequest) + alpha edge cleanup + largest-component speck removal.

let ciContext = CIContext(options: [.useSoftwareRenderer: false])
let brainDir = "/Users/randle/.gemini/antigravity/brain/cc1c5cc8-c305-41db-b03d-f74eb38b97fd"
let uploadDir = "\(brainDir)/.user_uploaded"
let posesDir = "/Users/randle/Desktop/clyde/assets/poses"
let treatsDir = "/Users/randle/Desktop/clyde/assets/treats"
let buildDir = "/Users/randle/Desktop/clyde/build"

try? FileManager.default.createDirectory(atPath: posesDir, withIntermediateDirectories: true)
try? FileManager.default.createDirectory(atPath: treatsDir, withIntermediateDirectories: true)
try? FileManager.default.createDirectory(atPath: buildDir, withIntermediateDirectories: true)

func loadCG(_ path: String) -> CGImage? {
    guard let ns = NSImage(contentsOfFile: path) else {
        fputs("FAIL load: \(path)\n", stderr)
        return nil
    }
    var rect = NSRect(origin: .zero, size: ns.size)
    // Prefer exact pixel dimensions from NSBitmapImageRep to avoid Retina 2x scaling surprises
    if let rep = ns.representations.first as? NSBitmapImageRep, let cg = rep.cgImage {
        return cg
    }
    return ns.cgImage(forProposedRect: &rect, context: nil, hints: nil)
}

func savePNG(_ cg: CGImage, to path: String) -> Bool {
    let rep = NSBitmapImageRep(cgImage: cg)
    guard let data = rep.representation(using: .png, properties: [:]) else { return false }
    do {
        try data.write(to: URL(fileURLWithPath: path))
        return true
    } catch {
        fputs("FAIL write \(path): \(error)\n", stderr)
        return false
    }
}

func removeBackground(from cgImage: CGImage) -> CGImage? {
    let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
    let request = VNGenerateForegroundInstanceMaskRequest()
    do {
        try handler.perform([request])
        guard let result = request.results?.first else { return nil }
        let maskBuf = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
        let inputCI = CIImage(cgImage: cgImage)
        let maskCI = CIImage(cvPixelBuffer: maskBuf)
        let clearBG = CIImage(color: CIColor(red: 0, green: 0, blue: 0, alpha: 0)).cropped(to: inputCI.extent)
        let blend = CIFilter(name: "CIBlendWithMask")!
        blend.setValue(inputCI, forKey: kCIInputImageKey)
        blend.setValue(clearBG, forKey: kCIInputBackgroundImageKey)
        blend.setValue(maskCI, forKey: kCIInputMaskImageKey)
        guard let out = blend.outputImage else { return nil }
        return ciContext.createCGImage(out, from: inputCI.extent)
    } catch {
        fputs("Vision err: \(error)\n", stderr)
        return nil
    }
}

// Keep only the largest connected opaque component (removes tiny stray specks / floor seams)
func keepLargestComponent(_ cgImage: CGImage) -> CGImage? {
    let w = cgImage.width
    let h = cgImage.height
    let bpr = w * 4
    var pixels = [UInt8](repeating: 0, count: h * bpr)
    let cs = CGColorSpaceCreateDeviceRGB()
    guard let ctx = CGContext(data: &pixels, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: w, height: h))

    var labels = [Int32](repeating: 0, count: w * h)
    var currentLabel: Int32 = 0
    var bestLabel: Int32 = 0
    var bestCount = 0
    var queue = [Int]()
    queue.reserveCapacity(w * h / 4)

    for y in 0..<h {
        for x in 0..<w {
            let idx = y * w + x
            if labels[idx] != 0 { continue }
            let alpha = pixels[idx * 4 + 3]
            if alpha <= 24 { continue }
            currentLabel += 1
            var count = 0
            queue.removeAll(keepingCapacity: true)
            queue.append(idx)
            labels[idx] = currentLabel
            var head = 0
            while head < queue.count {
                let cur = queue[head]
                head += 1
                count += 1
                let cx = cur % w
                let cy = cur / w
                if cx > 0 {
                    let n = cur - 1
                    if labels[n] == 0 && pixels[n * 4 + 3] > 24 { labels[n] = currentLabel; queue.append(n) }
                }
                if cx + 1 < w {
                    let n = cur + 1
                    if labels[n] == 0 && pixels[n * 4 + 3] > 24 { labels[n] = currentLabel; queue.append(n) }
                }
                if cy > 0 {
                    let n = cur - w
                    if labels[n] == 0 && pixels[n * 4 + 3] > 24 { labels[n] = currentLabel; queue.append(n) }
                }
                if cy + 1 < h {
                    let n = cur + w
                    if labels[n] == 0 && pixels[n * 4 + 3] > 24 { labels[n] = currentLabel; queue.append(n) }
                }
            }
            if count > bestCount {
                bestCount = count
                bestLabel = currentLabel
            }
        }
    }

    if bestLabel == 0 { return cgImage }

    // Dilate bestLabel by 2 pixels so soft anti-aliased fur edge stays untouched!
    var keep = [Bool](repeating: false, count: w * h)
    for y in 0..<h {
        for x in 0..<w {
            if labels[y * w + x] == bestLabel {
                for dy in -2...2 {
                    let ny = y + dy
                    if ny < 0 || ny >= h { continue }
                    for dx in -2...2 {
                        let nx = x + dx
                        if nx >= 0 && nx < w {
                            keep[ny * w + nx] = true
                        }
                    }
                }
            }
        }
    }

    for i in 0..<(w * h) {
        if !keep[i] {
            pixels[i * 4 + 0] = 0
            pixels[i * 4 + 1] = 0
            pixels[i * 4 + 2] = 0
            pixels[i * 4 + 3] = 0
        }
    }
    return ctx.makeImage()
}

func trimAndFit(_ cgImage: CGImage, targetSize: Int = 420, pad: Int = 12, bottomAlign: Bool = true, flipH: Bool = false, rotateDeg: CGFloat = 0) -> CGImage? {
    var src = cgImage
    if flipH || rotateDeg != 0 {
        let cs = CGColorSpaceCreateDeviceRGB()
        let w = src.width
        let h = src.height
        let dim = rotateDeg != 0 ? Int(hypot(Double(w), Double(h))) : max(w, h)
        let cw = rotateDeg != 0 ? dim : w
        let ch = rotateDeg != 0 ? dim : h
        guard let tctx = CGContext(data: nil, width: cw, height: ch, bitsPerComponent: 8, bytesPerRow: cw * 4,
                                   space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        tctx.interpolationQuality = .high
        tctx.translateBy(x: CGFloat(cw) / 2.0, y: CGFloat(ch) / 2.0)
        if flipH { tctx.scaleBy(x: -1, y: 1) }
        if rotateDeg != 0 { tctx.rotate(by: rotateDeg * .pi / 180.0) }
        tctx.draw(src, in: CGRect(x: -CGFloat(w) / 2.0, y: -CGFloat(h) / 2.0, width: CGFloat(w), height: CGFloat(h)))
        if let transformed = tctx.makeImage() { src = transformed }
    }

    let w = src.width
    let h = src.height
    let bpr = w * 4
    var pixels = [UInt8](repeating: 0, count: h * bpr)
    let cs = CGColorSpaceCreateDeviceRGB()
    guard let ctx = CGContext(data: &pixels, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    ctx.draw(src, in: CGRect(x: 0, y: 0, width: w, height: h))

    var minX = w, minY = h, maxX = 0, maxY = 0
    for y in 0..<h {
        let row = y * bpr
        for x in 0..<w {
            if pixels[row + x * 4 + 3] > 20 {
                if x < minX { minX = x }
                if x > maxX { maxX = x }
                if y < minY { minY = y }
                if y > maxY { maxY = y }
            }
        }
    }
    if minX > maxX || minY > maxY { return nil }
    let cropRect = CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1)
    guard let cropped = src.cropping(to: cropRect) else { return nil }

    let avail = CGFloat(targetSize - pad * 2)
    let cw = CGFloat(cropped.width)
    let ch = CGFloat(cropped.height)
    let scale = min(avail / cw, avail / ch)
    let drawW = cw * scale
    let drawH = ch * scale
    let drawX = (CGFloat(targetSize) - drawW) / 2.0
    let drawY = bottomAlign ? CGFloat(pad) : (CGFloat(targetSize) - drawH) / 2.0

    guard let outCtx = CGContext(data: nil, width: targetSize, height: targetSize, bitsPerComponent: 8, bytesPerRow: targetSize * 4,
                                 space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    outCtx.interpolationQuality = .high
    outCtx.draw(cropped, in: CGRect(x: drawX, y: drawY, width: drawW, height: drawH))
    return outCtx.makeImage()
}

struct QuadSpec {
    let sheet: String
    let col: Int
    let row: Int
    let name: String
    let bottomAlign: Bool
    let flipH: Bool
}

let s01 = "\(brainDir)/sheet_01_idle_1795849310171.jpg"
let s02 = "\(brainDir)/sheet_02_walk_right_v2_1795849486688.jpg"
let s03v1 = "\(brainDir)/sheet_03_walk_left_1795849465235.jpg"
let s03v3 = "\(brainDir)/sheet_03_walk_left_1795849505870.jpg"
let s04v1 = "\(brainDir)/sheet_04_zoomies_1795849464690.jpg"
let s04v2 = "\(brainDir)/sheet_04_zoomies_1795849486592.jpg"
let s05 = "\(brainDir)/sheet_05_roam_3d_1795849466323.jpg"
let s06v1 = "\(brainDir)/sheet_06_purrpop_1795849460966.jpg"
let s06v2 = "\(brainDir)/sheet_06_purrpop_v2_1795849480598.jpg"
let s07 = "\(brainDir)/sheet_07_eating_1795849475503.jpg"
let s08v2 = "\(brainDir)/sheet_08_belly_pet_v2_1795849484592.jpg"

// 39 Studio Photorealistic Clyde Poses!
let specs: [QuadSpec] = [
    // Sheet 01 — Idle & Sitting (4)
    QuadSpec(sheet: s01, col: 0, row: 0, name: "idle_sit", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s01, col: 1, row: 0, name: "idle_tilt", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s01, col: 0, row: 1, name: "idle_slowblink", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s01, col: 1, row: 1, name: "idle_meow", bottomAlign: true, flipH: false),

    // Sheet 02 + extra 3/4 angles from s03v1 — Walk Right (7)
    QuadSpec(sheet: s02, col: 0, row: 0, name: "walk_r_1", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s02, col: 1, row: 0, name: "walk_r_2", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s02, col: 0, row: 1, name: "walk_r_3", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s02, col: 1, row: 1, name: "walk_r_4", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s03v1, col: 0, row: 0, name: "walk_r_5", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s03v1, col: 1, row: 0, name: "walk_r_6", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s03v1, col: 1, row: 1, name: "walk_r_7", bottomAlign: true, flipH: false),

    // Sheet 03v3 + s03v1 BL — Walk Left (5)
    QuadSpec(sheet: s03v3, col: 0, row: 0, name: "walk_l_1", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s03v3, col: 1, row: 0, name: "walk_l_2", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s03v3, col: 0, row: 1, name: "walk_l_3", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s03v3, col: 1, row: 1, name: "walk_l_4", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s03v1, col: 0, row: 1, name: "walk_l_5", bottomAlign: true, flipH: false),

    // Sheet 04 — Zoomies, Trot & Mid-Air Pounce (4, cherry-picked cleanest!)
    QuadSpec(sheet: s04v2, col: 0, row: 0, name: "run_r_1", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s04v2, col: 1, row: 0, name: "leap_pounce_r", bottomAlign: false, flipH: false),
    QuadSpec(sheet: s04v2, col: 0, row: 1, name: "run_l_1", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s04v1, col: 1, row: 1, name: "run_r_2", bottomAlign: true, flipH: false),

    // Sheet 05 — Full-Screen 3D Roaming (4)
    QuadSpec(sheet: s05, col: 0, row: 0, name: "walk_down_1", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s05, col: 1, row: 0, name: "walk_down_2", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s05, col: 0, row: 1, name: "walk_up_r", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s05, col: 1, row: 1, name: "walk_up_l", bottomAlign: true, flipH: false),

    // Sheet 06 v1 + v2 — Purr Pop Hand-Feeding & Licking (7)
    QuadSpec(sheet: s06v2, col: 0, row: 0, name: "purrpop_sniff", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s06v2, col: 1, row: 0, name: "purrpop_lick_1", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s06v1, col: 1, row: 0, name: "purrpop_lick_2", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s06v2, col: 0, row: 1, name: "purrpop_lick_bliss", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s06v1, col: 0, row: 1, name: "purrpop_lick_scrunch", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s06v2, col: 1, row: 1, name: "purrpop_lip_lick", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s06v1, col: 1, row: 1, name: "purrpop_lip_lick_alert", bottomAlign: true, flipH: false),

    // Sheet 07 — Wet Food Bowl, Crunchy Snacks & Paw Wave/Beg (4)
    QuadSpec(sheet: s07, col: 0, row: 0, name: "eat_bowl_1", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s07, col: 1, row: 0, name: "eat_bowl_2", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s07, col: 0, row: 1, name: "eat_crunch", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s07, col: 1, row: 1, name: "paw_wave_beg", bottomAlign: true, flipH: false),

    // Sheet 08 — Belly-Up Lounge & Petting Bliss (4)
    // Note: top-left of s08v2 is horizontally flipped so Clyde's orange lip spot is on Clyde's RIGHT upper lip (viewer's left)!
    QuadSpec(sheet: s08v2, col: 0, row: 0, name: "belly_up_sweet", bottomAlign: true, flipH: true),
    QuadSpec(sheet: s08v2, col: 1, row: 0, name: "belly_up_rub_bliss", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s08v2, col: 0, row: 1, name: "pet_lean_arch", bottomAlign: true, flipH: false),
    QuadSpec(sheet: s08v2, col: 1, row: 1, name: "pet_purr_melt", bottomAlign: true, flipH: false),
]

var sheetCache = [String: CGImage]()
var okCount = 0

for spec in specs {
    if sheetCache[spec.sheet] == nil {
        sheetCache[spec.sheet] = loadCG(spec.sheet)
    }
    guard let full = sheetCache[spec.sheet] else { continue }
    let cw = full.width / 2
    let ch = full.height / 2
    let rect = CGRect(x: spec.col * cw + 4, y: spec.row * ch + 4, width: cw - 8, height: ch - 8)
    guard let cell = full.cropping(to: rect),
          let cut = removeBackground(from: cell),
          let clean = keepLargestComponent(cut),
          let fitted = trimAndFit(clean, targetSize: 420, pad: 12, bottomAlign: spec.bottomAlign, flipH: spec.flipH) else {
        fputs("WARN failed studio pose: \(spec.name)\n", stderr)
        continue
    }
    let outPath = "\(posesDir)/\(spec.name).png"
    if savePNG(fitted, to: outPath) {
        okCount += 1
        print("POSE \(okCount): \(spec.name)")
    }
}

// 8 Authentic Real-Photo Cutout Poses of Clyde himself!
let realPhotos: [(String, String, Bool, CGFloat)] = [
    ("media_1795849087283_8a754f42.jpg", "real_belly_couch", true, 0),
    ("media_1795849083272_8bb27750.jpg", "real_lounge_sun", true, 0),
    ("media_1795849094539_6e9980d4.jpg", "real_splay_lounge", true, 0),
    ("media_1795849099911_c07fbbde.jpg", "real_sit_tailout", true, 0),
    ("media_1795849100975_97d1f67d.jpg", "real_walk_step", true, 0),
    ("media_1795849097959_1ea5a89c.jpg", "real_sniff_floor", true, 0),
    ("media_1795849124618_09ad6b4d.jpg", "real_nap_toebeans", true, 0),
    ("media_1795849077714_012ce0f4.jpg", "real_eat_greenplate", true, 0),
]

for (file, name, bottomAlign, rot) in realPhotos {
    let path = "\(uploadDir)/\(file)"
    guard let full = loadCG(path),
          let cut = removeBackground(from: full),
          let clean = keepLargestComponent(cut),
          let fitted = trimAndFit(clean, targetSize: 420, pad: 12, bottomAlign: bottomAlign, flipH: false, rotateDeg: rot) else {
        fputs("WARN failed real photo: \(name)\n", stderr)
        continue
    }
    let outPath = "\(posesDir)/\(name).png"
    if savePNG(fitted, to: outPath) {
        okCount += 1
        print("POSE \(okCount): \(name)")
    }
}

// 3 Screen-Peeking Poses (peeking up from bottom of screen — head + ears + eyes + lip spot cleanly framed!)
let peekSources: [(String, String)] = [
    ("idle_sit", "peek_alert"),
    ("idle_tilt", "peek_tilt"),
    ("idle_meow", "peek_meow"),
]
for (srcName, outName) in peekSources {
    guard let img = loadCG("\(posesDir)/\(srcName).png") else { continue }
    let cropH = Int(Double(img.height) * 0.50)
    // CoreGraphics CGImage.cropping uses top-left origin!
    guard let topPart = img.cropping(to: CGRect(x: 0, y: 0, width: img.width, height: cropH)) else { continue }
    let outSize = 420
    let cs = CGColorSpaceCreateDeviceRGB()
    guard let ctx = CGContext(data: nil, width: outSize, height: outSize, bitsPerComponent: 8, bytesPerRow: outSize * 4,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { continue }
    ctx.interpolationQuality = .high
    // Draw at very bottom edge of canvas (y=0 in CoreGraphics is bottom!)
    let scale = CGFloat(outSize - 24) / CGFloat(topPart.width)
    let dw = CGFloat(topPart.width) * scale
    let dh = CGFloat(topPart.height) * scale
    ctx.draw(topPart, in: CGRect(x: (CGFloat(outSize) - dw) / 2.0, y: 0, width: dw, height: dh))
    if let res = ctx.makeImage(), savePNG(res, to: "\(posesDir)/\(outName).png") {
        okCount += 1
        print("POSE \(okCount): \(outName)")
    }
}

print("TOTAL_CLYDE_POSES=\(okCount)")

// Build Contact Sheet Montage of ALL poses so we can visually inspect EVERY SINGLE ONE!
let poseFiles = ((try? FileManager.default.contentsOfDirectory(atPath: posesDir)) ?? [])
    .filter { $0.hasSuffix(".png") }
    .sorted()

let mCols = 8
let mRows = (poseFiles.count + mCols - 1) / mCols
let tile = 200
let mw = mCols * tile
let mh = mRows * tile
let cs = CGColorSpaceCreateDeviceRGB()
if let mctx = CGContext(data: nil, width: mw, height: mh, bitsPerComponent: 8, bytesPerRow: mw * 4,
                        space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
    // Soft checkerboard/slate background so both white fur & transparency show clearly!
    mctx.setFillColor(CGColor(red: 0.18, green: 0.21, blue: 0.26, alpha: 1.0))
    mctx.fill(CGRect(x: 0, y: 0, width: mw, height: mh))
    for (i, fname) in poseFiles.enumerated() {
        let c = i % mCols
        let r = i / mCols
        let x = CGFloat(c * tile)
        let y = CGFloat((mRows - 1 - r) * tile)
        mctx.setStrokeColor(CGColor(red: 0.35, green: 0.4, blue: 0.48, alpha: 0.5))
        mctx.stroke(CGRect(x: x + 1, y: y + 1, width: CGFloat(tile - 2), height: CGFloat(tile - 2)))
        if let cg = loadCG("\(posesDir)/\(fname)") {
            mctx.draw(cg, in: CGRect(x: x + 8, y: y + 18, width: CGFloat(tile - 16), height: CGFloat(tile - 24)))
        }
    }
    if let montage = mctx.makeImage() {
        _ = savePNG(montage, to: "/Users/randle/Desktop/clyde/raw_sheets/contact_sheet_50.png")
        print("SAVED_MONTAGE /Users/randle/Desktop/clyde/raw_sheets/contact_sheet_50.png")
    }
}

// Create App Icon (1024x1024 rounded warm portrait of Clyde with his signature lip spot!)
if let hero = loadCG("\(posesDir)/idle_sit.png") {
    let iconSize = 1024
    if let ictx = CGContext(data: nil, width: iconSize, height: iconSize, bitsPerComponent: 8, bytesPerRow: iconSize * 4,
                            space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
        let rect = CGRect(x: 32, y: 32, width: 960, height: 960)
        let path = CGPath(roundedRect: rect, cornerWidth: 210, cornerHeight: 210, transform: nil)
        ictx.addPath(path)
        ictx.clip()
        // Warm cream-to-amber soft studio backdrop
        let gradColors = [
            CGColor(red: 1.0, green: 0.95, blue: 0.86, alpha: 1.0),
            CGColor(red: 0.96, green: 0.78, blue: 0.56, alpha: 1.0)
        ] as CFArray
        if let grad = CGGradient(colorsSpace: cs, colors: gradColors, locations: [0.0, 1.0]) {
            ictx.drawLinearGradient(grad, start: CGPoint(x: 512, y: 1024), end: CGPoint(x: 512, y: 0), options: [])
        }
        ictx.interpolationQuality = .high
        ictx.draw(hero, in: CGRect(x: 64, y: 40, width: 900, height: 900))
        if let iconCG = ictx.makeImage() {
            _ = savePNG(iconCG, to: "\(buildDir)/icon.png")
            print("SAVED_ICON \(buildDir)/icon.png")
        }
    }
    // Also crisp 64x64 tray icon
    if let tctx = CGContext(data: nil, width: 64, height: 64, bitsPerComponent: 8, bytesPerRow: 64 * 4,
                            space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
        tctx.interpolationQuality = .high
        tctx.draw(hero, in: CGRect(x: 2, y: 2, width: 60, height: 60))
        if let trayCG = tctx.makeImage() {
            _ = savePNG(trayCG, to: "/Users/randle/Desktop/clyde/assets/tray_icon.png")
            print("SAVED_TRAY /Users/randle/Desktop/clyde/assets/tray_icon.png")
        }
    }
}
