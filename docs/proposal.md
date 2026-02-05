# GhostChat: Ephemeral Communication Platform

## Problem Overview

Most messaging platforms store conversations and shared files permanently, which increases privacy risks and long-term storage costs. Users often want a way to communicate and share information without creating a permanent digital record.

**GhostChat** is a messaging platform designed for temporary communication. It allows users to exchange text messages and share media such as photos, videos, PDFs, and other files with built-in expiration limits. Raw messages and media are automatically deleted after **48 hours**, while limited metadata summaries may remain available for up to **7 days** before complete removal.

The main goal of GhostChat is to guarantee reliable and permanent deletion of expired data, ensuring that once content reaches its time limit, it cannot be accessed or recovered.




---

## Stakeholders and Empty Chair

### Primary Stakeholders
*   **The Privacy-Conscious User (Senders & Receivers):** Their primary motivation is the reduction of their digital footprint and the assurance that sensitive media or text cannot be weaponized against them in the future.
*   **The System Operator:** Responsible for the technical integrity of the deletion engine. Their success is measured by the system's ability to prove data has been erased and by maintaining low operational overhead through serverless automation.

### Empty Chair Stakeholders
* **Cloud Providers:**
Cloud platforms affect how fast data can be permanently deleted due to storage and backup systems.

* **Legal and Regulatory Bodies:**
Some laws require data to be stored for certain periods. GhostChat prioritizes user privacy and follows the principle that once data expires, it cannot be retrieved.

* **Malicious Actors:**
Hackers or attackers may try to steal data. GhostChat reduces this risk by limiting how long data exists.

---

## Data and Privacy
### Architecture
```text
User <-> API Gateway (Lambda) <-> S3 (Media Storage)
            ^           |
            |           v
            +---> DynamoDB (Metadata, Summaries, & Hashes)
```
GhostChat processes text, media, and metadata through three distinct retention layers:

### 1. Raw Content Layer
- Messages, photos, videos, PDFs, and other shared files are stored for **48 hours**.
- After 48 hours, this content is permanently destroyed using encryption-based deletion.
### 2. Metadata Layer
- Basic system information such as message timestamps, number of messages, and file types is stored temporarily.
- This data helps with system monitoring and debugging.
- Metadata is automatically deleted after **7 days**.
### 3. Complete Erasure
- After 7 days, all remaining records related to the conversation, including system logs, are permanently deleted.
- At this point, no trace of the conversation remains.



### The Deletion Latency Challenge
Cloud storage services sometimes take extra time to fully remove deleted data from their systems. This means expired files might still exist in storage for a short period, even though they are marked for deletion.

### Solution 1: Application-Level Blocking
GhostChat checks whether data has expired before sending it to users.
- If the content has passed its expiration time, the system blocks access.
- The user receives a **404 Not Found** response, even if the file still exists temporarily in storage.
### Solution 2: Cryptographic Deletion
Each message or file is encrypted using a unique key.
- After 48 hours, the encryption key is permanently deleted.
- Without the key, the data cannot be read or recovered, even if the file still exists in storage.
### Anonymity and Abuse Prevention

### IP Address Protection
- User IP addresses are converted into hashed values instead of being stored directly.
- A rotating salt is used to improve privacy.
- This allows GhostChat to block harmful users without storing personal identity information.

### Media Safety Checking
- Files are converted into digital fingerprints (hashes) when uploaded.
- These hashes are compared against a blocklist of prohibited content.
- If a match is found, the file upload is blocked.
---



## Constraints and Trade-offs
*   **Privacy vs. Searchability:** Because data is deleted after 48 hours, global message search and long-term history recovery are impossible.

* **Cost vs. Reliability:** Lifecycle storage policies reduce cost but require redundant verification (App-level blocking) to ensure deletion accuracy.

* **Availability vs. Correctness:** The system refuses to display expired content even if the backend deletion verification is delayed.

---

## Intended Claims

**Enforced Ephemerality:** Raw messages and media are guaranteed to be inaccessible after the 48-hour window through application-layer blocking and cryptographic shredding.

**Verifiable Forgetting:** Users receive transparent visibility into expiration timelines and can request a system-signed "Deletion Receipt" to verify the destruction of content keys.

**Zero Residual Data:** GhostChat does not store conversation transcripts, behavioral profiles, or summaries. Once the 48-hour window closes, the content is gone; once the 7-day metadata window closes, all system traces are purged.

**Honest Failure Handling:** The system prioritizes privacy over availability. If the system cannot verify the "freshness" (or the expiration time) of data, it will restrict access rather than risk serving expired content.

**Anonymized Safety:** Abuse prevention (rate-limiting and prohibited content blocking) is performed using one-way hashes, ensuring no plaintext PII or identifiable media is stored.

---