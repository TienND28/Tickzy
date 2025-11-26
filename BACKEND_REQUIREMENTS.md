# Backend Requirements

## 1. Event Creation - JSON Parsing trong cloudinaryUpload Middleware

**File:** `backend/src/middlewares/cloudinaryUpload.ts`

**Vấn đề:** Khi frontend gửi FormData với nested objects (ticketTypes, organizer, customVenue), các objects này được stringify thành JSON strings. Middleware `cloudinaryUpload` cần parse các JSON strings này thành JavaScript objects trước khi `validateInput` được gọi.

**Giải pháp:** Thêm logic parse JSON cho các fields là JSON strings trong `req.body` sau khi xử lý file uploads.

**Vị trí:** Sau khi xử lý file uploads, trước khi gọi `next()`.

**Code cần thêm:**
```typescript
// Parse JSON strings for nested objects
const jsonFields = ['ticketTypes', 'organizer', 'customVenue'];
for (const field of jsonFields) {
  if (req.body[field] && typeof req.body[field] === 'string') {
    try {
      req.body[field] = JSON.parse(req.body[field]);
    } catch (e) {
      console.error(`Error parsing ${field}:`, e);
    }
  }
}

// Map organizerLogo URL to organizer.logo
if (req.body.organizerLogo && req.body.organizer && typeof req.body.organizer === 'object') {
  req.body.organizer.logo = req.body.organizerLogo;
}
```

---

## 2. Venue Creation - Sửa Field Names trong Validation

**File:** `backend/src/services/venue.service.ts`

**Vấn đề:** Code đang tìm district và ward với tên field sai:
- District model có field `provinceId` (không phải `province`)
- Ward model có field `districtId` (không phải `district`)

**Lỗi hiện tại:**
- Dòng 85-88: Tìm district với `province: provinceId` → SAI
- Dòng 92: Tìm ward với `district: districtId` → SAI

**Giải pháp:** Sửa tên field trong query để khớp với model.

**Code cần sửa:**

**Trong hàm `create` (dòng 77-103):**

**Dòng 85-88 - Sửa từ:**
```typescript
const districtObj = await District.findOne({
  _id: districtId,
  province: provinceId,  // ❌ SAI
});
```

**Thành:**
```typescript
const districtObj = await District.findOne({
  _id: districtId,
  provinceId: provinceId,  // ✅ ĐÚNG
});
```

**Dòng 92 - Sửa từ:**
```typescript
const wardObj = await Ward.findOne({ _id: wardId, district: districtId });  // ❌ SAI
```

**Thành:**
```typescript
const wardObj = await Ward.findOne({ _id: wardId, districtId: districtId });  // ✅ ĐÚNG
```

**Tương tự trong hàm `update` (dòng 105-153):**

Kiểm tra và sửa các query tương tự nếu có:
- Tìm district với `provinceId` thay vì `province`
- Tìm ward với `districtId` thay vì `district`

---

## Tóm tắt

1. **Event Creation:** Cần parse JSON strings trong `cloudinaryUpload.ts` middleware
2. **Venue Creation:** Cần sửa field names trong `venue.service.ts`:
   - `province` → `provinceId` (trong District query)
   - `district` → `districtId` (trong Ward query)
