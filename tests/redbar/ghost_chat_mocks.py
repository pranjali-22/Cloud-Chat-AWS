from datetime import datetime, timedelta
from dataclasses import dataclass
from typing import List, Dict, Optional


@dataclass
class MessageRecord:
    id: str
    content: str
    created_at: datetime
    encryption_key: Optional[str]
    source_ip: str


@dataclass
class LogEntry:
    timestamp: datetime
    event: str



class GhostChatSystem:
    def __init__(self):
        self.db: Dict[str, MessageRecord] = {}
        self.logs: List[LogEntry] = []
        self.freshness_service_online = True

    def ingest_message(self, msg_id: str, content: str, ip: str):
        record = MessageRecord(
            id=msg_id,
            content=content,
            created_at=datetime.utcnow(),
            encryption_key="raw_secret_key_123",  # FLAW: Key is static/permanent
            source_ip=ip  # FLAW: Storing Raw IP
        )
        self.db[msg_id] = record
        self.logs.append(LogEntry(datetime.utcnow(), f"Ingested {msg_id}"))

    def get_encryption_key(self, msg_id: str) -> Optional[str]:

        record = self.db.get(msg_id)
        if record:
            return record.encryption_key
        return None

    def get_message_content(self, msg_id: str) -> Optional[str]:
        record = self.db.get(msg_id)
        if not record:
            return None

        if not self.freshness_service_online:
            return record.content

        return record.content

    def generate_deletion_receipt(self, msg_id: str) -> dict:

        return {
            "msg_id": msg_id,
            "status": "deleted",
            "signature": None  # FLAW: Missing signature
        }

    def get_logs(self, older_than_days: int) -> List[LogEntry]:

        cutoff = datetime.utcnow() - timedelta(days=older_than_days)
        # In a secure system, this should return empty list for old logs.
        # Here, it returns them because we haven't implemented deletion yet.
        return [log for log in self.logs if log.timestamp < cutoff]

    def _backdate_record(self, msg_id: str, days_ago: float):
        if msg_id in self.db:
            new_time = datetime.utcnow() - timedelta(days=days_ago)
            self.db[msg_id].created_at = new_time
            # Also backdate the log entry
            self.logs.append(LogEntry(new_time, f"Old log for {msg_id}"))