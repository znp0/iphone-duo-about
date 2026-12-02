# iPhone Duo — chiến lược và chính sách giá

Bài thuyết trình web gồm 24 slide tiếng Việt cho môn Nguyên lý Marketing. Mục lục nằm sau trang mở đầu; phần bài học tổng hợp nằm ngay sau kết luận, trước bốn câu hỏi. Nhấp một mục trong mục lục để chuyển đến phần đó.

[Yêu cầu bài tập](docs/requirement.md) và [bản tham chiếu](docs/reference-plan.pdf): tài liệu gốc.

## Chạy dự án

Dùng Node.js 20.19+ hoặc 22.12+.

```sh
npm install
npm run dev
```

`npm run build` tạo bản sản phẩm trong `dist/`; `npm run preview` mở bản build.

## Trình chiếu

Dùng phím mũi tên, Page Up/Down, Space hoặc các nút điều hướng. Với câu hỏi, lần tiến đầu hiện đáp án, lần tiếp theo chuyển slide. Nút toàn màn hình đổi giữa mở và thoát. In từ trình duyệt để lưu bản PDF đủ 24 slide, có đáp án và nguồn.

Ở slide “Câu hỏi”, nhấp vào số `15` trong phần giới thiệu để đổi thời gian mỗi câu (1–999 giây), nhấn Enter hoặc nhấp ra ngoài để lưu. Mỗi câu bắt đầu đếm ngược sau khi nội dung hiện ra; hết giờ vẫn chờ người dẫn công bố đáp án. Mặc định được đặt tại `DEFAULT_QUIZ_SECONDS` trong `src/QuizTiming.tsx`.

Màn hình chuẩn bị đợi model, texture và shader sẵn sàng trước khi mở bài. Các model dùng chung một canvas xuyên suốt; chuyển động giảm khi người dùng bật chế độ giảm chuyển động. Nội dung HTML vẫn dùng được nếu WebGL hoặc model gặp lỗi.

So sánh bản 512 GB gồm iPhone Duo, Galaxy Z Fold8, Huawei Mate X7 và OPPO Find N6. Mate X7 dùng giá niêm yết 54,990 triệu đồng theo công bố mở bán của CellphoneS; chênh lệch và tỷ lệ được tính từ cùng dữ liệu giá.
