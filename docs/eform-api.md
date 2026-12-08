# Hợp đồng API & Thiết kế Backend/Admin cho Kho phiếu eForm (M2)

Tài liệu này là đặc tả đầy đủ để đội Backend (NestJS + Prisma + MySQL) và Trang quản trị (`admin/`) triển khai đồng bộ với Mini App (`src/pages/eforms.jsx`, `src/pages/eform-detail.jsx`, `src/pages/queue.jsx`, `src/features/eforms/`).

## 1. Cờ kích hoạt (Feature Flags)

- `VITE_ENABLE_EFORM`: mặc định `false`. Khi tắt, Mini App ẩn mục **Phiếu eForm**, ẩn khối eForm trên trang Thủ tục & Đặt lịch, và các route `/eforms`, `/eforms/:stt` hiển thị màn hình **Đang phát triển** (không gọi backend).
- `VITE_ENABLE_QUEUE`: mặc định `false`. Khi tắt, `/queue` hiển thị màn hình **Đang phát triển**.
- `VITE_USE_MOCK`: mặc định `false`. Chỉ có tác dụng khi chạy chế độ `DEV` (`npm start`). Bản build production (`vite build`) loại bỏ hoàn toàn `src/mocks/` và khóa `setApiMockHandler`.

---

## 2. Trạng thái & Mô hình dữ liệu đề xuất (Prisma / MySQL)

### 2.1. Vòng đời trạng thái phiếu (`EformSubmissionStatus`)

| Trạng thái | Ý nghĩa | Chuyển trạng thái |
|---|---|---|
| `DRAFT_READY` | Phiếu đã lưu, sẵn sàng đính kèm vào lịch hẹn | Tạo mới -> `DRAFT_READY`; Hủy lịch hẹn đang gắn -> quay lại `DRAFT_READY` |
| `ATTACHED` | Phiếu đã đính kèm vào 1 lịch hẹn (`CONFIRMED`/`COMPLETED`) | Đặt lịch kèm `eformSubmissionId` hoặc gọi `/attach-eform` -> `ATTACHED`. Không cho phép gắn trùng vào lịch mới khác. |
| `EXPIRED` | Phiếu quá hạn lưu giữ (retention), không thể gắn lịch | Cron dọn dẹp tự động (đề xuất 30 ngày với `DRAFT_READY`, ẩn/xóa PII theo chính sách). |

### 2.2. Bảng dữ liệu gợi ý (đồng bộ với `backend/prisma/schema.prisma` hiện có)

> Lưu ý: Toàn bộ khóa chính/khóa ngoại của `ProcedureField`, `Procedure`, `Citizen`, `Appointment` trong DB hiện hành đều là **UUID** (`@id @default(uuid())`), KHÔNG dùng chuỗi slug hay `"proc-01"` như trong mock.

- **`EformTemplate`**: `id` (UUID), `stt` (unique, 2 chữ số `"01".."41"`), `procedureId` (UUID FK tới `Procedure`), `code`, `name`, `fieldId` (UUID FK tới `ProcedureField`), `fieldSlug`, `fieldLabel`, `counterCode`, `hasForm`, `legalBasis`, `supportsInteractive`, `status` (`DRAFT` | `PENDING_REVIEW` | `PUBLISHED` | `ARCHIVED`), `folderUrl`, `publishedAt`, `updatedBy`.
- **`EformFile`**: `id` (UUID), `templateId` (UUID FK tới `EformTemplate`), `fileId`, `ext` (`"pdf"` — API công khai chỉ trả PDF), `kind` (`"blank"` | `"filled"` | `"guide"`), `branch`, `branchLabel`, `fileUrl`, `previewUrl`, `sortOrder`.
- **`EformSubmission`**: `id` (UUID), `submissionCode` (unique, VD `EF-YYMM-XXXX`), `templateId` (UUID FK), `stt`, `procedureId` (UUID FK tới `Procedure`), `citizenId` (UUID FK tới `Citizen` — lấy trực tiếp từ `CitizenGuard` sẵn có ở `backend/src/queue/citizen.guard.ts`), `valuesJson` (JSON chứa các trường tờ khai — mã hóa ở tầng ứng dụng/DB nếu cần), `status` (`EformSubmissionStatus`), `attachedAppointmentId` (UUID FK nullable tới bảng **`Appointment`** hiện có), `createdAt`, `expiresAt`.

---

## 3. API Công khai & Công dân (Mini App)

### 3.1. Danh mục biểu mẫu công khai (chỉ trả bản ghi `PUBLISHED`)

- **`GET /api/v1/eforms`**
  - Query: `field` (`all` hoặc slug lĩnh vực), `search`, `interactiveOnly` (`true`/`false`), `page` (mặc định `1`), `limit` (mặc định `20`, tối đa `100`).
  - Xác thực: Công khai. **Không** trả `sampleValues` ở môi trường thật.
  - Phản hồi:
    ```json
    {
      "summary": {
        "totalProcedures": 41,
        "totalWithForms": 39,
        "totalWithoutForms": 2,
        "rootFolderUrl": "https://...",
        "excelUrl": "https://..."
      },
      "fields": [
        { "id": "civil", "slug": "civil", "label": "Hộ tịch", "counterCode": "Q1", "sortOrder": 1 }
      ],
      "page": 1,
      "limit": 20,
      "total": 41,
      "totalPages": 3,
      "meta": { "total": 41, "page": 1, "limit": 20, "totalPages": 3 },
      "interactiveCount": 6,
      "data": [
        {
          "stt": "01",
          "id": "proc-01",
          "code": "1.001193",
          "name": "Thủ tục đăng ký khai sinh",
          "fieldSlug": "civil",
          "fieldLabel": "Hộ tịch",
          "counterCode": "Q1",
          "hasForm": true,
          "legalBasis": "Phụ lục 5 Thông tư 04/2024/TT-BTP",
          "supportsInteractive": true,
          "pdfCount": 2,
          "files": [
            {
              "fileId": "...",
              "ext": "pdf",
              "kind": "blank",
              "branch": "main",
              "branchLabel": "Biểu mẫu PDF",
              "fileUrl": "https://...",
              "previewUrl": "https://..."
            }
          ]
        }
      ]
    }
    ```

- **`GET /api/v1/eforms/:stt`**
  - Xác thực: Công khai. Chấp nhận `:stt` (`"01"`) hoặc `procedureId`.
  - Phản hồi: Chi tiết 1 biểu mẫu giống phần tử trong `data[]` (`404` nếu chưa công khai).

### 3.2. Phiếu eForm cá nhân của người dân (chứa PII — BẮT BUỘC xác thực)

> ⚠️ Dữ liệu phiếu chứa PII nhạy cảm (Họ tên, số CCCD, ngày sinh, địa chỉ cư trú, số tài khoản ngân hàng).
> - Backend **bắt buộc** xác minh danh tính từ header `Authorization` (`Bearer <citizen-jwt>` do `/auth/zalo` cấp, hoặc `CitizenSession <key>` nếu chính sách M2 cho phép luồng không cần Graph API; không tin bất kỳ `userId` nào client tự gửi trong body).
> - Kiểm tra quyền sở hữu trên từng bản ghi (`ownerKey`).
> - **Không** ghi `values` vào application log thông thường (Quy tắc 13 `AGENTS.md`).

- **`GET /api/v1/eforms/submissions/mine`**
  - Headers: `Authorization` (bắt buộc).
  - Query (tùy chọn): `procedureId`, `field`.
  - Phản hồi: `{ "data": [ SubmissionItem ] }` — chỉ trả phiếu của chính `ownerKey`.
  - Cấu trúc `SubmissionItem`:
    ```json
    {
      "id": "ef-...",
      "submissionCode": "EF-2612-0001",
      "stt": "01",
      "procedureId": "proc-01",
      "procedureCode": "1.001193",
      "procedureName": "Thủ tục đăng ký khai sinh",
      "fieldSlug": "civil",
      "fieldLabel": "Hộ tịch",
      "counterCode": "Q1",
      "formCode": "TK-KS-TT04",
      "formTitle": "TỜ KHAI ĐĂNG KÝ KHAI SINH",
      "legalBasis": "Phụ lục 5 Thông tư 04/2024/TT-BTP",
      "values": { "requesterName": "...", "requesterId": "..." },
      "status": "DRAFT_READY",
      "attachedAppointmentId": null,
      "appointment": null,
      "files": [],
      "createdAt": "2026-12-08T01:00:00.000Z"
    }
    ```

- **`POST /api/v1/eforms/submissions`**
  - Headers: `Authorization` (bắt buộc).
  - Body: `{ "stt": "01", "procedureId": "proc-01", "values": { ... } }`.
  - Trả về `201 Created` kèm `SubmissionItem` **chỉ sau khi đã lưu bền vào database** (Quy tắc 9 `AGENTS.md`).
  - **Quy tắc validate bắt buộc tại Backend** (đồng bộ với `src/features/eforms/schemas.js` & `validation.js`):
    - Chỉ chấp nhận `stt` thuộc danh sách hỗ trợ điền trực tuyến (`01`, `02`, `12`, `23`, `34`, `38`) và đúng bộ key của schema đó (loại bỏ key lạ).
    - Trường bắt buộc không được rỗng; riêng STT `23`, trường `bankInfo` **bắt buộc** khi `paymentMethod === "Qua tài khoản ngân hàng"`.
    - Giới hạn độ dài: trường text tối đa `300` ký tự, `tel` tối đa `25`, `textarea` tối đa `2000`.
    - `citizen-id` (`requesterId`, `maleId`, `femaleId`, `idNumber`, `ownerId`, `investorId`, `applicantId`): đúng **12 chữ số** (`/^\d{12}$/`).
    - Số điện thoại (`type: "tel"`): định dạng Việt Nam hợp lệ bắt đầu bằng `0` hoặc `+84` (`0[35789]\d{8}` hoặc máy bàn `02\d{8,9}`).
    - Ngày sinh (`childDob`, `maleDob`, `femaleDob`, `dob`, `ownerDob`, `applicantDob`): định dạng `DD/MM/YYYY`, là ngày lịch hợp lệ (kể cả năm nhuận) và **không ở tương lai**.
    - Số lao động (`employeesCount`): số nguyên không âm (`/^\d+$/`, tối đa 6 chữ số).
    - Diện tích xây dựng (`buildArea`): có đủ 2 giá trị diện tích dương (tầng 1 và tổng sàn), VD `"90 m² / Tổng sàn 160 m²"`.
    - Các trường `select`: phải nằm trong danh sách `options` hợp lệ của schema.

### 3.3. Tích hợp với module Đặt lịch (`backend/src/queue/`)

> ⚠️ **Lưu ý tương thích quan trọng với Backend hiện hành:**
> 1. **`ValidationPipe` toàn cục (`backend/src/common/validation.pipe.ts`) bật `forbidNonWhitelisted: true`**: Bắt buộc phải thêm `@IsOptional() @IsUUID() eformSubmissionId?: string;` vào `CreateAppointmentDto` (`backend/src/queue/queue.dto.ts`) trước khi bật `VITE_ENABLE_EFORM=true`, nếu không mọi request đặt lịch có đính kèm phiếu sẽ trả `400 Bad Request`.
> 2. **Tất cả ID đều là UUID**: `fieldId`, `procedureId`, `eformSubmissionId` gửi vào `queue` là UUID; `SubmissionItem` nên trả kèm cả `fieldId` (UUID) bên cạnh `fieldSlug`.
> 3. **Đồng bộ danh mục thủ tục & slug lĩnh vực (`backend/prisma/seed.ts`)**: Seed hiện tại mới có **33 thủ tục** (thiếu 8 thủ tục trong bộ 41 TTHC, gồm 3 mẫu điền nhanh `#23` Trợ cấp hưu trí xã hội, `#34` GPXD có thời hạn, `#38` Thành lập hộ kinh doanh) và slug lĩnh vực thứ 4 đang là `sports` (mock eForm đang gọi là `education-sports`). Cần đồng bộ bảng `ProcedureField` & `Procedure` trước khi mở cờ `VITE_ENABLE_EFORM`.
> 4. **Định dạng `contactPhone`**: `CreateAppointmentDto` dùng regex viết liền `/^(\+84|84|0)\d{8,10}$/`; frontend đã tự chuẩn hóa bỏ dấu cách/dấu chấm/gạch ngang trước khi gửi.

- **`GET /api/v1/queue/catalog`**: mỗi phần tử trong `counters[].fields[].procedures[]` trả thêm `stt`, `hasForm`, `pdfCount`, `supportsInteractive`, `shortName`, `counterCode`, `fieldId`, `fieldSlug`, `fieldLabel`, `pdfFiles` để Mini App không phải tra bảng cục bộ.
- **`POST /api/v1/queue/appointments`**:
  - Chấp nhận trường tùy chọn `@IsOptional() @IsUUID() eformSubmissionId?: string` trong `CreateAppointmentDto`.
  - Backend phải kiểm tra trong cùng transaction: phiếu tồn tại, thuộc đúng `citizenId` (từ `CitizenGuard`), có `status === "DRAFT_READY"`, khớp `procedureId` -> cập nhật phiếu sang `ATTACHED` và gán `attachedAppointmentId`.
- **`POST /api/v1/queue/appointments/:id/attach-eform`**:
  - Headers: `Authorization` (bắt buộc — dùng chung `CitizenGuard`).
  - Body: `{ "eformSubmissionId": "<uuid>" }`.
  - Kiểm tra quyền sở hữu cả lịch hẹn lẫn phiếu (`citizenId`), lịch hẹn đang `CONFIRMED`, phiếu đang `DRAFT_READY` và khớp thủ tục; cập nhật transaction rồi trả về bản ghi lịch hẹn kèm `eformSubmission`.
- **`POST /api/v1/queue/appointments/:id/cancel`**: khi hủy lịch hẹn có gắn phiếu, tự động trả phiếu về trạng thái `DRAFT_READY` và `attachedAppointmentId = null`.
- **`GET /api/v1/queue/mine`**: trả thêm `eformStt`, `supportsInteractiveEform`, và `eformSubmission` (có `values` vì đã xác thực chủ sở hữu qua `CitizenGuard`).
- **`GET /api/v1/queue/lookup/:code`** (công khai):
  - **Bảo mật PII:** Không trả `eformSubmission.values` (CCCD, tài khoản ngân hàng) cho truy vấn không có `Authorization` trùng chủ sở hữu — chỉ trả tóm tắt không nhạy cảm (`id`, `submissionCode`, `formTitle`, `status`).

---

## 4. API & Chức năng cho Trang Quản trị (`admin/`)

Theo Quy tắc 8, 11 và 13 trong `AGENTS.md`: mọi nội dung công khai phải qua quy trình duyệt thống nhất, phân quyền theo vai trò cán bộ, và ghi nhật ký `audit` cho các thao tác nhạy cảm.

### 4.1. Quản lý danh mục biểu mẫu eForm (`/admin/eforms`)

| Endpoint | Quyền | Mô tả |
|---|---|---|
| `GET /api/v1/eforms/admin/all` | Cán bộ / Admin | Danh sách toàn bộ biểu mẫu (kể cả `DRAFT`, `PENDING_REVIEW`, `ARCHIVED`), lọc theo lĩnh vực/quầy/trạng thái, có phân trang. |
| `POST /api/v1/eforms/admin` | Cán bộ / Admin | Tạo mới cấu hình biểu mẫu (mặc định trạng thái `DRAFT`). |
| `PATCH /api/v1/eforms/admin/:id` | Cán bộ / Admin | Cập nhật tên, căn cứ pháp lý, tệp PDF đính kèm (chỉ chấp nhận tệp PDF đã tải lên S3/storage hoặc URL HTTPS được duyệt). |
| `POST /api/v1/eforms/admin/:id/submit` | Cán bộ | Gửi duyệt công khai (`DRAFT` -> `PENDING_REVIEW`). |
| `POST /api/v1/eforms/admin/:id/publish` | Lãnh đạo / Admin | Duyệt công khai (`PUBLISHED`) — ghi `audit` log. |
| `POST /api/v1/eforms/admin/:id/archive` | Lãnh đạo / Admin | Ngưng công khai (`ARCHIVED`) — ghi `audit` log. |

### 4.2. Tra cứu phiếu eForm gắn với lịch hẹn tại Quầy tiếp nhận

| Endpoint | Quyền | Mô tả |
|---|---|---|
| `GET /api/v1/queue/admin/appointments` | Cán bộ quầy / Admin | Bổ sung cờ `hasEform`, `eformSubmissionCode` vào danh sách lịch hẹn của quầy. |
| `GET /api/v1/eforms/admin/submissions/:id` | Cán bộ đúng quầy / Admin | Xem chi tiết phiếu đã điền (và xuất/in PDF) để đối chiếu hồ sơ khi công dân tới quầy. **Bắt buộc ghi `audit` log** (`actorId`, `submissionId`, `action: "VIEW_EFORM_PII"`, thời điểm) và không lưu `values` vào log text. |

### 4.3. Gợi ý màn hình mới trong `admin/`

1. **Menu `Kho biểu mẫu eForm` (`/eforms`)**: danh sách 41 TTHC theo 4 quầy (Q1–Q4), quản lý tệp PDF trống/ví dụ, trạng thái duyệt (`Nháp` / `Chờ duyệt` / `Đang công khai` / `Lưu trữ`) tương tự trang `NoticesPage.jsx`.
2. **Tích hợp trong màn hình quản lý Lịch hẹn (`QueuePage` của Admin)**: hiển thị badge `Kèm eForm EF-...` ở từng lượt hẹn và nút **Xem / In phiếu eForm** cho cán bộ quầy phụ trách.

---

## 5. Giới hạn hiện tại & Định hướng mở rộng (Server-side PDF & Schema động)

### 5.1. Giới hạn của bản Mini App hiện tại
- **Phạm vi điền trực tuyến:** Mới hỗ trợ điền trực tuyến và phủ PDF riêng cho **6/41 thủ tục** đại diện 4 quầy (`01`, `02`, `12`, `23`, `34`, `38`); 35 thủ tục còn lại (33 thủ tục có tờ khai + 2 thủ tục Chứng thực không cần đơn) hiện chỉ xem mẫu PDF tham khảo và đặt lịch.
- **Mức độ đầy đủ trường dữ liệu:** Mỗi mẫu trong 6 biểu mẫu trực tuyến hiện thu thập **7–11 trường cốt lõi** (kiểu *bản khai rút gọn để đối chiếu nhanh tại quầy*), chưa bao gồm toàn bộ 25–40 trường pháp lý trên tờ khai giấy gốc (ví dụ dân tộc, quốc tịch, quê quán, thông tin cha/mẹ chi tiết, thành viên góp vốn…). Do đó các dòng chưa có trong schema vẫn để trống trên file PDF xuất ra để bổ sung tại quầy hoặc điền tay sau khi in.

### 5.2. Định hướng chốt phạm vi giữa Backend, Admin và Trung tâm
1. **Hướng A — Khai nhanh rút gọn (phù hợp giai đoạn 1 / M2):**
   - Giữ 6 mẫu rút gọn hiện tại; giao diện Mini App đã hiển thị rõ ghi chú *Bản khai rút gọn* trên màn hình điền form và màn hình xem trước PDF để tránh hiểu nhầm là lỗi bỏ sót dữ liệu.
2. **Hướng B — Xuất tờ khai đầy đủ pháp lý & mở rộng thêm trong 33 thủ tục còn lại:**
   - **Không nên** nhúng thêm template PDF nền và bản đồ tọa độ thủ công cho 33 thủ tục còn lại vào gói Mini App (hiện 6 file PDF nền đã chiếm ~1,15 MB cộng ~1,4 MB `pdf.worker`, dễ vượt giới hạn dung lượng phát hành Zalo Mini App).
   - Nên chuyển việc sinh PDF sang **Backend** (ví dụ `GET /api/v1/eforms/submissions/:id/pdf` sử dụng template PDF AcroForm / DOCX / HTML chuẩn trên server và kiểm tra quyền sở hữu / cán bộ có thẩm quyền kèm audit log).
   - Cho phép **Admin Page** cấu hình schema động (`fields[]`) cho từng thủ tục để Mini App render form nhiều bước từ API mà không cần phát hành lại bản Mini App mỗi khi pháp luật thay đổi biểu mẫu.

