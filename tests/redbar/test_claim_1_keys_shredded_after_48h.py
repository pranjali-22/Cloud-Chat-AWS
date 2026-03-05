import pytest
from ghost_chat_mocks import GhostChatSystem



@pytest.fixture
def system():
    return GhostChatSystem()

def test_claim_1_keys_shredded_after_48h(system):
    """
        Clause: Raw messages are inaccessible after 48h via crypto shredding.
        """
    msg_id = "msg_ephemeral"
    system.ingest_message(msg_id, "Secret", "127.0.0.1")

    system._backdate_record(msg_id, days_ago=2.1)

    key = system.get_encryption_key(msg_id)

    assert key is None, \
        f"RED BAR: Crypto Shredding Failed. Key '{key}' still exists for expired message."