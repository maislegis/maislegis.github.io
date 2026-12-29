// Extrai o texto das pautas das comissões e imprime {"<id>": "texto"} em JSON. PDF pelo PDFKit; Word (.doc e .docx) pelo
// AppKit: às vezes a ALESC publica a pauta em Word no lugar do PDF (29/12/2026: 7 pautas de 2026 ficaram sem leitura por
// isso). O tipo é visto pelos primeiros bytes, não pelo nome: tudo é guardado como <id>.pdf.
// Uso: swift pdftexto.swift a.pdf b.pdf …   (o id é o nome do arquivo sem .pdf)
import AppKit
import PDFKit
func word(_ d: Data) -> String? {
  let tipo: NSAttributedString.DocumentType
  if d.starts(with: [0x50, 0x4B]) { tipo = .officeOpenXML } else if d.starts(with: [0xD0, 0xCF, 0x11, 0xE0]) { tipo = .docFormat } else { return nil }
  guard let a = try? NSAttributedString(data: d, options: [.documentType: tipo], documentAttributes: nil) else { return "" }
  // espaço duro do Word e o código de link que sobra antes do número da proposição (HYPERLINK "…")
  return a.string.replacingOccurrences(of: "\u{00A0}", with: " ").replacingOccurrences(of: "\u{2028}", with: "\n")
    .replacingOccurrences(of: "HYPERLINK\\s+\"[^\"]*\"", with: "", options: .regularExpression)
}
var R: [String: String] = [:]
for p in CommandLine.arguments.dropFirst() {
  let u = URL(fileURLWithPath: p), id = u.deletingPathExtension().lastPathComponent
  if let d = try? Data(contentsOf: u), let t = word(d) { R[id] = t } else { R[id] = PDFDocument(url: u)?.string ?? "" }
}
let d = try! JSONSerialization.data(withJSONObject: R, options: [.sortedKeys])
print(String(data: d, encoding: .utf8)!)
