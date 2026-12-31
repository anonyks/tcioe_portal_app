import AppKit
// 1280x640 banner: logo, name and two screenshots.
func image(_ path: String) -> NSImage { NSImage(contentsOfFile: path)! }
let w = 1280, h = 640
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
NSColor(red: 0.055, green: 0.063, blue: 0.075, alpha: 1).setFill(); NSRect(x: 0, y: 0, width: w, height: h).fill()
func phone(_ path: String, x: CGFloat, y: CGFloat, width: CGFloat) {
    let shot = image(path)
    let rect = NSRect(x: x, y: y, width: width, height: width * shot.size.height / shot.size.width)
    let clip = NSBezierPath(roundedRect: rect, xRadius: 26, yRadius: 26)
    NSGraphicsContext.saveGraphicsState(); clip.addClip(); shot.draw(in: rect); NSGraphicsContext.restoreGraphicsState()
    NSColor(white: 1, alpha: 0.16).setStroke(); clip.lineWidth = 2; clip.stroke()
}
phone("docs/img/home-light.jpg", x: 985, y: -100, width: 250)
phone("docs/img/home-dark.jpg", x: 750, y: -40, width: 270)
image("docs/img/logo.png").draw(in: NSRect(x: 84, y: 420, width: 112, height: 112))
func text(_ s: String, _ size: CGFloat, _ weight: NSFont.Weight, _ white: CGFloat, y: CGFloat) {
    s.draw(at: NSPoint(x: 80, y: y), withAttributes: [.font: NSFont.systemFont(ofSize: size, weight: weight), .foregroundColor: NSColor(white: white, alpha: 1)])
}
text("TCIOE Portal", 72, .semibold, 0.97, y: 296)
text("Routine, reminders and notices", 32, .regular, 0.75, y: 232)
text("Unofficial student app for Android", 24, .regular, 0.5, y: 120)
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "docs/img/banner.png"))
