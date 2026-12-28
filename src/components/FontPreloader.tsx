/**
 * FontPreloader: kích hoạt tải sớm bản font tiếng Việt siêu nhẹ (.woff2).
 * Bản chữ Trung (CJK) sẽ tự động tải lười nhờ unicode-range khi trang cần hiển thị.
 */
export default function FontPreloader() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        width: 0,
        height: 0,
        overflow: 'hidden',
        opacity: 0,
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <span style={{ fontFamily: 'NghichThuyHan' }}>preload</span>
    </div>
  );
}
