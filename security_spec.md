# Firestore Security Specification with Dirty Dozen Payloads

## 1. Data Invariants

1.  **User Isolation**: Users may only read or write documents situated under their own namespace (`/users/{userId}`). No user can ever read, update, or create info belonging to `/users/{otherUserId}`.
2.  **Valid Indentifiers**: All generated keys (`classId`, `studentId`, `invoiceId`) must match standard word structures (`^[a-zA-Z0-9_\-]+$`) and adhere to tight size bounds of at most 128 characters.
3.  **Timestamp or Date Consistency**: ISO strings representing invoice dates must be non-empty and well-formatted.
4.  **No Ghost Fields**: Documents must enforce strict schema constraints. Ghost fields or unlisted fields must be blocked from creation.

---

## 2. The "Dirty Dozen" Payloads

Here are twelve custom payloads attempting to bypass constraints:

1.  **Read Leak Check**: Attempting to read another user's profile (`/users/victimUserId/profile/org`) as `attackerUserId`.
2.  **Write Leak Check**: Attempting to update another user's classes list (`/users/victimUserId/classes/cls-1`) as `attackerUserId`.
3.  **Cross-Id Spoofing**: Attempting to write a student record inside `/users/userA/students/std-1` with `userId` mismatch.
4.  **Long-Id Attack**: Attempting to insert a document with a 2MB identifier containing trailing attack spaces.
5.  **Ghost Field Profiling**: Attempting to define an unauthorized field `isAdmin: true` in `/users/{userId}/profile/org`.
6.  **Invoice Underpayment Status Manip**: Modifying an invoice status to `Paid` while setting `paidAmount` to `$0.00` or a negative price.
7.  **Unauthenticated Access**: Creating a class document at `/users/anonymous/classes/class1` without a valid token.
8.  **Empty Class Name Creation**: Creating a class with name size `0`.
9.  **Student Roster Poisoning**: Creating a student in `students` with a nonexistent class reference or a mismatch.
10. **Malicious Negative Tuition Fee**: Attempting to write a negative number to a class's `defaultFee` field.
11. **Negative Paid Amount**: Attempting to pass `paidAmount = -100` in an invoice.
12. **Malformed Phone Injection**: Injecting script payloads inside a student's `phone` field.

---

## 3. The Rules Test Blueprint

The following secure rules will prevent all these and return `PERMISSION_DENIED`. We will define the full ruleset in `firestore.rules`.
