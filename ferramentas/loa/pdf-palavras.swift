import PDFKit
let a = CommandLine.arguments; let doc = PDFDocument(url: URL(fileURLWithPath: a[1]))!
let p0 = Int(a[2])!, p1 = Int(a[3])!
var out: [[Any]] = []
for i in p0...min(p1, doc.pageCount-1) { let pg = doc.page(at: i)!
  guard let sel = pg.selection(for: pg.bounds(for: .mediaBox)) else { continue }
  for l in sel.selectionsByLine() { for t in 0..<l.numberOfTextRanges(on: pg) { let r = l.range(at: t, on: pg)
    var w = "", x0 = 0.0, y0 = 0.0, xl = -99.0
    func flush() { if !w.isEmpty { out.append([i, Int(x0), Int(y0), w]) }; w = "" }
    for j in 0..<r.length { guard let cs = pg.selection(for: NSRange(location: r.location + j, length: 1)) else { continue }
      let ch = cs.string ?? ""; let b = cs.bounds(for: pg)
      if ch.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { flush(); continue }
      if !w.isEmpty && (abs(b.midY - y0) > 3 || b.minX - xl > 2.5 || b.minX < xl - 1) { flush() }
      if w.isEmpty { x0 = b.minX; y0 = b.midY }
      w += ch; xl = b.maxX }
    flush() } } }
let d = try! JSONSerialization.data(withJSONObject: out); FileHandle.standardOutput.write(d)
