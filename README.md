# DocScan Pro

Ứng dụng scan tài liệu (Android, Capacitor). Mọi xử lý chạy ngay trên máy, kể cả OCR tiếng Việt (Tesseract), không cần mạng.

## Lấy file APK
Đẩy code lên nhánh `main` của một repo GitHub. Workflow **Build APK** chạy khoảng 5–8 phút rồi đưa file `DocScanPro.apk` vào mục **Releases → latest** (và vào Artifacts của lượt chạy).

## Build trên máy tính
Cần Node 20+, JDK 21 và Android Studio (Android SDK 35).
```
npm ci
npm run cap:sync
cd android && ./gradlew assembleDebug
```
APK nằm ở `android/app/build/outputs/apk/debug/app-debug.apk`. Hoặc `npx cap open android` để mở bằng Android Studio.

## Cấu trúc
- `www/index.html`: giao diện và toàn bộ xử lý ảnh
- `www/native.js`: OCR offline, tách dữ liệu chứng từ, lưu/chia sẻ file, kho lưu trên máy (IndexedDB)
- `scripts/copy-libs.mjs`: chép thư viện offline (jsPDF, SheetJS, jsQR, ZXing, Tesseract + dữ liệu tiếng Việt, font) vào `www/lib`

## In ấn
Nút **In** mở hộp thoại in của hệ thống:
- **Android:** máy in Wi-Fi/mạng LAN (dịch vụ in mặc định, Mopria; thêm máy in theo địa chỉ IP trong *Cài đặt → Kết nối → In*), plugin của HP, Canon, Epson, Brother, Wi-Fi Direct, và "Lưu dưới dạng PDF". Code nằm ở `android/app/src/main/java/vn/docscan/pro/PrinterPlugin.java`.
- **iOS:** AirPrint (máy in cùng mạng Wi-Fi). Code nằm ở cuối `ios/App/App/AppDelegate.swift`.

## iOS
Cần máy Mac có Xcode và tài khoản Apple Developer (99 USD/năm) để cài lên iPhone thật và đưa lên App Store. Workflow **iOS build check** chỉ kiểm tra là code iOS biên dịch được trên trình giả lập.
