import Foundation
import Vision
import CoreImage
import AppKit

// V2 Master Asset Processor for Anti-Clyde Desktop
// Key animation fix: Shared-scale + torso-centroid X + paw-baseline Y alignment across every walk/run/mouse cycle!

let ciContext = CIContext(options: [.useSoftwareRenderer: false])
let brainDir = "/Users/randle/.gemini/antigravity/brain/cc1c5cc8-c305-41db-b03d-f74eb38b97fd"
let posesDir = "/Users/randle/Desktop/clyde/assets/poses"
let treatsDir = "/Users/randle/Desktop/clyde/assets/treats"
let mouseDir = "/Users/randle/Desktop/clyde/assets/mouse"
let rawDir = "/Users/randle/Desktop/clyde/raw_sheets"

try? FileManager.default.createDirectory(atPath: posesDir, withIntermediateDirectories: true)
try? FileManager.default.createDirectory(atPath: treatsDir, withIntermediateDirectories: true)
try? FileManager.default.createDirectory(atPath: mouseDir, withIntermediateDirectories: true)
try? FileManager.default.createDirectory(atPath: rawDir, withIntermediateDirectories: true)

let cs = CGColorSpaceCreateDeviceRGB()

func loadCG(_ path: String) -> CGImage? {
    guard let ns = NSImage(contentsOfFile: path) else {
        fputs("FAIL load: \(path)\n", stderr)
        return nil
    }
    if let rep = ns.representations.first as? NSBitmapImageRep, let cg = rep.cgImage { return cg }
    var r = NSRect(origin: .zero, size: ns.size)
    return ns.cgImage(forProposedRect: &r, context: nil, hints: nil)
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

func keepLargestComponent(_ cgImage: CGImage, keepMultipleLarge: Bool = false) -> CGImage? {
    let w = cgImage.width
    let h = cgImage.height
    let bpr = w * 4
    var pixels = [UInt8](repeating: 0, count: h * bpr)
    guard let ctx = CGContext(data: &pixels, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: w, height: h))

    var labels = [Int32](repeating: 0, count: w * h)
    var counts = [Int32: Int]()
    var currentLabel: Int32 = 0
    var bestLabel: Int32 = 0
    var bestCount = 0
    var queue = [Int]()
    queue.reserveCapacity(w * h / 4)

    for y in 0..<h {
        for x in 0..<w {
            let idx = y * w + x
            if labels[idx] != 0 || pixels[idx * 4 + 3] <= 24 { continue }
            currentLabel += 1
            var count = 0
            queue.removeAll(keepingCapacity: true)
            queue.append(idx)
            labels[idx] = currentLabel
            var head = 0
            while head < queue.count {
                let cur = queue[head]; head += 1; count += 1
                let cx = cur % w; let cy = cur / w
                if cx > 0 { let n = cur - 1; if labels[n] == 0 && pixels[n * 4 + 3] > 24 { labels[n] = currentLabel; queue.append(n) } }
                if cx + 1 < w { let n = cur + 1; if labels[n] == 0 && pixels[n * 4 + 3] > 24 { labels[n] = currentLabel; queue.append(n) } }
                if cy > 0 { let n = cur - w; if labels[n] == 0 && pixels[n * 4 + 3] > 24 { labels[n] = currentLabel; queue.append(n) } }
                if cy + 1 < h { let n = cur + w; if labels[n] == 0 && pixels[n * 4 + 3] > 24 { labels[n] = currentLabel; queue.append(n) } }
            }
            counts[currentLabel] = count
            if count > bestCount { bestCount = count; bestLabel = currentLabel }
        }
    }
    if bestLabel == 0 { return cgImage }

    var validLabels = Set<Int32>([bestLabel])
    if keepMultipleLarge {
        for (lbl, cnt) in counts where cnt >= max(300, bestCount / 30) {
            validLabels.insert(lbl)
        }
    }

    var keep = [Bool](repeating: false, count: w * h)
    for y in 0..<h {
        for x in 0..<w {
            if validLabels.contains(labels[y * w + x]) {
                for dy in -2...2 {
                    let ny = y + dy
                    if ny < 0 || ny >= h { continue }
                    for dx in -2...2 {
                        let nx = x + dx
                        if nx >= 0 && nx < w { keep[ny * w + nx] = true }
                    }
                }
            }
        }
    }
    for i in 0..<(w * h) where !keep[i] {
        pixels[i * 4 + 0] = 0; pixels[i * 4 + 1] = 0; pixels[i * 4 + 2] = 0; pixels[i * 4 + 3] = 0
    }
    return ctx.makeImage()
}

struct CutFrame {
    let name: String
    let image: CGImage
    let minX: Int
    let maxX: Int
    let minY: Int // top-down pixel coordinates (0 = top)
    let maxY: Int // bottom-most opaque pixel row (paw baseline!)
    let torsoCenterX: Double // centroid X of middle-upper torso band (ignores swinging legs!)
    var width: Int { maxX - minX + 1 }
    var height: Int { maxY - minY + 1 }
}

func analyzeCut(_ cgImage: CGImage, name: String) -> CutFrame? {
    let w = cgImage.width
    let h = cgImage.height
    let bpr = w * 4
    var pixels = [UInt8](repeating: 0, count: h * bpr)
    guard let ctx = CGContext(data: &pixels, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: w, height: h))

    var minX = w, minY = h, maxX = 0, maxY = 0
    for y in 0..<h {
        let row = y * bpr
        for x in 0..<w {
            if pixels[row + x * 4 + 3] > 28 {
                if x < minX { minX = x }
                if x > maxX { maxX = x }
                if y < minY { minY = y }
                if y > maxY { maxY = y }
            }
        }
    }
    if minX > maxX || minY > maxY { return nil }

    // Torso band: 32%..68% down from top of bounding box (cat's steady chest/back, NOT swinging paws or tail tip!)
    let bandTop = minY + Int(Double(maxY - minY) * 0.34)
    let bandBot = minY + Int(Double(maxY - minY) * 0.68)
    var sumX = 0.0
    var sumW = 0.0
    for y in bandTop...bandBot {
        let row = y * bpr
        for x in minX...maxX {
            let a = Double(pixels[row + x * 4 + 3])
            if a > 60 {
                sumX += Double(x) * a
                sumW += a
            }
        }
    }
    let torsoX = sumW > 0 ? (sumX / sumW) : Double(minX + maxX) / 2.0
    return CutFrame(name: name, image: cgImage, minX: minX, maxX: maxX, minY: minY, maxY: maxY, torsoCenterX: torsoX)
}

// Render an entire cycle with ONE shared scale factor, torso X locked to center, and paws locked to bottom baseline!
func processLockedCycle(sheetPath: String, cols: Int, rows: Int, cells: [(Int, Int, String)], outDir: String, targetSize: Int = 448, pad: Int = 14) -> [String] {
    guard let full = loadCG(sheetPath) else { return [] }
    let cellW = full.width / cols
    let cellH = full.height / rows
    var frames = [CutFrame]()

    for (c, r, name) in cells {
        let rect = CGRect(x: c * cellW + 4, y: r * cellH + 4, width: cellW - 8, height: cellH - 8)
        guard let sub = full.cropping(to: rect),
              let cut = removeBackground(from: sub),
              let clean = keepLargestComponent(cut),
              let cf = analyzeCut(clean, name: name) else {
            fputs("WARN cycle frame failed: \(name)\n", stderr)
            continue
        }
        frames.append(cf)
    }
    guard !frames.isEmpty else { return [] }

    // Compute ONE shared scale across ALL frames in the cycle so body size NEVER pulses!
    let avail = Double(targetSize - pad * 2)
    var maxHalfW = 1.0
    var maxH = 1.0
    for f in frames {
        let leftDist = f.torsoCenterX - Double(f.minX)
        let rightDist = Double(f.maxX) - f.torsoCenterX
        maxHalfW = max(maxHalfW, leftDist, rightDist)
        maxH = max(maxH, Double(f.height))
    }
    let sharedScale = min((avail / 2.0) / maxHalfW, avail / maxH)

    var saved = [String]()
    for f in frames {
        guard let cropped = f.image.cropping(to: CGRect(x: f.minX, y: f.minY, width: f.width, height: f.height)) else { continue }
        let drawW = Double(f.width) * sharedScale
        let drawH = Double(f.height) * sharedScale
        // Place torsoCenterX at exact horizontal center of output canvas!
        let localTorsoX = (f.torsoCenterX - Double(f.minX)) * sharedScale
        let drawX = Double(targetSize) / 2.0 - localTorsoX
        let drawY = Double(pad) // CoreGraphics origin is bottom-left, so y=pad locks paws to exact floor line!

        guard let outCtx = CGContext(data: nil, width: targetSize, height: targetSize, bitsPerComponent: 8, bytesPerRow: targetSize * 4,
                                     space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { continue }
        outCtx.interpolationQuality = .high
        outCtx.draw(cropped, in: CGRect(x: drawX, y: drawY, width: drawW, height: drawH))
        if let outCG = outCtx.makeImage() {
            let dest = "\(outDir)/\(f.name).png"
            if savePNG(outCG, to: dest) {
                saved.append(dest)
                print("LOCKED_CYCLE OK: \(f.name) (scale=\(String(format: "%.3f", sharedScale)))")
            }
        }
    }
    return saved
}

func processSingleCell(sheetPath: String, cols: Int, rows: Int, col: Int, row: Int, inset: Int, outPath: String, targetSize: Int = 448, pad: Int = 14, bottomAlign: Bool = true, keepMultiple: Bool = false, squashY: CGFloat = 1.0) {
    guard let full = loadCG(sheetPath) else { return }
    let cellW = full.width / cols
    let cellH = full.height / rows
    let rect = CGRect(x: col * cellW + inset, y: row * cellH + inset, width: cellW - inset * 2, height: cellH - inset * 2)
    guard let sub = full.cropping(to: rect),
          let cut = removeBackground(from: sub),
          let clean = keepLargestComponent(cut, keepMultipleLarge: keepMultiple),
          let cf = analyzeCut(clean, name: outPath),
          let cropped = clean.cropping(to: CGRect(x: cf.minX, y: cf.minY, width: cf.width, height: cf.height)) else {
        fputs("WARN single failed: \(outPath)\n", stderr)
        return
    }
    let avail = CGFloat(targetSize - pad * 2)
    let cw = CGFloat(cropped.width)
    let ch = CGFloat(cropped.height) * squashY
    let scale = min(avail / cw, avail / ch)
    let dw = cw * scale
    let dh = ch * scale
    let dx = (CGFloat(targetSize) - dw) / 2.0
    let dy = bottomAlign ? CGFloat(pad) : (CGFloat(targetSize) - dh) / 2.0

    guard let outCtx = CGContext(data: nil, width: targetSize, height: targetSize, bitsPerComponent: 8, bytesPerRow: targetSize * 4,
                                 space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
    outCtx.interpolationQuality = .high
    if squashY < 0.99 {
        // Soft natural floor shadow under the tilted green saucer plate!
        outCtx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 0.25))
        outCtx.fillEllipse(in: CGRect(x: dx + dw * 0.04, y: dy - 8, width: dw * 0.92, height: dh * 0.92))
    }
    outCtx.draw(cropped, in: CGRect(x: dx, y: dy, width: dw, height: dh))
    if let res = outCtx.makeImage(), savePNG(res, to: outPath) {
        print("SINGLE OK: \(outPath)")
    }
}

// 1. NEW LOCKED 8-FRAME WALK RIGHT CYCLE (all with white collar, white rump spot, lip spot, locked tail & scale!)
let walkRightSheet = "\(brainDir)/v2_walk_right_6f_1795890376194.jpg"
let walkRightFiles = processLockedCycle(
    sheetPath: walkRightSheet, cols: 3, rows: 3,
    cells: [
        (0, 0, "walk_r_1"), (1, 0, "walk_r_2"), (2, 0, "walk_r_3"),
        (0, 1, "walk_r_4"), (1, 1, "walk_r_5"), (2, 1, "walk_r_6"),
        (0, 2, "walk_r_7"), (1, 2, "walk_r_8")
    ],
    outDir: posesDir, targetSize: 448, pad: 14
)

// 2. NEW LOCKED 8-FRAME WALK LEFT CYCLE (all walking LEFT, white collar, white rump spot, orange left-arm cuff, locked tail & scale!)
let walkLeftSheet = "\(brainDir)/v2_walk_left_6f_1795890350637.jpg"
let walkLeftFiles = processLockedCycle(
    sheetPath: walkLeftSheet, cols: 3, rows: 3,
    cells: [
        (0, 0, "walk_l_1"), (1, 0, "walk_l_2"), (2, 0, "walk_l_3"),
        (0, 1, "walk_l_4"), (1, 1, "walk_l_5"), (2, 1, "walk_l_6"),
        (0, 2, "walk_l_7"), (1, 2, "walk_l_8")
    ],
    outDir: posesDir, targetSize: 448, pad: 14
)

// 3. LOCKED 4-FRAME SPRINT & CHASE RIGHT CYCLE (with white rump spot + lip spot!)
let sprintSheet = "\(brainDir)/v2_sprint_chase_4f_1795890368672.jpg"
_ = processLockedCycle(
    sheetPath: sprintSheet, cols: 2, rows: 2,
    cells: [
        (0, 0, "sprint_r_1"), (1, 0, "sprint_r_2"),
        (0, 1, "sprint_r_3"), (1, 1, "sprint_r_4")
    ],
    outDir: posesDir, targetSize: 448, pad: 14
)

// 4. MOUSE HUNT, STALK, BUTT-WIGGLE, CATCH PIN & PROUD VICTORY CARRY!
let huntSheet = "\(brainDir)/v2_mouse_hunt_catch_1795890354892.jpg"
processSingleCell(sheetPath: huntSheet, cols: 2, rows: 2, col: 0, row: 0, inset: 6, outPath: "\(posesDir)/hunt_stalk.png")
processSingleCell(sheetPath: huntSheet, cols: 2, rows: 2, col: 1, row: 0, inset: 6, outPath: "\(posesDir)/hunt_wiggle.png")
processSingleCell(sheetPath: huntSheet, cols: 2, rows: 2, col: 0, row: 1, inset: 6, outPath: "\(posesDir)/mouse_caught_pin.png", keepMultiple: true)
processSingleCell(sheetPath: huntSheet, cols: 2, rows: 2, col: 1, row: 1, inset: 6, outPath: "\(posesDir)/mouse_caught_carry.png", keepMultiple: true)

// 5. COZY LIFE POSES: Plump Loaf, Curled Cinnamon-Roll Nap, Big Stretch (natural rump spot!), Grooming Paw!
let sleepClean = "\(brainDir)/v2_sleep_stretch_groom_1795890392181.jpg"
let sleepStretch = "\(brainDir)/v2_sleep_stretch_groom_1795890373388.jpg"
processSingleCell(sheetPath: sleepClean, cols: 2, rows: 2, col: 0, row: 0, inset: 6, outPath: "\(posesDir)/loaf_awake.png")
processSingleCell(sheetPath: sleepClean, cols: 2, rows: 2, col: 1, row: 0, inset: 6, outPath: "\(posesDir)/nap_curled.png")
processSingleCell(sheetPath: sleepStretch, cols: 2, rows: 2, col: 0, row: 1, inset: 6, outPath: "\(posesDir)/stretch_front.png")
processSingleCell(sheetPath: sleepClean, cols: 2, rows: 2, col: 1, row: 1, inset: 6, outPath: "\(posesDir)/groom_paw.png")

// 6. PHOTOREALISTIC ANIMATED LIVE SCURRYING MOUSE (4 locked frames!)
let mouseSheet = "\(brainDir)/v2_live_mouse_4f_fixed_1795890329269.jpg"
_ = processLockedCycle(
    sheetPath: mouseSheet, cols: 2, rows: 2,
    cells: [
        (0, 0, "mouse_r_1"), (1, 0, "mouse_r_2"),
        (0, 1, "mouse_l_1"), (1, 1, "mouse_l_2")
    ],
    outDir: mouseDir, targetSize: 220, pad: 10
)

// 7. STUDIO PHOTOGRAPHIC BONKERS PURR POPS & CLYDE'S GREEN WET FOOD PLATE!
let treatsSheet = "\(brainDir)/v2_studio_treats_4_1795890354189.jpg"
// Generous inset=20px completely excludes the thin white center divider line!
processSingleCell(sheetPath: treatsSheet, cols: 2, rows: 2, col: 0, row: 0, inset: 22, outPath: "\(treatsDir)/purrpop_chicken.png", targetSize: 320, pad: 12, bottomAlign: false)
processSingleCell(sheetPath: treatsSheet, cols: 2, rows: 2, col: 1, row: 0, inset: 22, outPath: "\(treatsDir)/purrpop_salmon.png", targetSize: 320, pad: 12, bottomAlign: false)
processSingleCell(sheetPath: treatsSheet, cols: 2, rows: 2, col: 0, row: 1, inset: 22, outPath: "\(treatsDir)/purrpop_catnip.png", targetSize: 320, pad: 12, bottomAlign: false)
// Perspective-foreshortened 3/4 view of Clyde's real bright lime-green wet food saucer!
processSingleCell(sheetPath: treatsSheet, cols: 2, rows: 2, col: 1, row: 1, inset: 22, outPath: "\(treatsDir)/wetfood_greenplate.png", targetSize: 320, pad: 24, bottomAlign: false, squashY: 0.62)

// Also replace catnip_mouse.png with our photorealistic fuzzy mouse sprite!
if let mouseImg = loadCG("\(mouseDir)/mouse_r_2.png") {
    _ = savePNG(mouseImg, to: "\(treatsDir)/catnip_mouse.png")
    print("UPDATED catnip_mouse.png to photorealistic fuzzy mouse!")
}

// 8. Build Onion-Skin Alignment Verification Sheet (verify ZERO jump / ZERO scale pulse!)
func makeWalkCheckSheet() {
    let tile = 200
    let mw = 9 * tile
    let mh = 2 * tile
    guard let mctx = CGContext(data: nil, width: mw, height: mh, bitsPerComponent: 8, bytesPerRow: mw * 4,
                               space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
    mctx.setFillColor(CGColor(red: 0.16, green: 0.19, blue: 0.24, alpha: 1))
    mctx.fill(CGRect(x: 0, y: 0, width: mw, height: mh))

    let rowsData: [[String]] = [walkRightFiles, walkLeftFiles]
    for (rIdx, files) in rowsData.enumerated() {
        let y = CGFloat((1 - rIdx) * tile)
        // Draw floor baseline red guide across whole row so we can check paw grounding!
        mctx.setStrokeColor(CGColor(red: 1.0, green: 0.45, blue: 0.25, alpha: 0.7))
        mctx.setLineWidth(1.5)
        mctx.move(to: CGPoint(x: 0, y: y + 14))
        mctx.addLine(to: CGPoint(x: CGFloat(mw), y: y + 14))
        mctx.strokePath()

        for (i, path) in files.prefix(8).enumerated() {
            if let cg = loadCG(path) {
                mctx.draw(cg, in: CGRect(x: CGFloat(i * tile), y: y, width: CGFloat(tile), height: CGFloat(tile)))
            }
        }
        // 9th column = Onion-skin overlay of ALL 8 frames stacked on top of each other!
        mctx.saveGState()
        mctx.setAlpha(0.24)
        for path in files.prefix(8) {
            if let cg = loadCG(path) {
                mctx.draw(cg, in: CGRect(x: CGFloat(8 * tile), y: y, width: CGFloat(tile), height: CGFloat(tile)))
            }
        }
        mctx.restoreGState()
    }
    if let img = mctx.makeImage() {
        _ = savePNG(img, to: "\(rawDir)/v2_walk_alignment_check.png")
        print("SAVED v2_walk_alignment_check.png")
    }
}
makeWalkCheckSheet()

// 9. Build New Poses + Mouse + Studio Treats Verification Sheet
let previewList = [
    "\(posesDir)/hunt_stalk.png", "\(posesDir)/hunt_wiggle.png", "\(posesDir)/mouse_caught_pin.png", "\(posesDir)/mouse_caught_carry.png",
    "\(posesDir)/loaf_awake.png", "\(posesDir)/nap_curled.png", "\(posesDir)/stretch_front.png", "\(posesDir)/groom_paw.png",
    "\(posesDir)/sprint_r_1.png", "\(posesDir)/sprint_r_2.png", "\(posesDir)/sprint_r_3.png", "\(posesDir)/sprint_r_4.png",
    "\(mouseDir)/mouse_r_1.png", "\(mouseDir)/mouse_r_2.png", "\(mouseDir)/mouse_l_1.png", "\(mouseDir)/mouse_l_2.png",
    "\(treatsDir)/purrpop_chicken.png", "\(treatsDir)/purrpop_salmon.png", "\(treatsDir)/purrpop_catnip.png", "\(treatsDir)/wetfood_greenplate.png"
]
let pCols = 4, pRows = 5, pTile = 210
if let pctx = CGContext(data: nil, width: pCols * pTile, height: pRows * pTile, bitsPerComponent: 8, bytesPerRow: pCols * pTile * 4,
                        space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
    pctx.setFillColor(CGColor(red: 0.16, green: 0.19, blue: 0.24, alpha: 1))
    pctx.fill(CGRect(x: 0, y: 0, width: pCols * pTile, height: pRows * pTile))
    for (i, p) in previewList.enumerated() {
        let c = i % pCols, r = i / pCols
        let x = CGFloat(c * pTile), y = CGFloat((pRows - 1 - r) * pTile)
        if let cg = loadCG(p) {
            pctx.draw(cg, in: CGRect(x: x + 8, y: y + 8, width: CGFloat(pTile - 16), height: CGFloat(pTile - 16)))
        }
    }
    if let img = pctx.makeImage() {
        _ = savePNG(img, to: "\(rawDir)/v2_new_assets_check.png")
        print("SAVED v2_new_assets_check.png")
    }
}
