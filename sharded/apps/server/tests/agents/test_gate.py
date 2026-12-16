"""Tests for agents/gate.py: the parts the feature tests can't reach over HTTP."""

import pytest
from asgiref.sync import async_to_sync
from starlette.types import Message, Receive, Scope, Send

from agents.gate import MAX_BODY_BYTES, Refusal, TokenGate, _called_tools, _read_body, _replay


def _sending() -> Send:
    async def send(message: Message) -> None:
        pass

    return send


def _receiving(*messages: Message) -> Receive:
    queue = list(messages)

    async def receive() -> Message:
        return queue.pop(0)

    return receive


@pytest.mark.parametrize(
    ("body", "tools"),
    [
        (b'{"method": "tools/call", "params": {"name": "list_teams"}}', ["list_teams"]),
        (
            b'[{"method": "tools/call", "params": {"name": "a"}}, '
            b'{"method": "tools/list"}, {"method": "tools/call", "params": {"name": "b"}}]',
            ["a", "b"],
        ),
        (b'{"method": "tools/call", "params": "list_teams"}', []),
        (b'["tools/call"]', []),
        (b"not json", []),
        (b"", []),
    ],
)
def test_called_tools_finds_every_tool_call(body: bytes, tools: list[str]) -> None:
    assert _called_tools(body) == tools


def test_read_body_joins_the_chunks() -> None:
    receive = _receiving(
        {"type": "http.request", "body": b"ab", "more_body": True},
        {"type": "http.request", "body": b"cd", "more_body": False},
    )

    assert async_to_sync(_read_body)(receive) == b"abcd"


def test_read_body_stops_when_the_client_leaves() -> None:
    receive = _receiving(
        {"type": "http.request", "body": b"ab", "more_body": True}, {"type": "http.disconnect"}
    )

    assert async_to_sync(_read_body)(receive) == b"ab"


def test_read_body_takes_chunks_without_a_body_or_more_to_come() -> None:
    receive = _receiving({"type": "http.request"})

    assert async_to_sync(_read_body)(receive) == b""


def test_read_body_takes_up_to_the_limit() -> None:
    receive = _receiving({"type": "http.request", "body": b"x" * MAX_BODY_BYTES})

    assert len(async_to_sync(_read_body)(receive)) == MAX_BODY_BYTES


def test_read_body_refuses_too_much() -> None:
    chunk = b"x" * (512 * 1024)
    receive = _receiving(
        *[{"type": "http.request", "body": chunk, "more_body": True} for _ in range(3)]
    )

    with pytest.raises(Refusal, match=r"^The request is too large\.$"):
        async_to_sync(_read_body)(receive)


def test_replay_hands_over_the_body_then_the_real_receive() -> None:
    replayed = _replay(b"body", _receiving({"type": "http.disconnect"}))

    async def twice() -> list[Message]:
        return [await replayed(), await replayed()]

    assert async_to_sync(twice)() == [
        {"type": "http.request", "body": b"body", "more_body": False},
        {"type": "http.disconnect"},
    ]


def test_the_lifespan_goes_straight_to_the_app() -> None:
    seen: list[tuple[Scope, Receive, Send]] = []

    async def app(scope: Scope, receive: Receive, send: Send) -> None:
        seen.append((scope, receive, send))

    scope = {"type": "lifespan"}
    receive, send = _receiving(), _sending()

    async_to_sync(TokenGate(app))(scope, receive, send)

    assert seen == [(scope, receive, send)]


def test_an_authorized_request_reaches_the_app_with_its_body_then_the_connection(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(TokenGate, "authorize", lambda self, scope, body: None)
    received: list[Message] = []

    async def app(scope: Scope, receive: Receive, send: Send) -> None:
        received.extend([await receive(), await receive()])

    receive = _receiving(
        {"type": "http.request", "body": b"{}", "more_body": False}, {"type": "http.disconnect"}
    )

    async_to_sync(TokenGate(app))({"type": "http"}, receive, _sending())

    assert received == [
        {"type": "http.request", "body": b"{}", "more_body": False},
        {"type": "http.disconnect"},
    ]
