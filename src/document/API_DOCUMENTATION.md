# BlogAi API Documentation

Tài liệu tổng hợp toàn bộ API hiện có trong hệ thống **BlogAi**, bao gồm request/response mẫu và các quy tắc xác thực.

---

## 1. Tổng quan

| Mục              | Giá trị                                        |
| ---------------- | ---------------------------------------------- |
| Base URL (local) | `http://localhost:31090`                       |
| Content-Type     | `application/json`                             |
| Authentication   | Bearer JWT (access token)                      |
| Swagger UI       | `http://localhost:31090/swagger-ui/index.html` |

**Phân loại API:**

- **Public** (không cần token): `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh-token`, `/api/auth/logout`, `/api/posts/**`
- **Authenticated** (cần Bearer token): `/api/auth/me`, `/api/auth/change-password`, `/api/auth/me/avatar`, `/api/author/posts/**`
- **Admin** (cần role `admin`): `/api/admin/**`
- **Management** (cần role `editor` hoặc `admin`): `/api/management/**`

---

## 2. Cấu trúc Response chung

### 2.1 Success Response — `ServiceResult<T>`

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {}
}
```

Trường `data` thay đổi theo từng API. Khi API không trả về data (xóa, đổi mật khẩu…), `data` sẽ là `null`.

### 2.2 Error Response — `ErrorResponse`

```json
{
  "resultCode": "409",
  "resultDescription": "Conflict",
  "status": 409,
  "error": "Conflict",
  "message": "Username 'admin' đã tồn tại",
  "path": "/api/auth/register",
  "timestamp": "2026-04-05T09:30:00",
  "errors": {
    "email": "Email không hợp lệ"
  }
}
```

> `errors` chỉ xuất hiện khi lỗi validation (`422`).

---

## 3. Mã lỗi (ResultCode)

| Code  | HTTP Status | Mô tả                                                 |
| ----- | ----------- | ----------------------------------------------------- |
| `000` | 200/201     | Thành công                                            |
| `400` | 400         | Bad request                                           |
| `401` | 401         | Unauthorized – chưa đăng nhập hoặc token không hợp lệ |
| `403` | 403         | Forbidden – không đủ quyền                            |
| `404` | 404         | Không tìm thấy tài nguyên                             |
| `409` | 409         | Conflict – dữ liệu trùng (username, email, tên role…) |
| `422` | 422         | Validation failed                                     |
| `500` | 500         | Lỗi hệ thống                                          |

---

## 4. Auth APIs — `/api/auth`

### 4.1 Đăng ký tài khoản

|            |                      |
| ---------- | -------------------- |
| **Method** | `POST`               |
| **URL**    | `/api/auth/register` |
| **Auth**   | Không cần            |

**Request Body:**

```json
{
  "username": "hoangnl",
  "email": "hoangnl@example.com",
  "password": "Admin@123456"
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `username` | NotBlank, 3–50 ký tự |
| `email` | NotBlank, đúng format email, ≤ 100 ký tự |
| `password` | NotBlank, 8–100 ký tự |

**Response `201`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "hoangnl",
    "email": "hoangnl@example.com"
  }
}
```

**Error format cần xử lý ở frontend:**

- Conflict username/email (`409`):

```json
{
  "resultCode": "409",
  "resultDescription": "Conflict",
  "status": 409,
  "error": "Conflict",
  "message": "Username 'hoangnl' đã tồn tại",
  "path": "/api/auth/register"
}
```

- Validation field (`400`, `resultCode=422`):

```json
{
  "resultCode": "422",
  "resultDescription": "Validation failed",
  "status": 400,
  "error": "Validation Failed",
  "message": "Dữ liệu đầu vào không hợp lệ",
  "path": "/api/auth/register",
  "errors": {
    "username": "Username phải từ 3 đến 50 ký tự",
    "email": "Email không hợp lệ",
    "password": "Password phải từ 8 đến 100 ký tự"
  }
}
```

### 4.1.1 Kiểm tra khả dụng username/email trước khi đăng ký

|            |                                   |
| ---------- | --------------------------------- |
| **Method** | `GET`                             |
| **URL**    | `/api/auth/register/availability` |
| **Auth**   | Không cần                         |

**Query params:**

- `username` (optional)
- `email` (optional)
- Cần truyền ít nhất 1 trong 2 field.

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "usernameAvailable": true,
    "emailAvailable": false
  }
}
```

**Response `400` khi thiếu cả username/email:**

```json
{
  "resultCode": "400",
  "resultDescription": "Bad request",
  "status": 400,
  "error": "Bad Request",
  "message": "Cần truyền username hoặc email để kiểm tra",
  "path": "/api/auth/register/availability"
}
```

---

### 4.2 Đăng nhập

|            |                   |
| ---------- | ----------------- |
| **Method** | `POST`            |
| **URL**    | `/api/auth/login` |
| **Auth**   | Không cần         |

> Trường `username` có thể nhận username **hoặc** email.

**Request Body:**

```json
{
  "username": "admin@blogai.com",
  "password": "Admin@123456"
}
```

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "tokenType": "Bearer",
    "accessToken": "<jwt_access_token>",
    "accessTokenExpiresInMs": 3600000,
    "refreshToken": "<refresh_token_uuid>",
    "refreshTokenExpiresInMs": 604800000
  }
}
```

---

### 4.3 Làm mới Access Token

|            |                           |
| ---------- | ------------------------- |
| **Method** | `POST`                    |
| **URL**    | `/api/auth/refresh-token` |
| **Auth**   | Không cần                 |

**Request Body:**

```json
{
  "refreshToken": "<refresh_token_uuid>"
}
```

**Response `200`:** _(giống 4.2)_

---

### 4.4 Lấy thông tin user hiện tại

|            |                |
| ---------- | -------------- |
| **Method** | `GET`          |
| **URL**    | `/api/auth/me` |
| **Auth**   | Bearer token   |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "admin",
    "email": "admin@blogai.com",
    "avatarUrl": null,
    "bio": null,
    "emailVerified": true,
    "createdAt": "2026-04-05T09:00:00",
    "roles": ["admin"]
  }
}
```

---

### 4.5 Cập nhật thông tin cá nhân

|            |                |
| ---------- | -------------- |
| **Method** | `PUT`          |
| **URL**    | `/api/auth/me` |
| **Auth**   | Bearer token   |

**Request Body:**

```json
{
  "username": "hoangnl",
  "email": "hoangnl_new@example.com",
  "avatarUrl": "https://example.com/avatar.png",
  "bio": "Backend developer"
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `username` | NotBlank, 3–50 ký tự |
| `email` | NotBlank, đúng format email, ≤ 100 ký tự |
| `avatarUrl` | Optional |
| `bio` | Optional |

> ⚠️ API này **không** cho phép user tự sửa `roles`, `permissions`, `emailVerified`, `password`.  
> Nếu user đổi `email`, hệ thống sẽ đặt `emailVerified = false`.

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "hoangnl",
    "email": "hoangnl_new@example.com",
    "avatarUrl": "https://example.com/avatar.png",
    "bio": "Backend developer",
    "emailVerified": false,
    "createdAt": "2026-04-05T09:00:00",
    "roles": ["user"]
  }
}
```

---

### 4.6 Đổi mật khẩu

|            |                             |
| ---------- | --------------------------- |
| **Method** | `PUT`                       |
| **URL**    | `/api/auth/change-password` |
| **Auth**   | Bearer token                |

**Request Body:**

```json
{
  "currentPassword": "Admin@123456",
  "newPassword": "NewPassword@123",
  "confirmNewPassword": "NewPassword@123"
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `currentPassword` | NotBlank |
| `newPassword` | NotBlank, 8–100 ký tự |
| `confirmNewPassword` | NotBlank, phải trùng với `newPassword` |

> Sau khi đổi mật khẩu, tất cả refresh token cũ sẽ bị thu hồi.

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": null
}
```

---

### 4.7 Đăng xuất

|            |                    |
| ---------- | ------------------ |
| **Method** | `POST`             |
| **URL**    | `/api/auth/logout` |
| **Auth**   | Không bắt buộc     |

**Request Body:**

```json
{
  "refreshToken": "<refresh_token_uuid>"
}
```

> Access token đã cấp vẫn còn hiệu lực cho đến khi hết hạn tự nhiên.

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": null
}
```

---

### 4.8 Upload Avatar

|                  |                       |
| ---------------- | --------------------- |
| **Method**       | `POST`                |
| **URL**          | `/api/auth/me/avatar` |
| **Auth**         | Bearer token          |
| **Content-Type** | `multipart/form-data` |

**Form-data:**
| Key | Type | Required | Mô tả |
|-----|------|----------|-------|
| `file` | file | ✅ | Ảnh avatar (jpg, jpeg, png, webp, gif) |

> Kích thước tối đa: `5MB`  
> File có thể truy cập qua `/uploads/avatars/<filename>`

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "admin",
    "email": "admin@blogai.com",
    "avatarUrl": "/uploads/avatars/550e8400_avatar.png",
    "bio": null,
    "emailVerified": true,
    "createdAt": "2026-04-05T09:00:00",
    "roles": ["admin"]
  }
}
```

---

## 5. Author — Bài viết (`/api/author/posts`)

> Tất cả API mục này yêu cầu Bearer token và role `author` hoặc `admin`.

### 5.1 Viết bài mới

|            |                                         |
| ---------- | --------------------------------------- |
| **Method** | `POST`                                  |
| **URL**    | `/api/author/posts`                     |
| **Auth**   | Bearer token (role: `author` / `admin`) |

**Request Body:**

```json
{
  "title": "Hướng dẫn Spring Security JWT",
  "content": "Nội dung bài viết chi tiết...",
  "categoryId": 1,
  "tagIds": [1, 2, 3],
  "submittedTagNames": ["spring-boot", "jwt"],
  "thumbnailUrl": "https://example.com/thumb.jpg",
  "saveDraft": false
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `title` | NotBlank, ≤ 500 ký tự |
| `content` | NotBlank |
| `categoryId` | NotNull |
| `tagIds` | Optional – nếu truyền, tất cả tag phải tồn tại |
| `submittedTagNames` | Optional – tối đa 20 tag, mỗi tag ≤ 100 ký tự |
| `thumbnailUrl` | Optional |
| `saveDraft` | `false` = gửi duyệt (`pending`), `true` = lưu nháp (`draft`) |

**Luồng xử lý (`saveDraft = false`):**

1. Kiểm tra role author/admin và validate category/tag.
2. AI phân tích nội dung (sentiment, duplicate score, summary).
3. INSERT `posts` với `status = pending`.
4. INSERT `post_tags` & `ai_analysis`.
5. INSERT `activity_logs` với `action = create_post`.

**Luồng phụ:**

- `duplicate_score > 80%` → trả về `duplicateWarning = true` + thông điệp cảnh báo.
- `saveDraft = true` → bỏ qua AI analysis, INSERT `posts` với `status = draft`.

**Response `201`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": "post-uuid-001",
    "title": "Hướng dẫn Spring Security JWT",
    "categoryId": 1,
    "tagIds": [1, 2, 3],
    "hasPendingTags": true,
    "pendingTagCount": 2,
    "thumbnailUrl": "https://example.com/thumb.jpg",
    "status": "pending",
    "sentimentScore": 0.33,
    "duplicateScore": 12.5,
    "aiSummary": "Bài viết hướng dẫn cấu hình Spring Security với JWT...",
    "duplicateWarning": false,
    "duplicateWarningMessage": null,
    "createdAt": "2026-04-05T13:00:00"
  }
}
```

**PostStatus enum:** `draft` | `pending` | `under_review` | `approved` | `rejected` | `deleted`

---

### 5.2 Sửa bài viết của mình

|            |                                         |
| ---------- | --------------------------------------- |
| **Method** | `PUT`                                   |
| **URL**    | `/api/author/posts/{postId}`            |
| **Auth**   | Bearer token (role: `author` / `admin`) |

**Path Variable:** `postId` — UUID của bài viết

**Request Body:**

```json
{
  "title": "Spring Security JWT – Bản cập nhật",
  "content": "Nội dung đã được chỉnh sửa...",
  "categoryId": 1,
  "tagIds": [1, 4],
  "submittedTagNames": ["security"],
  "thumbnailUrl": "https://example.com/thumb-new.jpg"
}
```

> Điều kiện: bài viết phải thuộc về user đang đăng nhập (`posts.author_id = current_user.id`).  
> Mặc định sau khi sửa: `status = pending`.  
> Nếu bài đang `under_review` → backend cập nhật và chuyển `status = draft`.

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": "post-uuid-001",
    "title": "Spring Security JWT – Bản cập nhật",
    "categoryId": 1,
    "tagIds": [1, 4],
    "hasPendingTags": false,
    "pendingTagCount": 0,
    "thumbnailUrl": "https://example.com/thumb-new.jpg",
    "status": "pending",
    "sentimentScore": 0.12,
    "duplicateScore": 8.3,
    "aiSummary": "Nội dung tóm tắt...",
    "duplicateWarning": false,
    "duplicateWarningMessage": null,
    "createdAt": "2026-04-05T13:00:00"
  }
}
```

---

### 5.3 Xóa bài viết của mình (soft delete)

|            |                                         |
| ---------- | --------------------------------------- |
| **Method** | `DELETE`                                |
| **URL**    | `/api/author/posts/{postId}`            |
| **Auth**   | Bearer token (role: `author` / `admin`) |

> Xóa mềm: cập nhật `status = deleted` trong DB.

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": null
}
```

---

## 6. Public — Bài viết (`/api/posts`)

> Tất cả API mục này là **public** — không cần token. Chỉ trả về bài viết có `status = approved`.

### 6.1 Lấy danh sách tất cả bài viết đã duyệt (không phân trang)

|            |              |
| ---------- | ------------ |
| **Method** | `GET`        |
| **URL**    | `/api/posts` |
| **Auth**   | Không cần    |

**Query Parameters:**
| Param | Type | Default | Mô tả |
|-------|------|---------|-------|
| `categoryId` | Integer | — | Lọc theo danh mục |
| `sortBy` | String | `published_at` | Field sắp xếp: `published_at`, `views`, `title` |
| `sortDir` | String | `desc` | `asc` hoặc `desc` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": [
    {
      "id": "post-uuid-001",
      "title": "Hướng dẫn Spring Security JWT",
      "thumbnailUrl": "https://example.com/thumb.jpg",
      "publishedAt": "2026-04-05T10:00:00",
      "viewCount": 120,
      "username": "hoangnl",
      "categoryName": "Công nghệ"
    }
  ]
}
```

---

### 6.2 Xem chi tiết bài viết đã duyệt

|            |                       |
| ---------- | --------------------- |
| **Method** | `GET`                 |
| **URL**    | `/api/posts/{postId}` |
| **Auth**   | Không cần             |

**Path Variable:** `postId` — UUID của bài viết

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": "post-uuid-001",
    "title": "Hướng dẫn Spring Security JWT",
    "content": "Nội dung đầy đủ của bài viết...",
    "summary": "Tóm tắt ngắn gọn",
    "aiSummary": "AI tóm tắt nội dung bài viết...",
    "thumbnailUrl": "https://example.com/thumb.jpg",
    "viewCount": 125,
    "shareCount": 10,
    "publishedAt": "2026-04-05T10:00:00",
    "createdAt": "2026-04-05T09:50:00",
    "updatedAt": "2026-04-05T10:00:00",
    "author": {
      "id": "user-uuid",
      "username": "hoangnl",
      "avatarUrl": "/uploads/avatars/hoangnl.png"
    },
    "category": {
      "id": 1,
      "name": "Công nghệ",
      "slug": "cong-nghe"
    },
    "tags": [
      { "id": 1, "name": "Spring Boot", "slug": "spring-boot" },
      { "id": 2, "name": "JWT", "slug": "jwt" }
    ]
  }
}
```

---

### 6.3 Lấy danh sách bài viết (limit only)

|            |                   |
| ---------- | ----------------- |
| **Method** | `GET`             |
| **URL**    | `/api/posts/list` |
| **Auth**   | Không cần         |

**Query Parameters:**
| Param | Type | Default | Mô tả |
|-------|------|---------|-------|
| `categoryId` | Integer | — | Lọc theo danh mục |
| `limit` | Integer | `20` | Số bài tối đa |
| `sortBy` | String | `published_at` | Field sắp xếp |
| `sortDir` | String | `desc` | `asc` hoặc `desc` |

**Response `200`:** _(giống 6.1 — mảng `PostListItemResponse`)_

---

### 6.4 Lấy danh sách bài viết (phân trang offset)

|            |                   |
| ---------- | ----------------- |
| **Method** | `GET`             |
| **URL**    | `/api/posts/page` |
| **Auth**   | Không cần         |

**Query Parameters:**
| Param | Type | Default | Mô tả |
|-------|------|---------|-------|
| `categoryId` | Integer | — | Lọc theo danh mục |
| `pageNumber` | Integer | `1` | Số trang (bắt đầu từ 1) |
| `pageSize` | Integer | `10` | Số bài viết trên 1 trang |
| `sortBy` | String | `published_at` | Field sắp xếp |
| `sortDir` | String | `desc` | `asc` hoặc `desc` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "content": [
      {
        "id": "post-uuid-001",
        "title": "Hướng dẫn Spring Security JWT",
        "thumbnailUrl": "https://example.com/thumb.jpg",
        "publishedAt": "2026-04-05T10:00:00",
        "viewCount": 120,
        "username": "hoangnl",
        "categoryName": "Công nghệ"
      }
    ],
    "pageNumber": 1,
    "pageSize": 10,
    "totalElements": 45,
    "totalPages": 5,
    "hasNext": true,
    "hasPrevious": false
  }
}
```

---

## 7. Admin — User Management (`/api/admin/users`)

> Tất cả API mục này yêu cầu Bearer token và role `admin`.

### 7.1 Lấy danh sách tất cả users

| Method | URL                |
| ------ | ------------------ |
| `GET`  | `/api/admin/users` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": [
    {
      "id": "uuid",
      "username": "admin",
      "email": "admin@blogai.com",
      "avatarUrl": null,
      "bio": null,
      "emailVerified": true,
      "createdAt": "2026-04-05T09:00:00",
      "roles": ["admin"]
    }
  ]
}
```

---

### 7.2 Lấy user theo ID

| Method | URL                     |
| ------ | ----------------------- |
| `GET`  | `/api/admin/users/{id}` |

**Response `200`:** _(giống 7.1 nhưng `data` là object đơn)_

---

### 7.3 Cập nhật user

| Method | URL                     |
| ------ | ----------------------- |
| `PUT`  | `/api/admin/users/{id}` |

**Request Body:**

```json
{
  "username": "new_username",
  "email": "new_email@example.com",
  "avatarUrl": "https://example.com/avatar.png",
  "bio": "About me",
  "emailVerified": true
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `username` | NotBlank, 3–50 ký tự |
| `email` | NotBlank, đúng format email, ≤ 100 ký tự |
| `avatarUrl` | Optional |
| `bio` | Optional |
| `emailVerified` | Boolean |

**Response `200`:** _(UserResponse)_

---

### 7.4 Xóa user

| Method   | URL                     |
| -------- | ----------------------- |
| `DELETE` | `/api/admin/users/{id}` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": null
}
```

---

### 7.5 Gán role cho user

| Method | URL                                        |
| ------ | ------------------------------------------ |
| `POST` | `/api/admin/users/{userId}/roles/{roleId}` |

**Response `200`:** _(UserResponse với danh sách roles đã cập nhật)_

---

### 7.6 Gỡ role khỏi user

| Method   | URL                                        |
| -------- | ------------------------------------------ |
| `DELETE` | `/api/admin/users/{userId}/roles/{roleId}` |

**Response `200`:** _(UserResponse với danh sách roles đã cập nhật)_

---

## 8. Admin — Role Management (`/api/admin/roles`)

> Tất cả API mục này yêu cầu Bearer token và role `admin`.

### 8.1 Lấy danh sách roles

| Method | URL                |
| ------ | ------------------ |
| `GET`  | `/api/admin/roles` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": [
    {
      "id": 1,
      "name": "admin",
      "description": "Quản trị viên hệ thống",
      "createdAt": "2026-04-05T09:00:00",
      "permissions": ["USER_CREATE", "USER_READ", "USER_UPDATE", "USER_DELETE"]
    }
  ]
}
```

---

### 8.2 Lấy role theo ID

| Method | URL                     |
| ------ | ----------------------- |
| `GET`  | `/api/admin/roles/{id}` |

---

### 8.3 Tạo role mới

| Method | URL                |
| ------ | ------------------ |
| `POST` | `/api/admin/roles` |

**Request Body:**

```json
{
  "name": "editor",
  "description": "Biên tập viên"
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `name` | NotBlank, ≤ 50 ký tự |
| `description` | Optional |

**Response `201`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": 3,
    "name": "editor",
    "description": "Biên tập viên",
    "createdAt": "2026-04-05T09:30:00",
    "permissions": []
  }
}
```

---

### 8.4 Cập nhật role

| Method | URL                     |
| ------ | ----------------------- |
| `PUT`  | `/api/admin/roles/{id}` |

**Request Body:** _(giống 8.3)_

---

### 8.5 Xóa role

| Method   | URL                     |
| -------- | ----------------------- |
| `DELETE` | `/api/admin/roles/{id}` |

---

### 8.6 Gán permission cho role

| Method | URL                                                    |
| ------ | ------------------------------------------------------ |
| `POST` | `/api/admin/roles/{roleId}/permissions/{permissionId}` |

**Response `200`:** _(RoleResponse với danh sách permissions đã cập nhật)_

---

### 8.7 Gỡ permission khỏi role

| Method   | URL                                                    |
| -------- | ------------------------------------------------------ |
| `DELETE` | `/api/admin/roles/{roleId}/permissions/{permissionId}` |

---

## 9. Admin — Permission Management (`/api/admin/permissions`)

> Tất cả API mục này yêu cầu Bearer token và role `admin`.

### 9.1 Lấy danh sách permissions

| Method | URL                      |
| ------ | ------------------------ |
| `GET`  | `/api/admin/permissions` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": [
    {
      "id": 1,
      "name": "USER_CREATE",
      "description": "Tạo người dùng",
      "createdAt": "2026-04-05T09:00:00"
    }
  ]
}
```

---

### 9.2 Lấy permission theo ID

| Method | URL                           |
| ------ | ----------------------------- |
| `GET`  | `/api/admin/permissions/{id}` |

---

### 9.3 Tạo permission mới

| Method | URL                      |
| ------ | ------------------------ |
| `POST` | `/api/admin/permissions` |

**Request Body:**

```json
{
  "name": "POST_APPROVE",
  "description": "Duyệt bài viết"
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `name` | NotBlank, ≤ 100 ký tự |
| `description` | Optional |

**Response `201`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": 5,
    "name": "POST_APPROVE",
    "description": "Duyệt bài viết",
    "createdAt": "2026-04-05T09:30:00"
  }
}
```

---

### 9.4 Cập nhật permission

| Method | URL                           |
| ------ | ----------------------------- |
| `PUT`  | `/api/admin/permissions/{id}` |

**Request Body:** _(giống 9.3)_

---

### 9.5 Xóa permission

| Method   | URL                           |
| -------- | ----------------------------- |
| `DELETE` | `/api/admin/permissions/{id}` |

---

## 10. Admin — Tag Moderation (`/api/admin/tags`)

> Tất cả API mục này yêu cầu Bearer token và role `admin`.

### 10.1 Lấy danh sách tag đang chờ duyệt

| Method | URL                       |
| ------ | ------------------------- |
| `GET`  | `/api/admin/tags/pending` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": [
    {
      "id": 10,
      "name": "microservices",
      "normalizedName": "microservices",
      "slug": "microservices",
      "status": "PENDING",
      "createdByUsername": "hoangnl",
      "reviewedByUsername": null,
      "reviewNote": null,
      "usageCount": 0,
      "createdAt": "2026-04-05T10:00:00",
      "reviewedAt": null
    }
  ]
}
```

**TagStatus enum:** `ACTIVE` | `PENDING` | `REJECTED`

---

### 10.2 Duyệt tag

| Method | URL                               |
| ------ | --------------------------------- |
| `POST` | `/api/admin/tags/{tagId}/approve` |

**Request Body:**

```json
{
  "reviewNote": "Tag hợp lệ, đã được duyệt"
}
```

> `reviewNote` là optional (≤ 255 ký tự).

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": 10,
    "name": "microservices",
    "normalizedName": "microservices",
    "slug": "microservices",
    "status": "ACTIVE",
    "createdByUsername": "hoangnl",
    "reviewedByUsername": "admin",
    "reviewNote": "Tag hợp lệ, đã được duyệt",
    "usageCount": 0,
    "createdAt": "2026-04-05T10:00:00",
    "reviewedAt": "2026-04-05T11:00:00"
  }
}
```

---

### 10.3 Từ chối tag

| Method | URL                              |
| ------ | -------------------------------- |
| `POST` | `/api/admin/tags/{tagId}/reject` |

**Request Body:**

```json
{
  "reason": "Tag không phù hợp với nội dung của hệ thống"
}
```

> `reason` là bắt buộc (NotBlank, ≤ 255 ký tự).

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": 10,
    "name": "spamtag",
    "normalizedName": "spamtag",
    "slug": "spamtag",
    "status": "REJECTED",
    "createdByUsername": "hoangnl",
    "reviewedByUsername": "admin",
    "reviewNote": "Tag không phù hợp với nội dung của hệ thống",
    "usageCount": 0,
    "createdAt": "2026-04-05T10:00:00",
    "reviewedAt": "2026-04-05T11:05:00"
  }
}
```

---

## 11. Management — Category (`/api/management/categories`)

> Yêu cầu Bearer token và role `editor` hoặc `admin`.

### 11.1 Lấy danh sách categories

| Method | URL                          |
| ------ | ---------------------------- |
| `GET`  | `/api/management/categories` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": [
    {
      "id": 1,
      "name": "Công nghệ",
      "slug": "cong-nghe",
      "description": "Bài viết về công nghệ",
      "createdAt": "2026-04-05T09:00:00"
    }
  ]
}
```

---

### 11.2 Tạo category mới

| Method | URL                          |
| ------ | ---------------------------- |
| `POST` | `/api/management/categories` |

**Request Body:**

```json
{
  "name": "Lập trình",
  "description": "Bài viết về lập trình"
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `name` | NotBlank, ≤ 200 ký tự |
| `description` | Optional, ≤ 1000 ký tự |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": 2,
    "name": "Lập trình",
    "slug": "lap-trinh",
    "description": "Bài viết về lập trình",
    "createdAt": "2026-04-05T09:30:00"
  }
}
```

---

### 11.3 Cập nhật category

| Method | URL                                       |
| ------ | ----------------------------------------- |
| `PUT`  | `/api/management/categories/{categoryId}` |

**Request Body:** _(giống 11.2)_

---

### 11.4 Xóa category

| Method   | URL                                       |
| -------- | ----------------------------------------- |
| `DELETE` | `/api/management/categories/{categoryId}` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": null
}
```

---

## 12. Management — Tag (`/api/management/tags`)

> Yêu cầu Bearer token và role `editor` hoặc `admin`.

### 12.1 Lấy danh sách tags

| Method | URL                    |
| ------ | ---------------------- |
| `GET`  | `/api/management/tags` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": [
    {
      "id": 1,
      "name": "Spring Boot",
      "normalizedName": "spring boot",
      "slug": "spring-boot",
      "status": "ACTIVE",
      "usageCount": 15,
      "createdAt": "2026-04-05T09:00:00"
    }
  ]
}
```

---

### 12.2 Tạo tag mới

| Method | URL                    |
| ------ | ---------------------- |
| `POST` | `/api/management/tags` |

**Request Body:**

```json
{
  "name": "Docker"
}
```

**Validation:**
| Field | Rule |
|-------|------|
| `name` | NotBlank, ≤ 100 ký tự |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": {
    "id": 5,
    "name": "Docker",
    "normalizedName": "docker",
    "slug": "docker",
    "status": "ACTIVE",
    "usageCount": 0,
    "createdAt": "2026-04-05T09:30:00"
  }
}
```

---

### 12.3 Cập nhật tag

| Method | URL                            |
| ------ | ------------------------------ |
| `PUT`  | `/api/management/tags/{tagId}` |

**Request Body:** _(giống 12.2)_

---

### 12.4 Xóa tag

| Method   | URL                            |
| -------- | ------------------------------ |
| `DELETE` | `/api/management/tags/{tagId}` |

**Response `200`:**

```json
{
  "success": true,
  "code": "000",
  "message": "Success",
  "data": null
}
```

---

## 13. Bearer Token Guide

1. Gọi `POST /api/auth/login` để lấy `accessToken` và `refreshToken`.
2. Gửi `accessToken` trong header của mọi request cần xác thực:
   ```
   Authorization: Bearer <access_token>
   ```
3. Khi access token hết hạn (mặc định 1 giờ), gọi `POST /api/auth/refresh-token` với `refreshToken` để cấp token mới.
4. Gọi `POST /api/auth/logout` khi muốn hủy refresh token.

---

## 14. Bảng tóm tắt tất cả Endpoints

| #   | Method | Endpoint                                               | Auth            | Mô tả                           |
| --- | ------ | ------------------------------------------------------ | --------------- | ------------------------------- |
| 1   | POST   | `/api/auth/register`                                   | Public          | Đăng ký tài khoản               |
| 2   | POST   | `/api/auth/login`                                      | Public          | Đăng nhập                       |
| 3   | POST   | `/api/auth/refresh-token`                              | Public          | Làm mới access token            |
| 4   | GET    | `/api/auth/me`                                         | 🔐 Token        | Lấy thông tin user hiện tại     |
| 5   | PUT    | `/api/auth/me`                                         | 🔐 Token        | Cập nhật thông tin cá nhân      |
| 6   | PUT    | `/api/auth/change-password`                            | 🔐 Token        | Đổi mật khẩu                    |
| 7   | POST   | `/api/auth/logout`                                     | Public          | Đăng xuất                       |
| 8   | POST   | `/api/auth/me/avatar`                                  | 🔐 Token        | Upload avatar                   |
| 9   | POST   | `/api/author/posts`                                    | 🔐 author/admin | Viết bài mới                    |
| 10  | PUT    | `/api/author/posts/{postId}`                           | 🔐 author/admin | Sửa bài viết                    |
| 11  | DELETE | `/api/author/posts/{postId}`                           | 🔐 author/admin | Xóa bài viết                    |
| 12  | GET    | `/api/posts`                                           | Public          | Danh sách bài viết (tất cả)     |
| 13  | GET    | `/api/posts/{postId}`                                  | Public          | Chi tiết bài viết               |
| 14  | GET    | `/api/posts/list`                                      | Public          | Danh sách bài viết (limit)      |
| 15  | GET    | `/api/posts/page`                                      | Public          | Danh sách bài viết (phân trang) |
| 16  | GET    | `/api/admin/users`                                     | 🔐 admin        | Danh sách users                 |
| 17  | GET    | `/api/admin/users/{id}`                                | 🔐 admin        | Chi tiết user                   |
| 18  | PUT    | `/api/admin/users/{id}`                                | 🔐 admin        | Cập nhật user                   |
| 19  | DELETE | `/api/admin/users/{id}`                                | 🔐 admin        | Xóa user                        |
| 20  | POST   | `/api/admin/users/{userId}/roles/{roleId}`             | 🔐 admin        | Gán role cho user               |
| 21  | DELETE | `/api/admin/users/{userId}/roles/{roleId}`             | 🔐 admin        | Gỡ role khỏi user               |
| 22  | GET    | `/api/admin/roles`                                     | 🔐 admin        | Danh sách roles                 |
| 23  | GET    | `/api/admin/roles/{id}`                                | 🔐 admin        | Chi tiết role                   |
| 24  | POST   | `/api/admin/roles`                                     | 🔐 admin        | Tạo role                        |
| 25  | PUT    | `/api/admin/roles/{id}`                                | 🔐 admin        | Cập nhật role                   |
| 26  | DELETE | `/api/admin/roles/{id}`                                | 🔐 admin        | Xóa role                        |
| 27  | POST   | `/api/admin/roles/{roleId}/permissions/{permissionId}` | 🔐 admin        | Gán permission cho role         |
| 28  | DELETE | `/api/admin/roles/{roleId}/permissions/{permissionId}` | 🔐 admin        | Gỡ permission khỏi role         |
| 29  | GET    | `/api/admin/permissions`                               | 🔐 admin        | Danh sách permissions           |
| 30  | GET    | `/api/admin/permissions/{id}`                          | 🔐 admin        | Chi tiết permission             |
| 31  | POST   | `/api/admin/permissions`                               | 🔐 admin        | Tạo permission                  |
| 32  | PUT    | `/api/admin/permissions/{id}`                          | 🔐 admin        | Cập nhật permission             |
| 33  | DELETE | `/api/admin/permissions/{id}`                          | 🔐 admin        | Xóa permission                  |
| 34  | GET    | `/api/admin/tags/pending`                              | 🔐 admin        | Tag chờ duyệt                   |
| 35  | POST   | `/api/admin/tags/{tagId}/approve`                      | 🔐 admin        | Duyệt tag                       |
| 36  | POST   | `/api/admin/tags/{tagId}/reject`                       | 🔐 admin        | Từ chối tag                     |
| 37  | GET    | `/api/management/categories`                           | 🔐 editor/admin | Danh sách categories            |
| 38  | POST   | `/api/management/categories`                           | 🔐 editor/admin | Tạo category                    |
| 39  | PUT    | `/api/management/categories/{categoryId}`              | 🔐 editor/admin | Cập nhật category               |
| 40  | DELETE | `/api/management/categories/{categoryId}`              | 🔐 editor/admin | Xóa category                    |
| 41  | GET    | `/api/management/tags`                                 | 🔐 editor/admin | Danh sách tags                  |
| 42  | POST   | `/api/management/tags`                                 | 🔐 editor/admin | Tạo tag                         |
| 43  | PUT    | `/api/management/tags/{tagId}`                         | 🔐 editor/admin | Cập nhật tag                    |
| 44  | DELETE | `/api/management/tags/{tagId}`                         | 🔐 editor/admin | Xóa tag                         |
