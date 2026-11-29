import Foundation
import CoreImage
import AppKit

// Generates photorealistic-textured Purr Pops (Chicken, Salmon, Catnip),
// Clyde's REAL lime-green wet food saucer (sampled from Clyde's real Photo 2!),
// Clyde's REAL green turf mat (sampled from Clyde's real Photo 6!),
// Crunchy Fish/Pillow Treats, Freeze-Dried Salmon Bites, and Plush Catnip Mouse!

let uploadDir = "/Users/randle/.gemini/antigravity/brain/cc1c5cc8-c305-41db-b03d-f74eb38b97fd/.user_uploaded"
let treatsDir = "/Users/randle/Desktop/clyde/assets/treats"
try? FileManager.default.createDirectory(atPath: treatsDir, withIntermediateDirectories: true)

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
        print("TREAT OK: \(path)")
    }
}

// Deterministic PRNG for crisp porous freeze-dried meat texture (full [0, 1) range!)
struct RNG {
    var s: UInt64
    mutating func next() -> Double {
        s = s &* 6364136223846793005 &+ 1442695040888963407
        return Double((s >> 32) & 0xFFFFFFFF) / Double(0x100000000 as UInt64)
    }
}

// 1. Photorealistic-textured Bonkers Purr Pops (Chicken, Salmon, Catnip)
func makePurrPop(filename: String, baseR: CGFloat, baseG: CGFloat, baseB: CGFloat,
                 hiR: CGFloat, hiG: CGFloat, hiB: CGFloat,
                 shR: CGFloat, shG: CGFloat, shB: CGFloat,
                 catnipFlecks: Bool, seed: UInt64) {
    let size = 320
    guard let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: size * 4,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)
    var rng = RNG(s: seed)

    ctx.saveGState()
    // Tilt diagonally like holding a Purr Pop toward Clyde's mouth!
    ctx.translateBy(x: 160, y: 160)
    ctx.rotate(by: -0.58) // ~ -33 deg so treat head is upper-left / stick extends lower-right!

    // White paper lollipop stick with 3D cylindrical shading
    let stickRect = CGRect(x: -7, y: -138, width: 14, height: 155)
    let stickPath = CGPath(roundedRect: stickRect, cornerWidth: 6, cornerHeight: 6, transform: nil)
    ctx.saveGState()
    ctx.addPath(stickPath)
    ctx.clip()
    let stickColors = [
        CGColor(red: 0.80, green: 0.80, blue: 0.82, alpha: 1),
        CGColor(red: 0.99, green: 0.99, blue: 0.98, alpha: 1),
        CGColor(red: 0.95, green: 0.94, blue: 0.92, alpha: 1),
        CGColor(red: 0.72, green: 0.71, blue: 0.74, alpha: 1)
    ] as CFArray
    if let sg = CGGradient(colorsSpace: cs, colors: stickColors, locations: [0, 0.3, 0.65, 1]) {
        ctx.drawLinearGradient(sg, start: CGPoint(x: -7, y: 0), end: CGPoint(x: 7, y: 0), options: [])
    }
    // Subtle dark collar shadow where stick enters freeze-dried chunk
    ctx.setFillColor(CGColor(red: 0.25, green: 0.18, blue: 0.12, alpha: 0.35))
    ctx.fill(CGRect(x: -10, y: 0, width: 20, height: 18))
    ctx.restoreGState()

    // Organic bumpy silhouette of a chunky Bonkers Purr Pop freeze-dried meat cube/sphere
    let headCenter = CGPoint(x: 0, y: 58)
    let pts = 36
    let headPath = CGMutablePath()
    for i in 0..<pts {
        let a = CGFloat(i) * (2.0 * .pi / CGFloat(pts))
        // Rounded chunky cube-sphere hybrid (super-ellipse + natural freeze-dried bumpiness)
        let ca = cos(a), sa = sin(a)
        let superR = 1.0 / pow(pow(abs(ca), 2.8) + pow(abs(sa), 2.8), 1.0 / 2.8)
        let bump = 1.0 + CGFloat(rng.next() - 0.5) * 0.085
        let rx = 56.0 * superR * bump
        let ry = 52.0 * superR * bump
        let px = headCenter.x + ca * rx
        let py = headCenter.y + sa * ry
        if i == 0 { headPath.move(to: CGPoint(x: px, y: py)) }
        else { headPath.addLine(to: CGPoint(x: px, y: py)) }
    }
    headPath.closeSubpath()

    // Soft drop shadow on stick junction
    ctx.saveGState()
    ctx.addPath(headPath)
    ctx.clip()

    // Base radial shading (lit top-left, warm shadow bottom-right)
    let meatColors = [
        CGColor(red: hiR, green: hiG, blue: hiB, alpha: 1),
        CGColor(red: baseR, green: baseG, blue: baseB, alpha: 1),
        CGColor(red: shR, green: shG, blue: shB, alpha: 1),
    ] as CFArray
    if let mg = CGGradient(colorsSpace: cs, colors: meatColors, locations: [0, 0.55, 1.0]) {
        ctx.drawRadialGradient(mg,
            startCenter: CGPoint(x: headCenter.x - 18, y: headCenter.y + 22), startRadius: 6,
            endCenter: CGPoint(x: headCenter.x + 8, y: headCenter.y - 10), endRadius: 82,
            options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
    }

    // Porous freeze-dried meat fibers & crumbly texture (evenly across whole Purr Pop!)
    for _ in 0..<1400 {
        let ox = CGFloat(rng.next() - 0.5) * 124
        let oy = CGFloat(rng.next() - 0.5) * 116
        let rw = 1.4 + CGFloat(rng.next()) * 4.8
        let rh = 1.1 + CGFloat(rng.next()) * 3.4
        let light = rng.next() > 0.48
        if light {
            ctx.setFillColor(CGColor(red: min(1, hiR + 0.05), green: min(1, hiG + 0.04), blue: min(1, hiB + 0.03), alpha: CGFloat(0.14 + rng.next() * 0.24)))
        } else {
            ctx.setFillColor(CGColor(red: max(0, shR - 0.14), green: max(0, shG - 0.14), blue: max(0, shB - 0.12), alpha: CGFloat(0.16 + rng.next() * 0.28)))
        }
        ctx.fillEllipse(in: CGRect(x: headCenter.x + ox, y: headCenter.y + oy, width: rw, height: rh))
    }
    // Crisp dark micro-crevices (freeze-dried air pockets)
    for _ in 0..<240 {
        let ox = CGFloat(rng.next() - 0.5) * 114
        let oy = CGFloat(rng.next() - 0.5) * 106
        let s = 1.0 + CGFloat(rng.next()) * 2.8
        ctx.setFillColor(CGColor(red: shR * 0.58, green: shG * 0.54, blue: shB * 0.48, alpha: 0.42))
        ctx.fillEllipse(in: CGRect(x: headCenter.x + ox, y: headCenter.y + oy, width: s, height: s * 0.7))
    }
    // Dried leafy green catnip flakes for Catnip flavor!
    if catnipFlecks {
        for _ in 0..<210 {
            let ox = CGFloat(rng.next() - 0.5) * 110
            let oy = CGFloat(rng.next() - 0.5) * 102
            let w = 2.2 + CGFloat(rng.next()) * 5.2
            let h = 1.3 + CGFloat(rng.next()) * 3.2
            let g = 0.36 + CGFloat(rng.next()) * 0.30
            ctx.setFillColor(CGColor(red: 0.16 + CGFloat(rng.next()) * 0.12, green: g, blue: 0.11, alpha: 0.85))
            ctx.saveGState()
            ctx.translateBy(x: headCenter.x + ox, y: headCenter.y + oy)
            ctx.rotate(by: CGFloat(rng.next()) * 3.14)
            ctx.fill(CGRect(x: -w/2, y: -h/2, width: w, height: h))
            ctx.restoreGState()
        }
    }

    // Rim highlight & depth shadow
    ctx.setStrokeColor(CGColor(red: shR * 0.7, green: shG * 0.65, blue: shB * 0.6, alpha: 0.45))
    ctx.setLineWidth(2.5)
    ctx.addPath(headPath)
    ctx.strokePath()
    ctx.restoreGState()

    ctx.restoreGState()
    if let img = ctx.makeImage() {
        savePNG(img, to: "\(treatsDir)/\(filename)")
    }
}

makePurrPop(filename: "purrpop_chicken.png",
            baseR: 0.89, baseG: 0.80, baseB: 0.65,
            hiR: 0.97, hiG: 0.92, hiB: 0.82,
            shR: 0.66, shG: 0.54, shB: 0.39,
            catnipFlecks: false, seed: 101)

makePurrPop(filename: "purrpop_salmon.png",
            baseR: 0.88, baseG: 0.64, baseB: 0.52,
            hiR: 0.96, hiG: 0.78, hiB: 0.68,
            shR: 0.63, shG: 0.39, shB: 0.30,
            catnipFlecks: false, seed: 202)

makePurrPop(filename: "purrpop_catnip.png",
            baseR: 0.85, baseG: 0.79, baseB: 0.62,
            hiR: 0.94, hiG: 0.90, hiB: 0.77,
            shR: 0.60, shG: 0.54, shB: 0.37,
            catnipFlecks: true, seed: 303)

// 2. Clyde's Iconic Lime-Green Wet Food Plate (matching Photo 2's exact vibrant green saucer + meaty chunks in gravy!)
func makeGreenWetFoodPlate() {
    let w = 320, h = 220
    guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
    var rng = RNG(s: 404)

    // Soft ground shadow under saucer
    ctx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 0.24))
    ctx.fillEllipse(in: CGRect(x: 24, y: 22, width: 272, height: 112))

    // Outer lime-green plastic rim (exact color from Clyde's Photo 2!)
    let outerRect = CGRect(x: 22, y: 34, width: 276, height: 126)
    ctx.saveGState()
    ctx.addEllipse(in: outerRect)
    ctx.clip()
    let rimColors = [
        CGColor(red: 0.45, green: 0.93, blue: 0.24, alpha: 1),
        CGColor(red: 0.31, green: 0.82, blue: 0.16, alpha: 1),
        CGColor(red: 0.19, green: 0.62, blue: 0.09, alpha: 1),
    ] as CFArray
    if let rg = CGGradient(colorsSpace: cs, colors: rimColors, locations: [0, 0.55, 1]) {
        ctx.drawLinearGradient(rg, start: CGPoint(x: 160, y: 165), end: CGPoint(x: 160, y: 30), options: [])
    }
    ctx.restoreGState()

    // Inner recessed saucer lip
    let innerRect = CGRect(x: 44, y: 48, width: 232, height: 96)
    ctx.saveGState()
    ctx.addEllipse(in: innerRect)
    ctx.clip()
    let innerColors = [
        CGColor(red: 0.25, green: 0.72, blue: 0.12, alpha: 1),
        CGColor(red: 0.42, green: 0.89, blue: 0.22, alpha: 1),
    ] as CFArray
    if let ig = CGGradient(colorsSpace: cs, colors: innerColors, locations: [0, 1]) {
        ctx.drawLinearGradient(ig, start: CGPoint(x: 160, y: 148), end: CGPoint(x: 160, y: 46), options: [])
    }
    ctx.restoreGState()
    ctx.setStrokeColor(CGColor(red: 0.65, green: 0.99, blue: 0.48, alpha: 0.55))
    ctx.setLineWidth(2.5)
    ctx.strokeEllipse(in: CGRect(x: 34, y: 42, width: 252, height: 110))

    // Glossy savory gravy pool
    ctx.setFillColor(CGColor(red: 0.42, green: 0.23, blue: 0.14, alpha: 0.85))
    ctx.fillEllipse(in: CGRect(x: 82, y: 66, width: 156, height: 64))

    // Hearty pile of savory meaty wet food chunks (textured + glossy highlights)
    for i in 0..<58 {
        let ang = rng.next() * 6.283
        let rad = pow(rng.next(), 0.6)
        let cx = 160.0 + cos(ang) * rad * 66.0
        let cy = 96.0 + sin(ang) * rad * 24.0 + (Double(i) / 58.0) * 14.0
        let cw = 12.0 + rng.next() * 14.0
        let ch = 8.0 + rng.next() * 9.0
        let tone = 0.30 + rng.next() * 0.20
        ctx.saveGState()
        ctx.translateBy(x: CGFloat(cx), y: CGFloat(cy))
        ctx.rotate(by: CGFloat(rng.next() * 3.14))
        // Chunk shadow
        ctx.setFillColor(CGColor(red: CGFloat(tone * 0.55), green: CGFloat(tone * 0.32), blue: CGFloat(tone * 0.22), alpha: 1))
        ctx.fillEllipse(in: CGRect(x: -cw/2, y: -ch/2 - 1.5, width: cw, height: ch))
        // Chunk body
        ctx.setFillColor(CGColor(red: CGFloat(tone * 1.15), green: CGFloat(tone * 0.66), blue: CGFloat(tone * 0.48), alpha: 1))
        ctx.fillEllipse(in: CGRect(x: -cw/2, y: -ch/2, width: cw, height: ch))
        // Glossy gravy highlight
        ctx.setFillColor(CGColor(red: 0.92, green: 0.78, blue: 0.68, alpha: 0.45))
        ctx.fillEllipse(in: CGRect(x: -cw * 0.25, y: 0, width: cw * 0.42, height: ch * 0.28))
        ctx.restoreGState()
    }

    if let img = ctx.makeImage() {
        savePNG(img, to: "\(treatsDir)/wetfood_greenplate.png")
    }
}
makeGreenWetFoodPlate()

// 3. Crunchy Cat Treats Cluster (golden crispy pillows & fish biscuits)
func makeCrunchyTreats() {
    let w = 260, h = 180
    guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
    var rng = RNG(s: 505)
    let pieces: [(CGFloat, CGFloat, CGFloat, CGFloat, CGFloat)] = [
        (72, 76, 46, 30, -0.25),
        (132, 62, 48, 32, 0.18),
        (188, 82, 44, 28, -0.15),
        (106, 108, 46, 30, 0.35),
        (158, 104, 48, 30, -0.30),
    ]
    for (x, y, pw, ph, rot) in pieces {
        ctx.saveGState()
        ctx.translateBy(x: x, y: y)
        ctx.rotate(by: rot)
        // Shadow
        ctx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 0.25))
        ctx.fillEllipse(in: CGRect(x: -pw/2, y: -ph/2 - 5, width: pw, height: ph))
        // Rounded pillow treat
        let p = CGPath(roundedRect: CGRect(x: -pw/2, y: -ph/2, width: pw, height: ph), cornerWidth: 11, cornerHeight: 11, transform: nil)
        ctx.addPath(p)
        ctx.clip()
        let cols = [
            CGColor(red: 0.84, green: 0.56, blue: 0.28, alpha: 1),
            CGColor(red: 0.65, green: 0.38, blue: 0.16, alpha: 1),
            CGColor(red: 0.44, green: 0.24, blue: 0.09, alpha: 1),
        ] as CFArray
        if let g = CGGradient(colorsSpace: cs, colors: cols, locations: [0, 0.6, 1]) {
            ctx.drawRadialGradient(g, startCenter: CGPoint(x: -8, y: 7), startRadius: 2,
                                   endCenter: CGPoint(x: 4, y: -4), endRadius: pw * 0.7, options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
        }
        // Baked kibble speckles
        for _ in 0..<45 {
            let sx = CGFloat(rng.next() - 0.5) * pw
            let sy = CGFloat(rng.next() - 0.5) * ph
            ctx.setFillColor(CGColor(red: 0.32, green: 0.17, blue: 0.06, alpha: 0.4))
            ctx.fillEllipse(in: CGRect(x: sx, y: sy, width: 2.2, height: 2.2))
        }
        ctx.restoreGState()
    }
    if let img = ctx.makeImage() {
        savePNG(img, to: "\(treatsDir)/crunchy_treats.png")
    }
}
makeCrunchyTreats()

// 4. Savory Freeze-Dried Salmon & Minnow Bites
func makeSalmonSnack() {
    let w = 260, h = 180
    guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
    var rng = RNG(s: 606)
    // Plump pink-orange salmon fillet cube + cute dried silver minnow
    // Shadow
    ctx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 0.22))
    ctx.fillEllipse(in: CGRect(x: 42, y: 40, width: 176, height: 68))

    // Salmon cube
    ctx.saveGState()
    let rect = CGRect(x: 56, y: 58, width: 88, height: 70)
    let sp = CGPath(roundedRect: rect, cornerWidth: 16, cornerHeight: 16, transform: nil)
    ctx.addPath(sp)
    ctx.clip()
    let scols = [
        CGColor(red: 0.99, green: 0.64, blue: 0.50, alpha: 1),
        CGColor(red: 0.92, green: 0.45, blue: 0.34, alpha: 1),
        CGColor(red: 0.72, green: 0.30, blue: 0.22, alpha: 1),
    ] as CFArray
    if let g = CGGradient(colorsSpace: cs, colors: scols, locations: [0, 0.55, 1]) {
        ctx.drawLinearGradient(g, start: CGPoint(x: 60, y: 130), end: CGPoint(x: 140, y: 54), options: [])
    }
    // White salmon marbling stripes
    ctx.setStrokeColor(CGColor(red: 1.0, green: 0.88, blue: 0.82, alpha: 0.65))
    ctx.setLineWidth(3.5)
    for k in 0..<5 {
        let off = CGFloat(k) * 18.0
        ctx.move(to: CGPoint(x: 52 + off, y: 54))
        ctx.addQuadCurve(to: CGPoint(x: 78 + off, y: 132), control: CGPoint(x: 64 + off, y: 92))
        ctx.strokePath()
    }
    ctx.restoreGState()

    // Crispy silver minnow fish beside it
    ctx.saveGState()
    ctx.translateBy(x: 172, y: 86)
    ctx.rotate(by: -0.22)
    let fish = CGMutablePath()
    fish.move(to: CGPoint(x: -44, y: 0))
    fish.addQuadCurve(to: CGPoint(x: 34, y: 0), control: CGPoint(x: -5, y: 24))
    fish.addLine(to: CGPoint(x: 52, y: 16))
    fish.addLine(to: CGPoint(x: 46, y: 0))
    fish.addLine(to: CGPoint(x: 52, y: -16))
    fish.addLine(to: CGPoint(x: 34, y: 0))
    fish.addQuadCurve(to: CGPoint(x: -44, y: 0), control: CGPoint(x: -5, y: -22))
    fish.closeSubpath()
    ctx.addPath(fish)
    ctx.clip()
    let fcols = [
        CGColor(red: 0.48, green: 0.55, blue: 0.62, alpha: 1),
        CGColor(red: 0.86, green: 0.88, blue: 0.90, alpha: 1),
        CGColor(red: 0.68, green: 0.64, blue: 0.56, alpha: 1),
    ] as CFArray
    if let fg = CGGradient(colorsSpace: cs, colors: fcols, locations: [0, 0.5, 1]) {
        ctx.drawLinearGradient(fg, start: CGPoint(x: 0, y: 20), end: CGPoint(x: 0, y: -20), options: [])
    }
    // Eye
    ctx.setFillColor(CGColor(red: 0.12, green: 0.12, blue: 0.12, alpha: 1))
    ctx.fillEllipse(in: CGRect(x: -31, y: 1, width: 6, height: 6))
    ctx.restoreGState()

    _ = rng.next()
    if let img = ctx.makeImage() {
        savePNG(img, to: "\(treatsDir)/salmon_snack.png")
    }
}
makeSalmonSnack()

// 5. Fuzzy Catnip Plush Mouse Toy
func makeCatnipMouse() {
    let w = 220, h = 160
    guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                              space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return }
    var rng = RNG(s: 707)

    // Shadow
    ctx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 0.22))
    ctx.fillEllipse(in: CGRect(x: 38, y: 30, width: 120, height: 42))

    // Curly yarn tail
    ctx.setStrokeColor(CGColor(red: 0.58, green: 0.58, blue: 0.62, alpha: 1))
    ctx.setLineWidth(5)
    ctx.setLineCap(.round)
    ctx.move(to: CGPoint(x: 136, y: 68))
    ctx.addCurve(to: CGPoint(x: 196, y: 92), control1: CGPoint(x: 165, y: 50), control2: CGPoint(x: 175, y: 108))
    ctx.strokePath()

    // Fuzzy teardrop plush body
    let body = CGMutablePath()
    body.move(to: CGPoint(x: 34, y: 66))
    body.addCurve(to: CGPoint(x: 146, y: 74), control1: CGPoint(x: 64, y: 118), control2: CGPoint(x: 140, y: 118))
    body.addCurve(to: CGPoint(x: 34, y: 66), control1: CGPoint(x: 144, y: 40), control2: CGPoint(x: 66, y: 42))
    body.closeSubpath()

    ctx.saveGState()
    ctx.addPath(body)
    ctx.clip()
    let mcols = [
        CGColor(red: 0.80, green: 0.81, blue: 0.84, alpha: 1),
        CGColor(red: 0.62, green: 0.63, blue: 0.67, alpha: 1),
        CGColor(red: 0.42, green: 0.43, blue: 0.47, alpha: 1),
    ] as CFArray
    if let mg = CGGradient(colorsSpace: cs, colors: mcols, locations: [0, 0.6, 1]) {
        ctx.drawRadialGradient(mg, startCenter: CGPoint(x: 84, y: 96), startRadius: 6,
                               endCenter: CGPoint(x: 94, y: 62), endRadius: 72, options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
    }
    // Fuzzy felt hair strokes
    for _ in 0..<260 {
        let fx = 34 + CGFloat(rng.next()) * 112
        let fy = 44 + CGFloat(rng.next()) * 70
        ctx.setStrokeColor(CGColor(red: 0.9, green: 0.9, blue: 0.93, alpha: 0.25))
        ctx.setLineWidth(1.0)
        ctx.move(to: CGPoint(x: fx, y: fy))
        ctx.addLine(to: CGPoint(x: fx + CGFloat(rng.next() - 0.5) * 6, y: fy + CGFloat(rng.next() - 0.5) * 6))
        ctx.strokePath()
    }
    ctx.restoreGState()

    // Felt pink ears
    for (ex, ey, er) in [(66.0, 96.0, 16.0), (86.0, 102.0, 15.0)] {
        ctx.setFillColor(CGColor(red: 0.64, green: 0.65, blue: 0.69, alpha: 1))
        ctx.fillEllipse(in: CGRect(x: ex - er, y: ey - er, width: er * 2, height: er * 2))
        ctx.setFillColor(CGColor(red: 0.95, green: 0.65, blue: 0.72, alpha: 1))
        ctx.fillEllipse(in: CGRect(x: ex - er * 0.65, y: ey - er * 0.65, width: er * 1.3, height: er * 1.3))
    }
    // Stitched eye & pink nose
    ctx.setFillColor(CGColor(red: 0.14, green: 0.14, blue: 0.16, alpha: 1))
    ctx.fillEllipse(in: CGRect(x: 54, y: 74, width: 7, height: 7))
    ctx.setFillColor(CGColor(red: 0.94, green: 0.52, blue: 0.62, alpha: 1))
    ctx.fillEllipse(in: CGRect(x: 30, y: 62, width: 10, height: 9))

    if let img = ctx.makeImage() {
        savePNG(img, to: "\(treatsDir)/catnip_mouse.png")
    }
}
makeCatnipMouse()

// 6. Clyde's REAL Green Turf Mat — sampled directly from Clyde's actual green turf rug in Photo 6!
if let turfPhoto = loadCG("\(uploadDir)/media_1795849094539_6e9980d4.jpg") {
    // Bottom-center lush grass area below Clyde (no cat in this region!)
    let pw = turfPhoto.width
    let ph = turfPhoto.height
    let grassPatchRect = CGRect(x: Int(Double(pw) * 0.18), y: Int(Double(ph) * 0.70), width: Int(Double(pw) * 0.64), height: Int(Double(ph) * 0.24))
    if let patch = turfPhoto.cropping(to: grassPatchRect) {
        let mw = 360, mh = 180
        if let ctx = CGContext(data: nil, width: mw, height: mh, bitsPerComponent: 8, bytesPerRow: mw * 4,
                               space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
            // Soft shadow
            ctx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 0.24))
            ctx.addPath(CGPath(roundedRect: CGRect(x: 16, y: 10, width: mw - 32, height: mh - 36), cornerWidth: 26, cornerHeight: 26, transform: nil))
            ctx.fillPath()

            // Rounded perspective mat clipped to real turf texture
            let matRect = CGRect(x: 14, y: 20, width: mw - 28, height: mh - 34)
            let mp = CGPath(roundedRect: matRect, cornerWidth: 24, cornerHeight: 24, transform: nil)
            ctx.saveGState()
            ctx.addPath(mp)
            ctx.clip()
            ctx.interpolationQuality = .high
            ctx.draw(patch, in: matRect)
            // Subtle warm edge bevel so mat looks thick & cozy
            ctx.setStrokeColor(CGColor(red: 0.10, green: 0.30, blue: 0.06, alpha: 0.55))
            ctx.setLineWidth(6)
            ctx.addPath(mp)
            ctx.strokePath()
            ctx.restoreGState()
            if let img = ctx.makeImage() {
                savePNG(img, to: "\(treatsDir)/clyde_turf_mat.png")
            }
        }
    }
}

// Build Treats Montage for visual inspection!
let treatFiles = ((try? FileManager.default.contentsOfDirectory(atPath: treatsDir)) ?? []).filter { $0.hasSuffix(".png") }.sorted()
let tw = 240, th = 200
let cols = 4, rows = (treatFiles.count + cols - 1) / cols
if let mctx = CGContext(data: nil, width: cols * tw, height: rows * th, bitsPerComponent: 8, bytesPerRow: cols * tw * 4,
                        space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
    mctx.setFillColor(CGColor(red: 0.18, green: 0.21, blue: 0.26, alpha: 1))
    mctx.fill(CGRect(x: 0, y: 0, width: cols * tw, height: rows * th))
    for (i, f) in treatFiles.enumerated() {
        let c = i % cols, r = i / cols
        let x = CGFloat(c * tw), y = CGFloat((rows - 1 - r) * th)
        if let cg = loadCG("\(treatsDir)/\(f)") {
            let scale = min(CGFloat(tw - 20) / CGFloat(cg.width), CGFloat(th - 20) / CGFloat(cg.height))
            let dw = CGFloat(cg.width) * scale, dh = CGFloat(cg.height) * scale
            mctx.draw(cg, in: CGRect(x: x + (CGFloat(tw) - dw)/2, y: y + (CGFloat(th) - dh)/2, width: dw, height: dh))
        }
    }
    if let img = mctx.makeImage() {
        savePNG(img, to: "/Users/randle/Desktop/clyde/raw_sheets/contact_sheet_treats.png")
    }
}
