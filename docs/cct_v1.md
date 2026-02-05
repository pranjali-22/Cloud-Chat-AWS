# Clause -> Control -> Test (CCT) v1

<!-- | Clause | Control | Test | Enforcement point | Evidence |
| --- | --- | --- | --- | --- |
| ... | ... | ... | ... | ... | -->

## Clause → Control → Test (CCT) v1 (Simple Version)

|Claim Number | Clause  | Control  | Test  | Enforcement Point | Evidence |
|---------|---------------------------|-------------------------|-------------------------------|----------------------|------------------|
|1| **Enforced Ephemerality**<br>Messages and files disappear after 48 hours. | The system checks if content is expired before showing it. Encryption keys for each message are deleted after 48 hours. | `tests/ephemerality_lifecycle.py` Upload a file and manually set its timestamp to 49 hours in the past. Try to download it via API (expect 404). Then, check S3 directly to ensure the file is actually gone. | API Gateway / Lambda | Logs showing download attempts fail and logs confirming key deletion. |
|2| **Verifiable Forgetting**<br>Users can confirm their data was deleted. | The system creates a signed deletion receipt when content is removed. | `tests/verify_receipt_signature.py` Request a deletion for a specific file. Capture the returned receipt JSON. Use the system's public key to verify the digital signature is valid. | Key Management Service (KMS) / Deletion Worker | A valid signed receipt proving deletion happened. |
|3| **Zero Residual Data**<br>No copies, summaries, or transcripts remain after deletion. | The system is designed to never store message summaries or transcripts. Logs and metadata are automatically deleted after 7 days. | `tests/search_deleted.py` Delete a message. Search the database and storage for the message text. The result should be empty (nothing found). | Database and Storage Layer (DynamoDB / S3) | Database audit reports and storage inventory reports. |
|4| **Honest Failure Handling**<br>If the system is unsure, it blocks access instead of risking privacy. | If the database or key system stops working, the system automatically denies access to data. | `tests/db_failure.py` Turn off the database connection. Try to read a message. The system should return a generic error (503) and not show any data. | Data Access Layer (Lambda Middleware) | Error logs showing blocked access during system failures. |
|5| **Anonymized Safety**<br>The system is anonymized by preventing to store personal data. | IP addresses are converted into secure hashes. | `tests/check_privacy.py` Upload a file. Check the logs to ensure your real IP address is not there (only a hash).  | Upload and Logging Systems | Logs showing confirmation that no personal data is saved. |


