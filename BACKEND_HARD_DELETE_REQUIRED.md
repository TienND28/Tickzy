# ⚠️ BACKEND CẦN THÊM HARD DELETE ENDPOINT CHO USER

## 🔍 Vấn đề hiện tại

**Backend hiện tại:**
- Route `DELETE /api/admin/users/:id` chỉ thực hiện **soft delete** (deactivate)
- Chỉ set `isActive: false`, không xóa user khỏi database
- Frontend gọi API này nhưng user vẫn còn trong DB

**Các service khác đã có hard delete:**
- ✅ Venue: `VenueService.remove()` → `findByIdAndDelete()`
- ✅ Event: `EventService.remove()` → `findByIdAndDelete()`
- ✅ EventType: `EventTypeService.remove()` → `findByIdAndDelete()`
- ✅ Organization: `OrganizationService.delete()` → `findByIdAndDelete()`
- ❌ User: **KHÔNG CÓ** hard delete function

## 📋 Giải pháp - Backend cần thêm

### Option 1: Thêm hard delete endpoint mới (Recommended)
Thêm endpoint mới để phân biệt giữa soft delete và hard delete:

```typescript
// backend/src/services/user.service.ts
export const UserService = {
  // ... existing code ...
  
  async deactivateUser(id: string) {
    return User.findByIdAndUpdate(id, { isActive: false }, { new: true }).select("-password");
  },
  
  // ✅ THÊM FUNCTION NÀY
  async deleteUser(id: string) {
    return User.findByIdAndDelete(id);
  },
};
```

```typescript
// backend/src/controllers/admin/admin.user.controller.ts
export const AdminUserController = {
  // ... existing code ...
  
  async deactivate(req: Request, res: Response) {
    // Soft delete - chỉ set isActive: false
    // ...
  },
  
  // ✅ THÊM CONTROLLER NÀY
  async delete(req: Request, res: Response) {
    try {
      const deleted = await UserService.deleteUser(req.params.id);
      if (!deleted) return res.status(404).json({ success: false, message: "User not found" });

      return res.json({
        success: true,
        message: "User has been permanently deleted",
        data: null,
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: "Cannot delete user", error });
    }
  },
};
```

```typescript
// backend/src/routes/admin/admin.user.route.ts
router.use(protectRoute, requireAdmin);

// /api/admin/users
router.get("/", AdminUserController.getAll);
router.get("/:id", AdminUserController.getById);
router.post("/", AdminUserController.create);
router.put("/:id", AdminUserController.update);
router.delete("/:id", AdminUserController.deactivate); // Soft delete
router.delete("/:id/permanent", AdminUserController.delete); // ✅ THÊM ROUTE NÀY - Hard delete
```

### Option 2: Thay đổi endpoint hiện tại thành hard delete
Thay đổi endpoint `DELETE /api/admin/users/:id` để thực hiện hard delete thay vì soft delete:

```typescript
// backend/src/services/user.service.ts
async deleteUser(id: string) {
  return User.findByIdAndDelete(id);
}

// backend/src/controllers/admin/admin.user.controller.ts
async deactivate(req: Request, res: Response) {
  try {
    const deleted = await UserService.deleteUser(req.params.id); // ✅ Đổi từ deactivateUser sang deleteUser
    if (!deleted) return res.status(404).json({ success: false, message: "User not found" });

    return res.json({
      success: true,
      message: "User has been permanently deleted",
      data: null,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: "Cannot delete user", error });
  }
}
```

## 🎯 Recommendation

**Nên chọn Option 1** vì:
1. Giữ lại soft delete (deactivate) cho trường hợp cần restore user
2. Thêm hard delete riêng cho trường hợp muốn xóa vĩnh viễn
3. Frontend có thể phân biệt giữa "chặn" (soft delete) và "xóa" (hard delete)

## 📝 Frontend sẽ cần cập nhật

Sau khi backend thêm hard delete endpoint, frontend cần:

1. **Thêm function mới trong `adminService.ts`:**
```typescript
/**
 * Xóa vĩnh viễn user (hard delete)
 * DELETE /api/admin/users/:id/permanent
 */
export const deleteUserPermanently = async (userId: string): Promise<void> => {
  try {
    console.log('🗑️ [adminService] Permanently deleting user:', userId);
    const response = await axiosClient.delete(`/api/admin/users/${userId}/permanent`);
    console.log('✅ [adminService] User permanently deleted:', response.data);
  } catch (error: any) {
    // Error handling...
  }
};
```

2. **Cập nhật `UserManagement.tsx`:**
```typescript
const deleteOne = async (id: string) => {
  const user = users.find(u => u.id === id);
  const userName = user?.name || user?.email || 'user này';
  
  // ✅ Xác nhận xóa vĩnh viễn
  if (!window.confirm(
    `⚠️ CẢNH BÁO: Bạn có chắc muốn XÓA VĨNH VIỄN ${userName}?\n\n` +
    `Hành động này không thể hoàn tác. User sẽ bị xóa khỏi database.`
  )) {
    return;
  }
  
  try {
    await adminService.deleteUserPermanently(id); // ✅ Gọi hard delete
    // Reload users...
  } catch (error) {
    // Error handling...
  }
};
```

## 🔄 So sánh với các service khác

### Venue Service
```typescript
// backend/src/services/venue.service.ts
async remove(id: string) {
  return Venue.findByIdAndDelete(id); // ✅ Hard delete
}
```

### Event Service
```typescript
// backend/src/services/event.service.ts
async remove(id: string) {
  return Event.findByIdAndDelete(id); // ✅ Hard delete
}
```

### Organization Service
```typescript
// backend/src/services/organization.service.ts
async delete(id: string) {
  return Organization.findByIdAndDelete(id); // ✅ Hard delete
}
```

### User Service (HIỆN TẠI)
```typescript
// backend/src/services/user.service.ts
async deactivateUser(id: string) {
  return User.findByIdAndUpdate(id, { isActive: false }, { new: true }); // ❌ Chỉ soft delete
}
```

## 📌 Tóm tắt

1. **Vấn đề:** Backend chỉ có soft delete (deactivate), không có hard delete
2. **Giải pháp:** Backend cần thêm hard delete endpoint
3. **Recommendation:** Thêm endpoint mới `/api/admin/users/:id/permanent` để hard delete
4. **Frontend:** Sau khi backend thêm, frontend sẽ cập nhật để sử dụng hard delete endpoint

## ⚠️ Lưu ý

- **Soft delete (deactivate):** User vẫn còn trong DB, chỉ set `isActive: false`
- **Hard delete (permanent):** User bị xóa hoàn toàn khỏi DB, không thể restore
- Nên có cả 2 options: Soft delete cho "chặn tạm thời", Hard delete cho "xóa vĩnh viễn"

