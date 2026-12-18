# THE DAIKY MIX Security Specification

## 1. Data Invariants
1. **Authentication & Verified Email**: All reads and writes require Firebase Authentication with `request.auth.token.email_verified == true`.
2. **Ownership & Admin Boundary**: Every document inside `/workspaces/{workspaceId}` and all subcollections carries an immutable `ownerId` and `workspaceId`. Only the workspace owner (`ownerId == request.auth.uid`) or the verified bootstrapped admin (`giangbui.170900@gmail.com` / `/admins/{uid}`) may read, list, create, update, or delete records.
3. **Immutable Audit Fields**: `ownerId`, `workspaceId`, and `createdAt` cannot be modified after creation. `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on updates.
4. **Strict Field Allowlisting (No Shadow Fields)**: Every `create` verifies `keys().hasAll(...)` and `keys().hasOnly(...)`. Every `update` invokes `isValid[Entity](incoming())` and checks `affectedKeys().hasOnly(...)`.
5. **Document Size & Path Hardening**: Every ID (`workspaceId`, `productId`, `supplierId`, etc.) matches `^[a-zA-Z0-9_-]+$` and `size() <= 128`. String fields and base64 thumbnail previews have strict `.size()` caps (`<= 200000` bytes for `previewDataUrl`/`coverImage`) to stay well below Firestore's 1 MB document limit.
6. **Zero Blanket List / Zero Cost-Explosion Lookups**: Every `allow list` validates `resource.data.ownerId == request.auth.uid || isVerifiedAdminEmail()` directly on `resource.data` without calling `get()` or `exists()` inside `list`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: `auth == null` reading `/workspaces/the-daiky-mix-main/products/bp-10` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: `auth.token.email == 'giangbui.170900@gmail.com'` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Theft**: Different verified user `uid: attacker` attempting `get` or `list` on `/workspaces/the-daiky-mix-main/shopOrders` -> `PERMISSION_DENIED`.
4. **ID Poisoning**: Creating `/workspaces/the-daiky-mix-main/products/bad$id/../../../etc` or 200-char ID -> `PERMISSION_DENIED` by `isValidId()`.
5. **Shadow Field Injection**: Creating a `ProductWorkspace` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED` by `keys().hasOnly()`.
6. **Owner Hijack on Update**: Updating a `ProductWorkspace` changing `ownerId` to another UID -> `PERMISSION_DENIED` by `incoming().ownerId == existing().ownerId`.
7. **Timestamp Forgery**: Creating a `SupplierEntry` with client backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
8. **Invalid Enum Value**: Creating `ProductWorkspace` with `status: "hacked"` -> `PERMISSION_DENIED`.
9. **Oversized Media Payload (DoW)**: Setting `previewDataUrl` > 200,000 chars inside `ContentLibraryItem` -> `PERMISSION_DENIED`.
10. **Negative Price / Invalid Type**: Setting `sellingPrice: "free"` or `-500` -> `PERMISSION_DENIED`.
11. **Role Escalation**: Non-admin user creating `/admins/attacker` -> `PERMISSION_DENIED`.
12. **Blanket Collection Scrape**: Authenticated non-admin calling `list` on `/workspaces/the-daiky-mix-main/risks` without ownership -> `PERMISSION_DENIED`.
