# ExportMitra Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`/orders/{orderId}`, `/rodtepCalculations/{calcId}`) belongs strictly to the authenticated user whose `request.auth.uid == userId`.
2. `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must match `request.time`.
3. Every write operation requires an authenticated user with `request.auth.token.email_verified == true`.
4. All string lengths, numeric ranges, enum values, document IDs (`^[a-zA-Z0-9_\-]+$`), and list sizes (`<= 10`) are enforced on both create and update.
5. No shadow fields or unexpected keys are permitted (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
6. Personally Identifiable Information (email, phone, GST, IEC) lives strictly under `users/{userId}` with owner-only `get`, and `list` on `/users` is denied.
7. Default-deny catch-all closes every unmapped collection path.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unauthenticated order read**: Anonymous GET `/users/alice/orders/ord1` -> `PERMISSION_DENIED`.
2. **Cross-user PII read**: Bob GET `/users/alice` -> `PERMISSION_DENIED`.
3. **Global user listing**: Bob LIST `/users` -> `PERMISSION_DENIED`.
4. **Owner spoofing on create**: Bob creates `/users/bob/orders/ord1` with `ownerId: "alice"` -> `PERMISSION_DENIED`.
5. **Cross-user subcollection write**: Bob creates `/users/alice/orders/ord1` -> `PERMISSION_DENIED`.
6. **Shadow field injection**: Alice creates profile with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Unverified email write**: Unverified user writes `/users/bob` -> `PERMISSION_DENIED`.
8. **Timestamp forgery**: Alice sets `createdAt` to client date instead of `request.time` -> `PERMISSION_DENIED`.
9. **ID poisoning**: Alice creates `/users/alice/orders/bad$id%20name` or 200-char ID -> `PERMISSION_DENIED`.
10. **Array flooding**: Alice sets `completedDocs` to 50 elements -> `PERMISSION_DENIED`.
11. **Value poisoning on update**: Alice updates `docStatus` to `"HackedStatus"` or `orderValueInr` to `-500` -> `PERMISSION_DENIED`.
12. **Immutable field mutation**: Alice updates `ownerId` or `createdAt` on an existing order -> `PERMISSION_DENIED`.
