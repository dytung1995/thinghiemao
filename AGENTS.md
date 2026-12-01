# Quy tắc phát triển Phòng thí nghiệm ảo

1. Luôn bắt đầu từ mã nguồn mới nhất trên nhánh `dev` và bảo toàn mọi chức năng hiện có.
2. Đảm bảo tính chính xác khoa học của các thí nghiệm và mô hình.
3. Đồng nhất giao diện giữa tất cả các môn học.
4. Tối ưu giao diện cho màn hình cảm ứng 10 inch.
5. Mỗi vùng tương tác phải rộng ít nhất 44 px và cao ít nhất 44 px.
6. Hỗ trợ thao tác bằng cả chuột và cảm ứng.
7. Dùng thanh trượt có nút cộng và nút trừ cho đại lượng liên tục.
8. Dùng các nút lựa chọn có tên cho đại lượng rời rạc.
9. Mỗi thí nghiệm và mô hình phải có ảnh thu nhỏ (thumbnail).
10. Hỗ trợ tìm kiếm bằng tiếng Việt có dấu và không dấu.
11. Tự động đồng bộ bộ đếm thí nghiệm và mô hình với danh mục tương ứng.
12. Phân loại chính xác theo môn học, cấp học và chủ đề.
13. Đồng nhất báo cáo thí nghiệm theo mẫu báo cáo thí nghiệm rơi tự do.
14. Tự động điền mục tiêu, dụng cụ, lý thuyết, quy trình và kết quả báo cáo.
15. Không tạo số liệu đo giả trong báo cáo. Chỉ điền kết quả đo khi có dữ liệu thu được từ thí nghiệm.
16. Kiểm tra cú pháp JavaScript và kiểm thử chức năng trước khi phát hành.
17. Cập nhật `CHANGELOG.md` và `version.json` sau mỗi phiên bản, đảm bảo số phiên bản nhất quán.
18. Chỉ phát triển trên nhánh `dev`.
19. Chỉ hợp nhất vào nhánh `main` khi được người dùng phê duyệt. Yêu cầu thêm thí nghiệm mới được xem là phê duyệt phát hành trên website sau khi kiểm thử đạt. Sau mỗi lần thêm thí nghiệm, tự động cập nhật GitHub Pages và xác minh triển khai thành công. Nếu người dùng yêu cầu xem trước hoặc hoãn phát hành, thực hiện theo yêu cầu đó.
20. Giữ nguyên địa chỉ GitHub Pages hiện có của dự án.
