// Writes the action list icons (white on transparent, as Stream Deck requires) and the key images (white on the blue
// gradient the Sandbox key also has) from the SF Symbols Narwhal shows for each command. Needs macOS 14 or later.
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
    ("artifacts", "square.stack.3d.up", true), // Go > Artifacts
    ("quick-panel", "rectangle.center.inset.filled", true), // Quick Panel, in the menu bar menu
]

func color(_ hex: UInt32) -> NSColor {
    NSColor(srgbRed: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
}

// Draws into a bitmap of exactly `pixels` square, whatever the screen's scale.
func png(pixels: Int, to path: String, draw: (NSRect) -> Void) throws {
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels, bitsPerSample: 8, samplesPerPixel: 4,
        hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    rep.size = NSSize(width: pixels, height: pixels)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    draw(NSRect(x: 0, y: 0, width: pixels, height: pixels))
    NSGraphicsContext.restoreGraphicsState()
    try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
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

let gradient = NSGradient(starting: color(0x4150E4), ending: color(0x6E7DF8))!

for (action, symbol, key) in symbols {
    let folder = "\(plugin)/\(action)"
    try FileManager.default.createDirectory(atPath: folder, withIntermediateDirectories: true)
    for (pixels, suffix) in [(20, ""), (40, "@2x")] {
        try png(pixels: pixels, to: "\(folder)/icon\(suffix).png") { drawSymbol(symbol, box: $0.width * 0.9, in: $0) }
    }
    guard key else { continue }
    for (pixels, suffix) in [(72, ""), (144, "@2x")] {
        try png(pixels: pixels, to: "\(folder)/key\(suffix).png") { rect in
            gradient.draw(in: rect, angle: -45)
            drawSymbol(symbol, box: rect.width * 0.44, in: rect)
        }
    }
}
