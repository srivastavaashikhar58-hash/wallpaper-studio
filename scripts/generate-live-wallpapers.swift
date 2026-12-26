import Foundation
import AVFoundation
import CoreGraphics
import CoreVideo
import ImageIO
import UniformTypeIdentifiers

let ROOT = "/Users/shikharsrivastava/Desktop/decodelabs/wallpaper-studio"
let OUT_DIR = "\(ROOT)/public/live-wallpapers"
let POSTER_DIR = "\(OUT_DIR)/posters"
let VIDEO_DIR = "\(OUT_DIR)/videos"

let fm = FileManager.default
try? fm.createDirectory(atPath: POSTER_DIR, withIntermediateDirectories: true)
try? fm.createDirectory(atPath: VIDEO_DIR, withIntermediateDirectories: true)

let TWO_PI = Double.pi * 2.0
let FPS: Int32 = 24
let DURATION_SEC: Double = 6.0
let TOTAL_FRAMES = Int(Double(FPS) * DURATION_SEC)

@inline(__always) func clamp01(_ v: Double) -> Double {
    return v < 0 ? 0 : (v > 1 ? 1 : v)
}

@inline(__always) func mix(_ a: Double, _ b: Double, _ t: Double) -> Double {
    return a + (b - a) * t
}

@inline(__always) func smoothstep(_ e0: Double, _ e1: Double, _ x: Double) -> Double {
    let t = clamp01((x - e0) / (e1 - e0))
    return t * t * (3.0 - 2.0 * t)
}

@inline(__always) func hash2(_ x: Double, _ y: Double) -> Double {
    let n = sin(x * 127.1 + y * 311.7) * 43758.5453123
    return n - floor(n)
}

@inline(__always) func vnoise(_ x: Double, _ y: Double) -> Double {
    let xi = floor(x)
    let yi = floor(y)
    let xf = x - xi
    let yf = y - yi
    let u = xf * xf * (3.0 - 2.0 * xf)
    let v = yf * yf * (3.0 - 2.0 * yf)
    let a = hash2(xi, yi)
    let b = hash2(xi + 1, yi)
    let c = hash2(xi, yi + 1)
    let d = hash2(xi + 1, yi + 1)
    return mix(mix(a, b, u), mix(c, d, u), v)
}

@inline(__always) func fbm(_ x: Double, _ y: Double, _ oct: Int) -> Double {
    var val = 0.0
    var amp = 0.5
    var freq = 1.0
    for _ in 0..<oct {
        val += amp * vnoise(x * freq, y * freq)
        freq *= 2.03
        amp *= 0.5
    }
    return val
}

// Fast ACES + sRGB LUT (4096 bins)
let LUT: [UInt8] = {
    var arr = [UInt8](repeating: 0, count: 4096)
    for i in 0..<4096 {
        let x = (Double(i) / 4095.0) * 3.5
        let mapped = clamp01((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14))
        let srgb = mapped <= 0.0031308 ? 12.92 * mapped : 1.055 * pow(mapped, 1.0 / 2.4) - 0.055
        arr[i] = UInt8(max(0, min(255, Int((srgb * 255.0).rounded()))))
    }
    return arr
}()

@inline(__always) func toByte(_ linear: Double) -> UInt8 {
    let idx = Int((clamp01(linear / 3.5) * 4095.0).rounded())
    return LUT[idx]
}

// Precomputed stars for lunar-drift
struct Star { let u: Double; let v: Double; let rad: Double; let phase: Double; let amp: Double }
let STARS: [Star] = (0..<95).map { i in
    let fi = Double(i)
    return Star(
        u: hash2(fi * 1.13, 2.7),
        v: hash2(fi * 2.31, 7.1),
        rad: 0.0018 + hash2(fi, 9.3) * 0.0022,
        phase: hash2(fi * 0.7, 4.9) * TWO_PI,
        amp: 0.35 + hash2(fi, 11.1) * 0.65
    )
}

// Precomputed seamless rain drops for midnight-rain
struct RainDrop { let u: Double; let speed: Int; let offset: Double; let len: Double; let bright: Double }
let DROPS: [RainDrop] = (0..<110).map { i in
    let fi = Double(i)
    return RainDrop(
        u: hash2(fi * 1.71, 3.3),
        speed: 1 + Int(floor(hash2(fi, 5.7) * 3.0)), // Integer cycles per loop = 100% seamless!
        offset: hash2(fi * 2.1, 8.9),
        len: 0.07 + hash2(fi, 13.7) * 0.14,
        bright: 0.18 + hash2(fi, 19.1) * 0.65
    )
}

// Precomputed alpine ridge silhouette for aurora-horizon
func ridgeY(_ x: Double, _ seed: Double, _ amp: Double, _ base: Double) -> Double {
    let n1 = 1.0 - abs(fbm(x * 2.4 + seed, seed * 0.4, 3) * 2.0 - 1.0)
    let n2 = fbm(x * 6.0 + seed + 2.0, seed, 2)
    return base - (n1 * 0.72 + n2 * 0.28) * amp
}

// Render pixel RGB (linear) for a given scene, normalized coords (u,v), aspect ratio, and cyclic phase t in [0,1)
@inline(__always) func shadeScene(
    scene: String,
    u: Double,
    v: Double,
    aspect: Double,
    t: Double
) -> (Double, Double, Double) {
    let ang = t * TWO_PI
    let sa = sin(ang)
    let ca = cos(ang)

    switch scene {

    case "midnight-rain":
        let horizon = aspect < 1.0 ? 0.66 : 0.68
        let px = (u - 0.5) * aspect
        let glow = exp(-pow(px * 1.35, 2)) * exp(-abs(v - horizon) * 5.2)
        let pulse = 0.88 + 0.12 * sin(ang)

        var r = 0.006 + glow * 0.04 * pulse
        var g = 0.011 + glow * 0.20 * pulse
        var b = 0.020 + glow * 0.28 * pulse

        // Vertical recessed atmospheric light slit
        let slit = exp(-pow(px / 0.0065, 2)) * smoothstep(0.08, 0.25, v) * smoothstep(horizon + 0.02, horizon - 0.04, v)
        r += slit * 0.28 * pulse
        g += slit * 0.92 * pulse
        b += slit * 1.08 * pulse

        // Soft floor reflection
        if v > horizon {
            let dy = (v - horizon) / (1.0 - horizon)
            let refl = exp(-pow(px / (0.014 + dy * 0.06), 2)) * exp(-dy * 2.3)
            let shimmer = 0.85 + 0.15 * sin(dy * 26.0 - ang * 2.0)
            r += refl * 0.14 * shimmer
            g += refl * 0.52 * shimmer
            b += refl * 0.64 * shimmer
        }

        // Seamless wrapping vertical rain streaks (integer speeds per loop!)
        var rainSum = 0.0
        for d in DROPS {
            let du = abs(u - d.u)
            if du < 0.0022 {
                let head = (d.offset + t * Double(d.speed)).truncatingRemainder(dividingBy: 1.0)
                var dist = head - v
                if dist < 0 { dist += 1.0 }
                if dist < d.len {
                    let tail = 1.0 - dist / d.len
                    let xFade = 1.0 - du / 0.0022
                    rainSum += tail * tail * xFade * d.bright
                }
            }
        }
        r += rainSum * 0.42
        g += rainSum * 0.78
        b += rainSum * 0.95

        // Soft vignette
        let vig = 1.0 - smoothstep(0.45, 1.15, hypot((u - 0.5) * 1.15, (v - 0.5) * 1.25)) * 0.42
        return (r * vig, g * vig, b * vig)

    case "obsidian-rotation":
        let px = (u - 0.5) * aspect
        let py = -(v - 0.5)
        let bg = exp(-hypot(px * 1.5, py * 1.7) * 2.0)
        var r = 0.004 + bg * 0.018
        var g = 0.004 + bg * 0.019
        var b = 0.006 + bg * 0.023

        // Full 2pi seamless Y-rotation + gentle harmonic X-nod
        let tiltY = ang
        let tiltX = 0.56 + 0.18 * sa
        let cx = cos(tiltX), sx = sin(tiltX)
        let cy = cos(tiltY), sy = sin(tiltY)

        let radius = aspect < 1.0 ? 0.36 : 0.48
        let tube = aspect < 1.0 ? 0.13 : 0.175
        let roX = 0.0, roY = 0.0, roZ = 2.65
        let invL = 1.0 / sqrt(px * px + py * py + 1.65 * 1.65)
        let rdX = px * invL, rdY = py * invL, rdZ = -1.65 * invL

        @inline(__always) func map(_ x: Double, _ y: Double, _ z: Double) -> Double {
            let x1 = x * cy - z * sy
            let z1 = x * sy + z * cy
            let y2 = y * cx - z1 * sx
            let z2 = y * sx + z1 * cx
            let qx = sqrt(x1 * x1 + z2 * z2) - radius
            return sqrt(qx * qx + y2 * y2) - tube
        }

        var rayT = 0.7
        var hit = false
        for _ in 0..<32 {
            let d = map(roX + rdX * rayT, roY + rdY * rayT, roZ + rdZ * rayT)
            if d < 0.0022 { hit = true; break }
            rayT += d
            if rayT > 5.0 { break }
        }

        if hit {
            let hx = roX + rdX * rayT
            let hy = roY + rdY * rayT
            let hz = roZ + rdZ * rayT
            let e = 0.0025
            let nx0 = map(hx + e, hy, hz) - map(hx - e, hy, hz)
            let ny0 = map(hx, hy + e, hz) - map(hx, hy - e, hz)
            let nz0 = map(hx, hy, hz + e) - map(hx, hy, hz - e)
            let nl = sqrt(nx0 * nx0 + ny0 * ny0 + nz0 * nz0) + 1e-6
            let nx = nx0 / nl, ny = ny0 / nl, nz = nz0 / nl
            let vx = -rdX, vy = -rdY, vz = -rdZ
            let ndotv = clamp01(nx * vx + ny * vy + nz * vz)
            let fresnel = pow(1.0 - ndotv, 3.4)

            let l1x = 0.65, l1y = 0.62, l1z = 0.44
            let l2x = -0.70, l2y = -0.34, l2z = 0.63
            let diff1 = clamp01(nx * l1x + ny * l1y + nz * l1z)
            let diff2 = clamp01(nx * l2x + ny * l2y + nz * l2z)

            let h1x = l1x + vx, h1y = l1y + vy, h1z = l1z + vz
            let h1l = sqrt(h1x * h1x + h1y * h1y + h1z * h1z) + 1e-6
            let spec1 = pow(clamp01((nx * h1x + ny * h1y + nz * h1z) / h1l), 44.0)

            let h2x = l2x + vx, h2y = l2y + vy, h2z = l2z + vz
            let h2l = sqrt(h2x * h2x + h2y * h2y + h2z * h2z) + 1e-6
            let spec2 = pow(clamp01((nx * h2x + ny * h2y + nz * h2z) / h2l), 24.0)

            let lum = 0.012 + diff1 * 0.10 + diff2 * 0.036 + spec1 * 0.90 + spec2 * 0.28 + fresnel * 0.36
            r = lum * 0.98
            g = lum * 1.00
            b = lum * 1.04
        }
        return (r, g, b)

    case "lunar-drift":
        let px = (u - 0.5) * aspect
        let py = v - 0.5
        let bobX = 0.018 * ca
        let bobY = 0.014 * sa
        let dist = hypot(px - bobX, py - bobY)
        let rad = aspect < 1.0 ? 0.22 : 0.245
        let theta = atan2(py - bobY, px - bobX)

        var r = 0.005
        var g = 0.007
        var b = 0.012

        // Breathing starfield
        for s in STARS {
            let su = (s.u - 0.5) * aspect
            let sv = s.v - 0.5
            let sd = hypot(px - su, py - sv)
            if sd < s.rad * 2.4 && dist > rad + 0.02 {
                let twinkle = 0.45 + 0.55 * sin(ang + s.phase)
                let star = exp(-pow(sd / s.rad, 2.0)) * twinkle * s.amp
                r += star * 0.85
                g += star * 0.90
                b += star * 1.05
            }
        }

        // Orbiting silver-cool-slate corona wave
        let outer = max(0.0, dist - rad)
        let waveMod = 0.72 + 0.28 * cos(theta * 2.0 - ang)
        let warmWave = 0.5 + 0.5 * cos(theta - ang + 0.7)
        let corona = exp(-outer * 8.5) * smoothstep(rad - 0.008, rad + 0.004, dist) * waveMod
        let haze = exp(-outer * 2.8) * smoothstep(rad - 0.02, rad + 0.04, dist)

        r += corona * (0.45 + warmWave * 0.35) + haze * 0.06
        g += corona * (0.52 + warmWave * 0.22) + haze * 0.075
        b += corona * (0.68 + (1.0 - warmWave) * 0.25) + haze * 0.11

        let edge = exp(-pow((dist - rad) / 0.0034, 2.0))
        r += edge * (0.55 + warmWave * 0.65)
        g += edge * (0.62 + warmWave * 0.45)
        b += edge * (0.78 + (1.0 - warmWave) * 0.42)

        if dist < rad {
            let nz = sqrt(max(0.0, 1.0 - (dist / rad) * (dist / rad)))
            let fresnel = pow(1.0 - nz, 4.4)
            r = 0.004 + fresnel * (0.28 + warmWave * 0.18)
            g = 0.005 + fresnel * 0.30
            b = 0.008 + fresnel * (0.36 + (1.0 - warmWave) * 0.18)
        }
        return (r, g, b)

    case "carbon-flow":
        // Silky OLED undulating carbon ribbons flowing smoothly over pure black
        let px = (u - 0.5) * aspect
        let py = v - 0.5
        let w1 = sin(px * 4.5 + ang) * 0.16 + cos(py * 3.8 - ang) * 0.12
        let w2 = sin((px * 0.8 + py * 0.6) * 7.2 + ang) * 0.08
        let field = (py * 0.85 - px * 0.35) + w1 + w2
        let band = sin(field * 12.0 + ang)
        let crest = exp(-pow(band, 2.0) * 14.0)
        let ridge = exp(-pow(field * 12.0 - round(field * 12.0 / Double.pi) * Double.pi, 2.0) * 28.0) * 0.08

        let spot = exp(-hypot(px * 0.9, py * 1.1) * 1.35)
        let lum = (0.004 + clamp01(band * 0.5 + 0.5) * 0.028 + crest * 0.085 + ridge) * (0.28 + 0.92 * spot)
        return (lum * 0.97, lum * 0.99, lum * 1.04)

    default: // "aurora-horizon"
        let horizon = aspect < 1.0 ? 0.67 : 0.66
        let isWater = v > horizon
        let sv = isWater ? horizon - (v - horizon) * 1.06 : v
        let px = (u - 0.5) * min(2.0, max(0.85, aspect * 0.72))

        // Deep arctic night sky
        let skyT = clamp01(sv / horizon)
        var r = mix(0.006, 0.026, skyT)
        var g = mix(0.010, 0.044, skyT)
        var b = mix(0.022, 0.068, skyT)

        // Seamless undulating translucent aurora curtains
        let waveA = sin(px * 3.4 + ang) * 0.065 + sin(px * 6.2 - ang) * 0.028
        let waveB = cos(px * 2.8 - ang) * 0.085 + sin(px * 5.0 + ang) * 0.032
        let baseA = 0.34 + waveA
        let baseB = 0.28 + waveB

        let ribbonA = exp(-pow((sv - baseA) / 0.11, 2.0)) * smoothstep(baseA + 0.08, baseA - 0.02, sv + 0.05)
        let ribbonB = exp(-pow((sv - baseB) / 0.13, 2.0)) * smoothstep(0.02, 0.26, sv)
        let rays = 0.68 + 0.32 * sin(px * 18.0 + ang * 2.0 + sv * 4.0)

        let auroraA = ribbonA * rays * smoothstep(horizon, horizon - 0.22, sv)
        let auroraB = ribbonB * (0.72 + 0.28 * cos(px * 12.0 - ang)) * smoothstep(horizon, horizon - 0.25, sv)

        r += auroraA * 0.05 + auroraB * 0.08
        g += auroraA * 0.56 + auroraB * 0.32
        b += auroraA * 0.38 + auroraB * 0.62

        // Dark alpine mountain ridges
        let m1 = ridgeY(px, 2.1, 0.21, horizon - 0.04)
        let m2 = ridgeY(px - 0.35, 6.4, 0.15, horizon + 0.008)
        let mask1 = smoothstep(m1 - 0.003, m1 + 0.003, sv)
        let mask2 = smoothstep(m2 - 0.003, m2 + 0.003, sv)
        r = mix(r, 0.009, mask1)
        g = mix(g, 0.015, mask1)
        b = mix(b, 0.022, mask1)
        r = mix(r, 0.005, mask2)
        g = mix(g, 0.008, mask2)
        b = mix(b, 0.012, mask2)

        if isWater {
            let dy = (v - horizon) / (1.0 - horizon)
            let ripple = 0.86 + 0.14 * sin(dy * 55.0 - ang * 2.0 + px * 8.0)
            let atten = mix(0.76, 0.20, pow(dy, 0.72))
            r *= atten * ripple
            g *= atten * ripple
            b *= atten * ripple
        }
        return (r, g, b)
    }
}

func savePoster(path: String, buffer: UnsafePointer<UInt8>, width: Int, height: Int, bytesPerRow: Int) {
    guard let cs = CGColorSpace(name: CGColorSpace.sRGB),
          let provider = CGDataProvider(dataInfo: nil, data: buffer, size: bytesPerRow * height, releaseData: { _, _, _ in }),
          let cgImg = CGImage(
              width: width,
              height: height,
              bitsPerComponent: 8,
              bitsPerPixel: 32,
              bytesPerRow: bytesPerRow,
              space: cs,
              bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue),
              provider: provider,
              decode: nil,
              shouldInterpolate: false,
              intent: .defaultIntent
          ) else { return }

    let url = URL(fileURLWithPath: path)
    if let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.jpeg.identifier as CFString, 1, nil) {
        let props: [CFString: Any] = [kCGImageDestinationLossyCompressionQuality: 0.86]
        CGImageDestinationAddImage(dest, cgImg, props as CFDictionary)
        CGImageDestinationFinalize(dest)
    }
}

func renderVideo(scene: String, suffix: String, width: Int, height: Int, savePosterPath: String?) throws {
    let outPath = "\(VIDEO_DIR)/\(scene)-\(suffix)-\(width)x\(height).mp4"
    try? fm.removeItem(atPath: outPath)
    let outURL = URL(fileURLWithPath: outPath)

    let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
    writer.shouldOptimizeForNetworkUse = true

    let settings: [String: Any] = [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: width,
        AVVideoHeightKey: height,
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: 1_500_000,
            AVVideoMaxKeyFrameIntervalKey: 48,
            AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        ],
    ]

    let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
    input.expectsMediaDataInRealTime = false

    let adaptorAttrs: [String: Any] = [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String: width,
        kCVPixelBufferHeightKey as String: height,
    ]
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: adaptorAttrs)
    writer.add(input)
    writer.startWriting()
    writer.startSession(atSourceTime: .zero)

    let aspect = Double(width) / Double(height)
    let invW = 1.0 / Double(width - 1)
    let invH = 1.0 / Double(height - 1)

    for frame in 0..<TOTAL_FRAMES {
        while !input.isReadyForMoreMediaData {
            Thread.sleep(forTimeInterval: 0.002)
        }
        guard let pool = adaptor.pixelBufferPool else { continue }
        var pbOpt: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pbOpt)
        guard let pb = pbOpt else { continue }

        CVPixelBufferLockBaseAddress(pb, [])
        if let base = CVPixelBufferGetBaseAddress(pb) {
            let bpr = CVPixelBufferGetBytesPerRow(pb)
            let ptr = base.assumingMemoryBound(to: UInt8.self)
            let t = Double(frame) / Double(TOTAL_FRAMES)

            for y in 0..<height {
                let v = Double(y) * invH
                let row = ptr + y * bpr
                for x in 0..<width {
                    let u = Double(x) * invW
                    let (r, g, b) = shadeScene(scene: scene, u: u, v: v, aspect: aspect, t: t)
                    let off = x * 4
                    row[off] = toByte(b)
                    row[off + 1] = toByte(g)
                    row[off + 2] = toByte(r)
                    row[off + 3] = 255
                }
            }

            if frame == 24, let pPath = savePosterPath {
                savePoster(path: pPath, buffer: ptr, width: width, height: height, bytesPerRow: bpr)
            }
        }
        CVPixelBufferUnlockBaseAddress(pb, [])

        let time = CMTime(value: Int64(frame), timescale: FPS)
        adaptor.append(pb, withPresentationTime: time)
    }

    input.markAsFinished()
    let sema = DispatchSemaphore(value: 0)
    writer.finishWriting { sema.signal() }
    sema.wait()

    if let err = writer.error {
        throw err
    }
    let attrs = try fm.attributesOfItem(atPath: outPath)
    let bytes = (attrs[.size] as? NSNumber)?.intValue ?? 0
    print("  [\(scene)] wrote \(suffix) \(width)x\(height) (\(bytes / 1024) KB)")
}

let scenes = ["midnight-rain", "obsidian-rotation", "lunar-drift", "carbon-flow", "aurora-horizon"]
for scene in scenes {
    try renderVideo(
        scene: scene,
        suffix: "desktop-16-9",
        width: 1280,
        height: 720,
        savePosterPath: "\(POSTER_DIR)/\(scene).jpg"
    )
    try renderVideo(
        scene: scene,
        suffix: "phone-9-16",
        width: 720,
        height: 1280,
        savePosterPath: "\(POSTER_DIR)/\(scene)-portrait.jpg"
    )
}
print("Done rendering all 5 seamless live wallpapers (desktop + phone MP4 + static posters).")
