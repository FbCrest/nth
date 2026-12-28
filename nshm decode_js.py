"""
Tool giải mã ký tự \\uXXXX và trích xuất nhãn/công thức từ file JS đã build (nshm).
Cách dùng:
  python decode_js.py
  hoặc truyền đường dẫn file tùy chọn:
  python decode_js.py js/main-WTF6WA6Z.js
"""
import os
import re
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_INPUT = os.path.join(SCRIPT_DIR, 'js', 'main-WTF6WA6Z.js')
DEFAULT_OUTPUT = os.path.join(SCRIPT_DIR, 'main.decoded.js')
LABELS_OUTPUT = os.path.join(SCRIPT_DIR, 'labels.zh.txt')


def decode_unicode_escapes(text: str) -> str:
    """Giải mã \\uXXXX sang ký tự UTF-8, bỏ qua UTF-16 surrogates để không lỗi encode."""
    def _replace(match: re.Match) -> str:
        code = int(match.group(1), 16)
        if 0xD800 <= code <= 0xDFFF:
            return match.group(0)
        return chr(code)

    return re.sub(r'\\u([0-9a-fA-F]{4})', _replace, text)


def main():
    input_path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_INPUT
    if not os.path.isfile(input_path):
        print(f'[Lỗi] Không tìm thấy file: {input_path}')
        sys.exit(1)

    with open(input_path, 'r', encoding='utf-8', errors='ignore') as f:
        raw = f.read()

    decoded = decode_unicode_escapes(raw)

    with open(DEFAULT_OUTPUT, 'w', encoding='utf-8') as f:
        f.write(decoded)

    # Trích xuất danh sách nhãn tiếng Trung duy nhất để dễ tra cứu
    labels = sorted(set(m.strip() for m in re.findall(r'[\u4e00-\u9fff]{2,24}', decoded)))
    with open(LABELS_OUTPUT, 'w', encoding='utf-8') as f:
        for label in labels:
            f.write(label + '\n')

    print(f'[OK] Đã giải mã: {input_path}')
    print(f'     -> File JS đã giải mã: {DEFAULT_OUTPUT} ({len(decoded):,} ký tự)')
    print(f'     -> Danh sách nhãn Trung: {LABELS_OUTPUT} ({len(labels):,} mục duy nhất)')


if __name__ == '__main__':
    main()
