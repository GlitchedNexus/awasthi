"""The MCP endpoint's front door: an ASGI middleware around the SDK's app.

For every HTTP request it checks, before any MCP message is handled:

- the ``Origin`` header, if any, is this server's or an allowed web app's
  (``CORS_ALLOWED_ORIGINS``): browsers can't be tricked into calling it
  (DNS rebinding). ``Host`` is checked against ``ALLOWED_HOSTS`` like any request;
- a bearer token issued by this server *for this endpoint* (RFC 8707
  ``resource=<origin>/mcp``), whose user is active (``core.authentication``).
  A token for the REST API, or for no resource, isn't accepted;
- each tool call's scope (``agents.tools.TOOLS``): a missing one is ``403
  insufficient_scope`` naming it, so the client can ask the user for more.

Refusals carry ``WWW-Authenticate`` pointing at the endpoint's resource
metadata (RFC 9728), which django-oauth-toolkit serves.
"""

import io
import json
from collections.abc import Mapping
from typing import Any

from asgiref.sync import sync_to_async
from django.conf import settings
from django.core.exceptions import DisallowedHost
from django.core.handlers.asgi import ASGIRequest
from django.http import HttpRequest
from oauth2_provider.www_authenticate import build_bearer_challenge
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from agents.tools import TOOLS, Caller, current_caller
from agents.tools.base import MCP_RESOURCE_PATH
from core.authentication import OAuth2Authentication, resource_metadata_url
from users.models import User

# The largest request body read (the SDK refuses larger ones too).
MAX_BODY_BYTES = 1024 * 1024


class Refusal(Exception):
    """A request the gate answers itself, with ``status`` and an OAuth-style error."""

    def __init__(
        self, status: int, error: str, description: str, *, challenge: str | None = None
    ) -> None:
        super().__init__(description)
        self.status = status
        self.body = {"error": error, "error_description": description}
        self.challenge = challenge


class TokenGate:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app
        self.tool_scopes = {tool.name: tool.scope for tool in TOOLS}

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)  # lifespan: the SDK starts its sessions
            return
        try:
            body = await _read_body(receive)
            signed_in = await sync_to_async(self.authorize)(scope, body)
        except Refusal as refusal:
            # pragma below: a response doesn't read the request (see _refuse).
            await _refuse(refusal, scope, receive, send)  # pragma: no mutate  # see above
            return
        token = current_caller.set(signed_in)
        try:
            await self.app(scope, _replay(body, receive), send)
        finally:
            current_caller.reset(token)

    def authorize(self, scope: Scope, body: bytes) -> Caller:
        # Django reads only the headers: the body is the SDK's to parse.
        request = ASGIRequest(scope, io.BytesIO())  # pragma: no mutate  # see above
        try:
            origin = f"{request.scheme}://{request.get_host()}"
        except DisallowedHost as error:
            raise Refusal(400, "invalid_request", "This host isn't served here.") from error
        _check_origin(request, origin)
        caller = _authenticate(request)
        for tool in _called_tools(body):
            needed = self.tool_scopes.get(tool)
            if needed and not caller.token.allow_scopes([needed]):
                raise Refusal(
                    403,
                    "insufficient_scope",
                    f"This token doesn't have the {needed} scope, which {tool} needs.",
                    challenge=_challenge(request, {"error": "insufficient_scope", "scope": needed}),
                )
        return caller


async def _refuse(refusal: Refusal, scope: Scope, receive: Receive, send: Send) -> None:
    headers: dict[str, str] = {}
    if refusal.challenge:
        # pragma below: header names are case-insensitive, so no change is visible.
        headers["WWW-Authenticate"] = refusal.challenge  # pragma: no mutate  # see above
    response = JSONResponse(refusal.body, refusal.status, headers)
    # pragma below: a response doesn't read the request, so receive is never used.
    await response(scope, receive, send)  # pragma: no mutate  # see above


def _check_origin(request: HttpRequest, own_origin: str) -> None:
    # pragma below: header names are case-insensitive, so no change is visible.
    origin = request.headers.get("Origin")  # pragma: no mutate  # see above
    if origin is not None and origin not in {own_origin, *settings.CORS_ALLOWED_ORIGINS}:
        raise Refusal(403, "invalid_request", f"Requests from {origin} aren't allowed.")


def _authenticate(request: HttpRequest) -> Caller:
    result = OAuth2Authentication().authenticate(request)
    if result is None:
        # django-oauth-toolkit says what was wrong with a token; with none
        # (no token at all), RFC 6750 says the challenge names no error.
        # Strings: its descriptions are lazy translations.
        oauth2_error: dict[str, Any] = request.oauth2_error  # type: ignore[attr-defined]  # set by authenticate()
        error = {key: str(value) for key, value in oauth2_error.items()}
        body = error or {
            "error": "invalid_token",
            "error_description": "Sign in: this endpoint needs a bearer token.",
        }
        raise Refusal(
            401, body["error"], body["error_description"], challenge=_challenge(request, error)
        )
    user, token = result
    if not isinstance(user, User):
        # AUTH_USER_MODEL is User: this only narrows the type.
        raise TypeError(user)  # pragma: no cover  # pragma: no mutate  # see above
    if not token.resource:
        # Tokens without a resource work on the REST API (the web app's); an
        # agent's token must name this endpoint, so it can't be replayed elsewhere.
        description = "This token wasn't issued for this endpoint."
        raise Refusal(
            401,
            "invalid_token",
            description,
            challenge=_challenge(
                request, {"error": "invalid_token", "error_description": description}
            ),
        )
    return Caller(user=user, token=token)


def _challenge(request: HttpRequest, error: Mapping[str, str]) -> str:
    challenge: str = build_bearer_challenge(
        # Only used to derive the metadata URL, which is passed below.
        request,  # pragma: no mutate  # see above
        oauth2_error=dict(error),
        realm=MCP_RESOURCE_PATH,
        resource_metadata_url=resource_metadata_url(request, MCP_RESOURCE_PATH),
    )
    return challenge


def _called_tools(body: bytes) -> list[str]:
    """The tools a JSON-RPC request (or batch) calls; the SDK rejects anything malformed."""
    try:
        parsed = json.loads(body)
    except ValueError:
        return []  # empty or not JSON
    messages = parsed if isinstance(parsed, list) else [parsed]
    return [
        str(message["params"].get("name"))
        for message in messages
        if isinstance(message, dict)
        and message.get("method") == "tools/call"
        and isinstance(message.get("params"), dict)
    ]


async def _read_body(receive: Receive) -> bytes:
    body = b""
    while True:
        message = await receive()
        if message["type"] != "http.request":
            return body  # the client went away; the SDK sees the same
        chunk: bytes = message.get("body", b"")
        body += chunk
        if len(body) > MAX_BODY_BYTES:
            raise Refusal(413, "invalid_request", "The request is too large.")
        if not message.get("more_body"):
            return body


def _replay(body: bytes, receive: Receive) -> Receive:
    """A ``receive`` that hands the app the body already read, then the real one."""
    pending: list[Message] = [{"type": "http.request", "body": body, "more_body": False}]

    async def replayed() -> Message:
        return pending.pop() if pending else await receive()

    return replayed
