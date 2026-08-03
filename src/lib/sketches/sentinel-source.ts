/**
 * The source shown in The Sentinel's canvas.
 *
 * It is a static analyser, deliberately: the canvas for a code-audit service
 * ought to be showing code that audits code. The flagged tokens below are real
 * occurrences in this text, so what the scan bar marks is genuinely what is
 * dangerous rather than a random cell.
 *
 * ASCII only, and no line over ~72 columns — the sketch renders this in a
 * monospace face at a fixed cell width, so a stray wide glyph or an over-long
 * line would break the column grid.
 */
export const SENTINEL_SOURCE: string[] = [
  'from __future__ import annotations',
  '',
  'import ast',
  'from dataclasses import dataclass',
  'from pathlib import Path',
  '',
  'RISKY_CALLS = {"eval", "exec", "compile", "__import__"}',
  '',
  '',
  '@dataclass(frozen=True)',
  'class Finding:',
  '    path: Path',
  '    line: int',
  '    rule: str',
  '    detail: str',
  '    severity: int  # 0 note, 1 warn, 2 error',
  '',
  '    def __lt__(self, other: "Finding") -> bool:',
  '        return self.severity > other.severity',
  '',
  '',
  'class Auditor(ast.NodeVisitor):',
  '    """Flags call sites that hand user input to the interpreter."""',
  '',
  '    def __init__(self, path: Path) -> None:',
  '        self.path = path',
  '        self.findings: list[Finding] = []',
  '',
  '    def _flag(self, node, rule, detail, severity=2):',
  '        self.findings.append(',
  '            Finding(self.path, node.lineno, rule, detail, severity)',
  '        )',
  '',
  '    def visit_Call(self, node: ast.Call) -> None:',
  '        name = getattr(node.func, "id", None)',
  '        if name in RISKY_CALLS:',
  '            self._flag(node, "S102", f"{name}() on untrusted input")',
  '',
  '        for kw in node.keywords:',
  '            if kw.arg == "shell" and getattr(kw.value, "value", False):',
  '                self._flag(node, "S602", "subprocess with shell=True")',
  '',
  '        self.generic_visit(node)',
  '',
  '',
  'def scan(path: Path) -> list[Finding]:',
  '    tree = ast.parse(path.read_text(encoding="utf-8"), str(path))',
  '    auditor = Auditor(path)',
  '    auditor.visit(tree)',
  '    return sorted(auditor.findings)',
  '',
  '',
  'def main(root: Path) -> int:',
  '    findings = [f for p in root.rglob("*.py") for f in scan(p)]',
  '    for f in findings:',
  '        print(f"{f.path}:{f.line} {f.rule} {f.detail}")',
  '    return 1 if any(f.severity >= 2 for f in findings) else 0',
];

/**
 * Substrings the scan bar marks as it passes. Matched against the text above,
 * so every mark lands on a real token.
 */
export const RISKY_TOKENS = ['eval', 'exec', 'compile', '__import__', 'shell', 'S102', 'S602'];

export interface SourceHit {
  line: number;
  col: number;
  len: number;
}

/** Every occurrence of a risky token, resolved once at module load. */
export const SOURCE_HITS: SourceHit[] = SENTINEL_SOURCE.flatMap((text, line) =>
  RISKY_TOKENS.flatMap((token) => {
    const out: SourceHit[] = [];
    let from = 0;
    for (;;) {
      const col = text.indexOf(token, from);
      if (col === -1) break;
      out.push({ line, col, len: token.length });
      from = col + token.length;
    }
    return out;
  }),
);
