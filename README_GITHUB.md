# Hướng Dẫn Đưa Doc Track Cloud 3.3.25 Lên GitHub & Dùng Trên Điện Thoại

Thư mục `docs/` này là phiên bản **Web & Mobile (PWA)** của **Doc Track Cloud 3.3.25**, chạy trực tiếp trên **GitHub Pages** (`https://<ten-github>.github.io/...`) và kết nối thẳng tới **Google Sheets + Google Drive + Gemini AI** của bạn mà không cần server trung gian.

---

## Bước 1: Đưa lên GitHub & Bật GitHub Pages
1. Tạo một repository mới trên GitHub (ví dụ: `doc-track-web`).
2. Đưa toàn bộ mã nguồn dự án (hoặc chỉ riêng nội dung bên trong thư mục `docs/`) lên nhánh `main`:
   - **Nếu đẩy cả thư mục dự án (`Doc_Track_3.3_Mac`):** Vào **Settings → Pages → Source: Deploy from a branch → Branch: `main` → Folder: `/docs`** rồi bấm **Save**.
   - **Nếu chỉ đẩy nội dung bên trong `docs/` lên root repo:** Chọn **Branch: `main` → Folder: `/ (root)`** rồi bấm **Save**.
3. Sau 1–2 phút, GitHub sẽ cấp link dạng:
   `https://<ten-github>.github.io/<ten-repo>/`

---

## Bước 2: Tạo Google OAuth Client ID (loại Web)
1. Vào [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials) (dùng chung project Google Cloud cũ đang bật **Google Sheets API** và **Google Drive API**).
2. Bấm **+ CREATE CREDENTIALS → OAuth client ID**.
3. Chọn **Application type: Web application**.
4. Ở mục **Authorized JavaScript origins**, thêm đúng domain GitHub Pages của bạn (không có dấu `/` ở cuối):
   - Ví dụ: `https://<ten-github>.github.io`
5. Bấm **Create** và copy **Client ID** (dạng `xxxxxx-yyyyyy.apps.googleusercontent.com`).

---

## Bước 3: Mở trên Điện Thoại & Cài Như App
1. Mở link `https://<ten-github>.github.io/<ten-repo>/` bằng **Safari (iPhone)** hoặc **Chrome (Android)**.
2. Hộp thoại **Cấu Hình Web GitHub (Cloud)** sẽ tự mở:
   - Dán **Google OAuth Client ID (Web)**.
   - Dán **ID hoặc Link Google Sheet** dữ liệu (cùng Sheet với bản Windows/macOS).
   - Dán **Gemini API Key** (nếu dùng AI).
   - Bấm **Lưu Cấu Hình** → **Đăng Nhập Google**.
3. **Mẹo chuyển nhanh sang máy khác:** Bấm **Copy Link Cấu Hình** trong hộp thoại cài đặt rồi gửi link đó (qua Zalo/Messenger) sang điện thoại khác — mở link là tự động điền sẵn toàn bộ cấu hình!
4. **Cài ra Màn hình chính (PWA):**
   - **iPhone (Safari):** Bấm nút **Chia sẻ (Share)** → **Thêm vào MH chính (Add to Home Screen)**.
   - **Android (Chrome):** Bấm menu `⋮` → **Cài đặt ứng dụng / Thêm vào Màn hình chính**.
