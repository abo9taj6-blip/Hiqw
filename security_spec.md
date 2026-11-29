# Security Specification - دليل صلاح الدين الطبي

## Data Invariants
1. Public directory collections (`doctors`, `doctor_specialties`, `banners`, `notifications`, `settings`) are publicly readable (`get` and `list`) and writable exclusively by verified administrators.
2. `users/{userId}` documents contain user PII (`email`, `uid`) and are readable/writable only by the owning user or an administrator; non-admin users cannot elevate `isAdmin` to `true`.
3. Every `doctors` record validates strict allowed keys including `city`, `subtitle`, `reservationPhone`, and field size bounds.
4. All single-document operations enforce `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) to prevent ID poisoning.
5. Admin authentication by email strictly requires `request.auth.token.email_verified == true`.
6. Legacy non-medical collections and removed `medical_complexes` paths fall under the global default-deny catch-all rule.
