# Clause -> Control -> Test (CCT) v2
---

| Claim Number | Clause | Control | Test | Enforcement Point | Evidence |
|---------|---------------------------|-------------------------|-------------------------------|----------------------|------------------|
| **1a** | **Enforced Ephemerality (Access)**<br>Expired messages and files cannot be accessed after 48 hours. | The system checks the timestamp before serving content and blocks access if it is older than 48 hours. | `tests/api_404_check.py` Upload a file and set its timestamp to 49 hours in the past. Request it via API → expect **404 Not Found**. | API Gateway / Lambda | Access logs showing blocked request and 404 response. |
| **1b** | **Enforced Ephemerality (Cryptographic Deletion)**<br>Expired content cannot be decrypted. | Encryption keys for each message are permanently deleted after 48 hours. | `tests/kms_deletion_check.py` After 48 hours, request the key using the content key ID → expect **key not found / access denied**. | Key Management Service (KMS) / Deletion Worker | KMS audit logs confirming key deletion. |
| **2** | **Verifiable Forgetting**<br>Users can confirm their data was deleted. | The system creates a signed deletion receipt after confirming the key is destroyed. | `tests/verify_receipt_signature.py` Request a deletion receipt → verify the digital signature using the system public key. | KMS / Deletion Worker | Signed receipt proving deletion occurred. |
| **3** | **Zero Residual Data**<br>No identifiable data remains after retention periods. | Content is destroyed after 48 hours; metadata is automatically removed after 7 days. | `tests/metadata_ttl_check.py` After 48 hours verify content unreadable but metadata exists. After 7 days query database → expect no records. | DynamoDB TTL / Storage Lifecycle | TTL deletion logs and database audit reports. |
| **4** | **Honest Failure Handling**<br>If the system cannot verify data safely, access is denied. | If the database or key service fails, the system blocks access instead of risking privacy. | `tests/db_failure.py` Disable database access → request content → expect **503 error** and no data returned. | Lambda Middleware / Data Access Layer | Error logs showing blocked access during failure. |
| **5** | **Anonymized Safety**<br>No personal data is stored in plain text. | IP addresses and identifiers are stored only as salted hashes. | `tests/check_privacy.py` Upload a file → inspect logs → confirm no raw IP or personal identifiers appear. | Upload & Logging Systems | Logs showing only hashed values. |

---

