// Writes the action list icons (white on transparent, as Stream Deck requires) and the key images (white on a tile like
// Narwhal's app icon, which the Open Narwhal key shows) from the SF Symbols Narwhal shows for each command. Needs macOS
// 14 or later.
// Run from the repository root: swiftc -O scripts/icons.swift -o /tmp/icons && /tmp/icons
import AppKit

let plugin = "com.docker.narwhal.streamdeck.sdPlugin/imgs/actions"

// The symbol Narwhal shows beside each command, in its menus and sidebar.
let symbols: [(action: String, symbol: String, key: Bool)] = [
    ("open", "macwindow", false), // Open Narwhal, in the menu bar menu. Its key is the app icon.
    ("new-session", "plus.bubble", true), // New Session, in the menu bar menu
    ("search", "magnifyingglass", true), // Go > Search…
    ("canned-prompt", "text.cursor", true), // Run prompt, on a sandbox in the sidebar
    ("sandbox", "shippingbox", true), // Go > Sandboxes
    ("project", "rectangle.stack", true), // Projects, in the navigation rail (Project.symbol)
    ("artifacts", "square.stack.3d.up", true), // Go > Artifacts
    ("quick-panel", "rectangle.center.inset.filled", true), // Quick Panel, in the menu bar menu
]

// Everything is drawn and saved in sRGB, so the colours come out as written, matching the SVG of the Sandbox key.
let srgb = CGColorSpace(name: CGColorSpace.sRGB)!

func color(_ hex: UInt32) -> CGColor {
    CGColor(colorSpace: srgb, components: [CGFloat(hex >> 16 & 0xFF) / 255, CGFloat(hex >> 8 & 0xFF) / 255, CGFloat(hex & 0xFF) / 255, 1])!
}

// Draws into a bitmap of exactly `pixels` square, whatever the screen's scale.
func png(pixels: Int, to path: String, draw: (NSRect) -> Void) throws {
    let context = CGContext(
        data: nil, width: pixels, height: pixels, bitsPerComponent: 8, bytesPerRow: 0, space: srgb,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(cgContext: context, flipped: false)
    draw(NSRect(x: 0, y: 0, width: pixels, height: pixels))
    NSGraphicsContext.restoreGraphicsState()
    try NSBitmapImageRep(cgImage: context.makeImage()!).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}

// The symbol in white, scaled to fit a square `box` wide and centred in `rect`.
func drawSymbol(_ name: String, box: CGFloat, in rect: NSRect) {
    let configuration = NSImage.SymbolConfiguration(pointSize: 256, weight: .regular)
        .applying(NSImage.SymbolConfiguration(paletteColors: [.white]))
    guard let image = NSImage(systemSymbolName: name, accessibilityDescription: nil)?.withSymbolConfiguration(configuration) else {
        fatalError("macOS has no symbol \(name)")
    }
    let scale = box / max(image.size.width, image.size.height)
    let size = NSSize(width: image.size.width * scale, height: image.size.height * scale)
    image.draw(in: NSRect(x: rect.midX - size.width / 2, y: rect.midY - size.height / 2, width: size.width, height: size.height))
}

// The app icon's tile, measured on its 144-pixel key: 116 square with a 14 margin and corners of 26, filled from
// bottom left to top right in the two colours of its fill (Resources/AppIcon.icon in Narwhal). src/keys/sandbox-key.ts
// draws the same tile.
let gradient = CGGradient(colorsSpace: srgb, colors: [color(0x3345D6), color(0x6172FF)] as CFArray, locations: [0, 1])!

func drawTile(in rect: NSRect) {
    let unit = rect.width / 144
    let tile = rect.insetBy(dx: 14 * unit, dy: 14 * unit)
    let context = NSGraphicsContext.current!.cgContext
    context.saveGState()
    context.addPath(CGPath(roundedRect: tile, cornerWidth: 26 * unit, cornerHeight: 26 * unit, transform: nil))
    context.clip()
    context.drawLinearGradient(gradient, start: CGPoint(x: tile.minX, y: tile.minY), end: CGPoint(x: tile.maxX, y: tile.maxY), options: [])
    context.restoreGState()
}

for (action, symbol, key) in symbols {
    let folder = "\(plugin)/\(action)"
    try FileManager.default.createDirectory(atPath: folder, withIntermediateDirectories: true)
    for (pixels, suffix) in [(20, ""), (40, "@2x")] {
        try png(pixels: pixels, to: "\(folder)/icon\(suffix).png") { drawSymbol(symbol, box: $0.width * 0.9, in: $0) }
    }
    guard key else { continue }
    for (pixels, suffix) in [(72, ""), (144, "@2x")] {
        try png(pixels: pixels, to: "\(folder)/key\(suffix).png") { rect in
            drawTile(in: rect)
            drawSymbol(symbol, box: rect.width * 0.4, in: rect)
        }
    }
}
