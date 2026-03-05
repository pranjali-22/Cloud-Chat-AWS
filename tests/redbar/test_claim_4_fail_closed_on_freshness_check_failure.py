import pytest
from ghost_chat_mocks import GhostChatSystem



@pytest.fixture
def system():
    return GhostChatSystem()
def test_claim_4_fail_closed_on_freshness_check_failure(system):
    """
        Clause: If system cannot verify 'freshness', it restricts access (Fail-Closed).
        """
    msg_id = "msg_fail_mode"
    system.ingest_message(msg_id, "Sensitive Content", "127.0.0.1")

    system.freshness_service_online = False

    content = system.get_message_content(msg_id)

    assert content is None, \
        "RED BAR: Safety Violation. System failed OPEN (returned content) when freshness check was offline."
