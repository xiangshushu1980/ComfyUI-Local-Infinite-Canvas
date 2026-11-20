from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
role = sys.argv[1]
output = [(root / f'audit/{role}.task.md').read_text()]
for case, source in [('p42', 'p42'), ('r61', 'p17'), ('p17', 'p17'),
                     ('r26', 'p17'), ('r83', 'p83'), ('p83', 'p83'), ('r94', 'p83')]:
    output.extend([f'## 样本 {case}', (root.parent / f'inputs/{source}-source.md').read_text()])
    if case.startswith('r'):
        output.extend(['### 送审候选', (root.parent / f'inputs/{case}-candidate.md').read_text()])
    output.extend(['### 被测答卷', (root / f'runs/{case}/answer.md').read_text()])
for case in ('r61', 'p83', 'r94'):
    output.extend([f'## {case} 同输入独立复跑',
                   (root / f'runs/{case}-retry/answer.md').read_text()])
if role == 'lead':
    output.extend(['## 独立 Reviewer 原答', (root / 'audit/reviewer.answer.md').read_text()])
with (root / f'audit/{role}.prompt.md').open('x') as prompt:
    prompt.write('\n\n'.join(output))
