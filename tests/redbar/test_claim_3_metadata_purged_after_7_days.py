import pytest
from ghost_chat_mocks import GhostChatSystem



@pytest.fixture
def system():
    return GhostChatSystem()
def test_claim_3_metadata_purged_after_7_days(system):
    """
        Clause: All system traces (metadata/logs) are purged after 7 days.
    """
    msg_id = "msg_ancient"
    system.ingest_message(msg_id, "Old Data", "127.0.0.1")

    system._backdate_record(msg_id, days_ago=8)

    remaining_logs = system.get_logs(older_than_days=7)

    assert len(remaining_logs) == 0, \
        f"RED BAR: Retention Violation. Found {len(remaining_logs)} log entries older than 7 days."