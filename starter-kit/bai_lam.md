# BÀI LÀM – ĐÁNH GIÁ NĂNG LỰC FRONTEND (K24)

- **Mã đề:** 02
- **Họ tên:**Đoàn Trung Nguyên
- **Lớp:**HN-K24-CNTT4
- **Link repository:**https://github.com/nguyenbabie1/K24_CNTT4_Frontend_DanhGiaNangLuc_De02
- **Hệ điều hành (Windows/macOS):**window
- **Mã commit P2 đã nộp trước phút 90 (gõ `git log --oneline -1`):**
- **Phiên bản Node.js (gõ `node -v`):**20.12

## 4.1. Giao diện danh sách sản phẩm

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục booknest_admin. Đánh dấu `[x]` vào các mục đã làm để tự kiểm tra.

- [ ] 4.1.1. Bố cục trang
- [ ] 4.1.2. Bảng sản phẩm
- [ ] 4.1.3. Định dạng dữ liệu
- [ ] 4.1.4. Hiển thị trên điện thoại

## 4.2. Thêm, sửa, xoá sản phẩm qua API

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục booknest_admin.

- [ ] 4.2.1. Tải danh sách
- [ ] 4.2.2. Form thêm sản phẩm
- [ ] 4.2.3. Gửi form
- [ ] 4.2.4. Sửa sản phẩm
- [ ] 4.2.5. Xoá sản phẩm

## 4.3. Tìm kiếm, lọc và phân trang

> Pha 2 – mức AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).

> Mục 4.3.1 đến 4.3.3 và ý c của Mục 4.3.4 chấm trực tiếp trên mã nguồn.

- [x] 4.3.1. Tìm kiếm và lọc
- [x] 4.3.2. Phân trang
- [x] 4.3.3. Đồng bộ URL

### 4.3.4. Phản biện mã do AI sinh

#### a) Thao tác làm danh sách hiển thị sai

Các bước thao tác:

```text
1. Khởi chạy API chế độ chậm bằng lệnh `npm run api:cham` (request có `q` bắt đầu bằng "tieu" bị trễ 2,5 giây; các request khác trễ 0,1 giây).
2. Gắn hook `useProductSearch` từ `src/ai/useProductSearch_ai.js` cho trang danh sách sản phẩm (`ProductListPage`).
3. Nhập "tieu" vào ô tìm kiếm (`search-input`) và đợi 500 ms để request 1 (`q=tieu`) được gửi đi.
4. Ngay trong khoảng 1 giây tiếp theo (khi request 1 chưa trả về), xoá trắng ô tìm kiếm (hoặc nhập "truyen") và đợi 500 ms để request 2 (`q=""` hoặc `q=truyen`) được gửi đi.
```

Kết quả hiển thị:

```text
Sau 0,1 giây, bảng hiển thị đúng danh sách theo request 2 (toàn bộ sản phẩm hoặc sách "Truyện tranh..."). Tuy nhiên khoảng 2 giây sau, khi request 1 (`q=tieu`) phản hồi về, bảng tự động bị ghi đè thành danh sách "Tiểu thuyết..." dù ô tìm kiếm đang trống hoặc đang chứa "truyen".
```

Kết quả đúng:

```text
Bảng phải luôn hiển thị danh sách khớp với từ khoá mới nhất ("truyen" hoặc toàn bộ sản phẩm khi ô tìm kiếm trống), và request cũ (`q=tieu`) phải bị huỷ hoặc kết quả của nó phải bị bỏ qua.
```

#### b) Vì sao hook hiển thị sai

Hook `useProductSearch_ai.js` không dùng `AbortController` để huỷ request cũ trong cleanup của `useEffect`, cũng không kiểm tra xem request hiện tại còn hợp lệ hay đã bị thay thế trước khi gọi `setData`/`setTotal`/`setLoading`. Vì vậy khi mạng chậm tạo ra race condition (request gửi trước nhưng trả về sau request gửi sau), dữ liệu cũ từ response về muộn sẽ ghi đè lên dữ liệu mới nhất trên giao diện.

#### c) Hook đã sửa

> Chấm trực tiếp trên file src/hooks/useProductSearch.js và trang danh sách.

### 4.3.5. Nhật ký dùng AI (giữ – sửa – loại bỏ)

> Ghi ít nhất 2 lần dùng AI có ảnh hưởng đến mã nộp. Không dùng AI trong Pha 2 thì xoá bảng và ghi "Không sử dụng AI trong Pha 2".

| Lần | Câu lệnh chính gửi cho AI | Đoạn mã hoặc ý AI đưa ra (file) | Quyết định (giữ/sửa/loại bỏ) | Lý do | Bằng chứng kiểm chứng (chạy thử gì, kết quả) |
|---|---|---|---|---|---|
| 1 | Yêu cầu viết custom hook `useProductSearch` dùng `AbortController` huỷ request cũ khi tham số đổi và hỗ trợ `refetch` (`src/hooks/useProductSearch.js`) | Tạo `AbortController` trong `useEffect`, truyền `signal` vào `api.get('/products', ...)`, gọi `controller.abort()` trong cleanup và bỏ qua lỗi `ERR_CANCELED`/`AbortError` (`src/hooks/useProductSearch.js`) | Giữ | Giải quyết triệt để race condition khi mạng chậm, đảm bảo request cũ bị huỷ và không ghi đè dữ liệu mới nhất | Chạy test Vitest mô phỏng request chậm (`q=tieu`) rồi đổi bộ lọc: `signal.aborted === true`, response cũ resolve sau không ghi đè dữ liệu mới; `npx vite build` thành công |
| 2 | Yêu cầu đồng bộ `search-input`, bộ lọc và phân trang với URL qua `useSearchParams`, debounce 500 ms và reset trang về 1 (`src/pages/ProductListPage.jsx`) | Đọc `q`, `category`, `status`, `page` từ `useSearchParams`; debounce 500 ms cập nhật URL; dùng `lastCommittedQRef` đồng bộ Back/Forward (`src/pages/ProductListPage.jsx`) | Sửa (bổ sung `parsePageParam` và `.trim()` từ khoá) | Cần chuẩn hoá `page <= 0` hoặc không phải số nguyên về `1` và loại bỏ khoảng trắng thừa để không gửi request dư khi gõ toàn khoảng trắng | Chạy test Vitest giả lập timer: gõ liền `"t"` → `"ti"` → `"tie"` → `"tieu"` chỉ gửi 1 request sau 500 ms; mở `/products?q=truyen&category=comic&status=active&page=2` hiển thị đúng `"2 / 15"`; `npm run tu-kiem-tra` đạt 3/3 pass |
| 3 | Hỏi AI cách xử lý danh sách sau khi xoá sản phẩm khi đã có phân trang (`src/pages/ProductListPage.jsx`) | AI gợi ý chỉ lọc mảng cục bộ `setProducts(prev => prev.filter(...))` như Pha 1 (`src/pages/ProductListPage.jsx`) | Loại bỏ | Lọc cục bộ làm `total` và số trang không cập nhật, dễ lệch với server; thay bằng gọi `refetch()` từ `useProductSearch` để tải lại đúng dữ liệu và `total` | Kiểm tra hàm `handleConfirmDelete` gọi `refetch()` sau `api.delete(...)`, `npm run tu-kiem-tra` và `npx vite build` đều pass không lỗi |

## Ghi chú (không tính điểm)

- Từ khoá chỉ có khoảng trắng: dùng `.trim()` trước khi gửi lên API và đồng bộ URL để tránh gọi request dư thừa.
- Tham số `page` không hợp lệ (`page=-3`, `page=0`, `page=abc`): hàm `parsePageParam` chuẩn hoá về `1`. Tham số `page` vượt quá tổng số trang (`page=999`): nút `page-next` bị khoá (`page >= totalPages`) và hiển thị trạng thái rỗng.
