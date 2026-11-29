import Foundation
import Vision
import CoreImage
import AppKit

// Splits our photorealistic studio Purr Pops into (1) bare white stick + (2) edible freeze-dried meat chunk,
// and splits Clyde's studio lime-green plate into (1) clean empty lime-green saucer + (2) edible wet food pile!

let ciContext = CIContext(options: [.useSoftwareRenderer: false])
let treatsDir = "/Users/randle/Desktop/clyde/assets/treats"
let rawDir = "/Users/randle/Desktop/clyde/raw_sheets"
let brainDir = "/Users/randle/.gemini/antigravity/brain/cc1c5cc8-c305-41db-b03d-f74eb38b97fd"
let treatsSheet = "\(brainDir)/v2_studio_treats_4_1795890354189.jpg"
let cs = CGColorSpaceCreateDeviceRGB()

func loadCG(_ path: String) -> CGImage? {
    guard let ns = NSImage(contentsOfFile: path) else { return nil }
    if let rep = ns.representations.first as? NSBitmapImageRep, let cg = rep.cgImage { return cg }
    var r = NSRect(origin: .zero, size: ns.size)
    return ns.cgImage(forProposedRect: &r, context: nil, hints: nil)
}

func savePNG(_ cg: CGImage, to path: String) {
    let rep = NSBitmapImageRep(cgImage: cg)
    if let data = rep.representation(using: .png, properties: [:]) {
        try? data.write(to: URL(fileURLWithPath: path))
        print("LAYER OK:", path)
    }
}

func removeBackground(from cgImage: CGImage) -> CGImage? {
    let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
    let req = VNGenerateForegroundInstanceMaskRequest()
    do {
        try handler.perform([req])
        guard let res = req.results?.first else { return nil }
        let maskBuf = try res.generateScaledMaskForImage(forInstances: res.allInstances, from: handler)
        let inputCI = CIImage(cgImage: cgImage)
        let maskCI = CIImage(cvPixelBuffer: maskBuf)
        let clearBG = CIImage(color: CIColor(red: 0, green: 0, blue: 0, alpha: 0)).cropped(to: inputCI.extent)
        let blend = CIFilter(name: "CIBlendWithMask")!
        blend.setValue(inputCI, forKey: kCIInputImageKey)
        blend.setValue(clearBG, forKey: kCIInputBackgroundImageKey)
        blend.setValue(maskCI, forKey: kCIInputMaskImageKey)
        guard let out = blend.outputImage else { return nil }
        return ciContext.createCGImage(out, from: inputCI.extent)
    } catch { return nil }
}

// 1. Split each studio Purr Pop (320x320) into clean bare white stick + isolated meat head!
// In purrpop_chicken.png (320x320): stick runs from bottom-left (~20, 300 in top-down coords) to center (~148, 168);
// meat head sits in upper-right quadrant (x: ~115..308, y: ~12..210 in top-down coords)!
func splitPurrPop(srcFile: String, meatOutFile: String, writeStick: Bool) {
    guard let cg = loadCG("\(treatsDir)/\(srcFile)") else { return }
    let w = cg.width, h = cg.height, bpr = w * 4
    var px = [UInt8](repeating: 0, count: h * bpr)
    guard let ctx = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
    ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))

    var meatPx = [UInt8](repeating: 0, count: h * bpr)
    var stickPx = [UInt8](repeating: 0, count: h * bpr)

    // Diagonal separation line perpendicular to stick axis (top-left to bottom-right):
    // Stick pixels are strictly white/neutral-bright AND located in bottom-left side (x - y < -24)
    for y in 0..<h {
        for x in 0..<w {
            let idx = (y * w + x) * 4
            let a = px[idx + 3]
            if a < 10 { continue }
            let r = Double(px[idx]) / Double(max(1, Int(a)))
            let g = Double(px[idx + 1]) / Double(max(1, Int(a)))
            let b = Double(px[idx + 2]) / Double(max(1, Int(a)))
            let sat = max(r, g, b) - min(r, g, b)
            let lum = (r + g + b) / 3.0
            let diag = x - y // positive = upper-right (meat head), negative = lower-left (stick!)

            let isStick = (diag < -10) || (diag < 34 && sat < 0.09 && lum > 0.68)
            if isStick {
                stickPx[idx] = px[idx]; stickPx[idx+1] = px[idx+1]; stickPx[idx+2] = px[idx+2]; stickPx[idx+3] = a
            } else {
                meatPx[idx] = px[idx]; meatPx[idx+1] = px[idx+1]; meatPx[idx+2] = px[idx+2]; meatPx[idx+3] = a
            }
        }
    }

    if let mCtx = CGContext(data: &meatPx, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                            space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue),
       let mImg = mCtx.makeImage() {
        savePNG(mImg, to: "\(treatsDir)/\(meatOutFile)")
    }

    if writeStick {
        // Draw a clean full-length bare white lollipop stick (extending into where the meat sat so when meat is eaten off, you see the whole clean white paper stick!)
        guard let sCtx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                                   space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
        sCtx.setAllowsAntialiasing(true)
        // First draw real extracted lower stick
        if let rawStickCtx = CGContext(data: &stickPx, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                                       space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue),
           let rawStickImg = rawStickCtx.makeImage() {
            sCtx.draw(rawStickImg, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        // Extend the clean cylindrical white stick slightly further into the meat center matching exact stick width (~15px)
        sCtx.saveGState()
        sCtx.translateBy(x: 118, y: 120)
        sCtx.rotate(by: -0.785) // +45 deg from bottom-left toward upper-right
        let extRect = CGRect(x: -7.5, y: -8, width: 15, height: 115)
        let extPath = CGPath(roundedRect: extRect, cornerWidth: 7, cornerHeight: 7, transform: nil)
        sCtx.addPath(extPath)
        sCtx.clip()
        let cols = [
            CGColor(red: 0.78, green: 0.78, blue: 0.80, alpha: 1),
            CGColor(red: 0.96, green: 0.96, blue: 0.96, alpha: 1),
            CGColor(red: 0.99, green: 0.99, blue: 0.99, alpha: 1),
            CGColor(red: 0.84, green: 0.84, blue: 0.86, alpha: 1),
        ] as CFArray
        if let grad = CGGradient(colorsSpace: cs, colors: cols, locations: [0, 0.35, 0.65, 1]) {
            sCtx.drawLinearGradient(grad, start: CGPoint(x: -7.5, y: 0), end: CGPoint(x: 7.5, y: 0), options: [])
        }
        sCtx.restoreGState()
        if let stickImg = sCtx.makeImage() {
            savePNG(stickImg, to: "\(treatsDir)/purrpop_stick.png")
        }
    }
}

splitPurrPop(srcFile: "purrpop_chicken.png", meatOutFile: "purrpop_meat_chicken.png", writeStick: true)
splitPurrPop(srcFile: "purrpop_salmon.png", meatOutFile: "purrpop_meat_salmon.png", writeStick: false)
splitPurrPop(srcFile: "purrpop_catnip.png", meatOutFile: "purrpop_meat_catnip.png", writeStick: false)

// 2. Split Clyde's studio Green Wet Food Plate into:
//    (a) wetfood_greenplate_empty.png — Clean gleaming lime-green saucer in 3/4 desktop perspective
//    (b) wetfood_food_pile.png — Isolated savory brown wet food chunks + gravy in matching 3/4 perspective!
if let fullPlate = loadCG("\(treatsDir)/wetfood_greenplate.png") {
    let w = fullPlate.width, h = fullPlate.height, bpr = w * 4
    var px = [UInt8](repeating: 0, count: h * bpr)
    if let ctx = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                           space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
        ctx.draw(fullPlate, in: CGRect(x: 0, y: 0, width: w, height: h))
        var foodPx = [UInt8](repeating: 0, count: h * bpr)

        // Extract ONLY the rich brown savory meat/gravy pixels inside the inner plate ellipse (where green does NOT dominate red!)
        let cx = Double(w) * 0.5, cy = Double(h) * 0.5
        let rx = Double(w) * 0.32, ry = Double(h) * 0.22
        for y in 0..<h {
            for x in 0..<w {
                let dx = (Double(x) - cx) / rx
                let dy = (Double(y) - cy) / ry
                if dx * dx + dy * dy > 1.05 { continue }
                let idx = (y * w + x) * 4
                let a = px[idx + 3]
                if a < 20 { continue }
                let r = Double(px[idx]) / Double(max(1, Int(a)))
                let g = Double(px[idx + 1]) / Double(max(1, Int(a)))
                let b = Double(px[idx + 2]) / Double(max(1, Int(a)))
                // Bright lime green plastic has g > r + 0.14; savory meat/gravy has r >= g - 0.05!
                let greenExcess = g - r
                if greenExcess < 0.08 {
                    let edgeFade = clamp01((0.08 - greenExcess) / 0.07)
                    let na = UInt8(Double(a) * edgeFade)
                    foodPx[idx] = UInt8(Double(px[idx]) * edgeFade)
                    foodPx[idx+1] = UInt8(Double(px[idx+1]) * edgeFade)
                    foodPx[idx+2] = UInt8(Double(px[idx+2]) * edgeFade)
                    foodPx[idx+3] = na
                }
            }
        }
        if let fCtx = CGContext(data: &foodPx, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                                space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue),
           let fImg = fCtx.makeImage() {
            savePNG(fImg, to: "\(treatsDir)/wetfood_food_pile.png")
        }

        // Build clean empty bright lime-green saucer by taking the real studio plate rim & painting a matching glossy recessed lime-green center!
        if let eCtx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: bpr,
                                space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
            eCtx.draw(fullPlate, in: CGRect(x: 0, y: 0, width: w, height: h))
            // Clean glossy recessed center matching the exact lime-green tones of the studio saucer
            let innerRect = CGRect(x: Double(w) * 0.21, y: Double(h) * 0.31, width: Double(w) * 0.58, height: Double(h) * 0.38)
            eCtx.saveGState()
            eCtx.addEllipse(in: innerRect)
            eCtx.clip()
            let gCols = [
                CGColor(red: 0.34, green: 0.78, blue: 0.08, alpha: 1),
                CGColor(red: 0.48, green: 0.90, blue: 0.14, alpha: 1),
                CGColor(red: 0.56, green: 0.95, blue: 0.22, alpha: 1),
            ] as CFArray
            if let g = CGGradient(colorsSpace: cs, colors: gCols, locations: [0, 0.55, 1]) {
                eCtx.drawLinearGradient(g, start: CGPoint(x: w/2, y: Int(innerRect.maxY)), end: CGPoint(x: w/2, y: Int(innerRect.minY)), options: [])
            }
            // Subtle glossy specular highlight on clean empty plate
            eCtx.setFillColor(CGColor(red: 0.85, green: 1.0, blue: 0.65, alpha: 0.28))
            eCtx.fillEllipse(in: CGRect(x: Double(w) * 0.32, y: Double(h) * 0.42, width: Double(w) * 0.36, height: Double(h) * 0.14))
            eCtx.restoreGState()
            if let eImg = eCtx.makeImage() {
                savePNG(eImg, to: "\(treatsDir)/wetfood_greenplate_empty.png")
            }
        }
    }
}

func clamp01(_ v: Double) -> Double { max(0.0, min(1.0, v)) }

// Contact sheet to inspect ALL separated layers!
let checkFiles = [
    "purrpop_stick.png", "purrpop_meat_chicken.png", "purrpop_meat_salmon.png", "purrpop_meat_catnip.png",
    "wetfood_greenplate_empty.png", "wetfood_food_pile.png", "wetfood_greenplate.png", "purrpop_chicken.png"
]
let tile = 200
if let mctx = CGContext(data: nil, width: 4 * tile, height: 2 * tile, bitsPerComponent: 8, bytesPerRow: 4 * tile * 4,
                        space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
    mctx.setFillColor(CGColor(red: 0.16, green: 0.19, blue: 0.25, alpha: 1))
    mctx.fill(CGRect(x: 0, y: 0, width: 4 * tile, height: 2 * tile))
    for (i, f) in checkFiles.enumerated() {
        let c = i % 4, r = i / 4
        if let cg = loadCG("\(treatsDir)/\(f)") {
            mctx.draw(cg, in: CGRect(x: c * tile + 10, y: (1 - r) * tile + 10, width: tile - 20, height: tile - 20))
        }
    }
    if let res = mctx.makeImage() { savePNG(res, to: "\(rawDir)/v23_food_layers_check.png") }
}
