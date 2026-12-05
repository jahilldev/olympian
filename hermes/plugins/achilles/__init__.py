"""Achilles' own Hermes commands, run by its server as ``hermes -p achilles achilles <command>``.

The gateway's API lists and forks sessions but neither searches their messages nor rewinds
one, so these two go through Hermes' storage interface, the way its own CLI does.
"""

from __future__ import annotations

import argparse
import json

SEARCH_LIMIT = 30


def _setup(parser: argparse.ArgumentParser) -> None:
    commands = parser.add_subparsers(dest="achilles_command", required=True)
    search = commands.add_parser("search", help="Find messages by their text")
    search.add_argument("query")
    search.add_argument("--source", default="api_server", help="Only sessions from this source")
    search.add_argument("--limit", type=int, default=SEARCH_LIMIT)
    rewind = commands.add_parser("rewind", help="Take a chat back to before one of its user messages")
    rewind.add_argument("session_id")
    rewind.add_argument("message_id", type=int, help="The user message that becomes the first one removed")


def _search(args: argparse.Namespace) -> dict:
    from hermes_constants import get_hermes_home
    from persistence.conversation.search import SearchSort
    from persistence_assembly import open_persistence_reader

    with open_persistence_reader(get_hermes_home() / "state.db") as persistence:
        hits = persistence.search.search_messages(
            args.query, source_filter=[args.source], role_filter=["user", "assistant"],
            limit=max(1, min(args.limit, 100)), sort=SearchSort.NEWEST)

    return {"hits": [
        {"session_id": hit.session_id, "message_id": hit.message_id, "role": hit.role,
         "snippet": hit.snippet, "timestamp": hit.timestamp}
        for hit in hits]}


def _rewind(args: argparse.Namespace) -> dict:
    from hermes_constants import get_hermes_home
    from persistence.conversation.messages import NewMessage, ReplaceMode
    from persistence_assembly import open_persistence, profile_scope

    persistence = open_persistence(profile_scope(home=get_hermes_home()), eager=True)
    rows = persistence.messages.read_transcript(args.session_id)
    target = next((row for row in rows if int(row.id) == args.message_id and row.role == "user"), None)

    if target is None:
        return {"error": "That message is not one this chat can go back to"}

    # Hermes' own rewind (/undo) only counts turns typed into one of its chat surfaces, and a
    # message sent through the API server is not one, so the transcript is replaced with its
    # rows from before the message, the way the gateway copies a transcript into a fork.
    kept = [NewMessage.from_live(row.as_wire_row()) for row in rows if int(row.id) < args.message_id]
    persistence.messages.replace_transcript(
        args.session_id, kept, ReplaceMode.DESTRUCTIVE, reject_active_turn_lease=True)

    return {"removed": len(rows) - len(kept)}


def _handle(args: argparse.Namespace) -> int:
    try:
        result = _search(args) if args.achilles_command == "search" else _rewind(args)
    except Exception as error:  # the server reads one JSON line whatever went wrong
        result = {"error": str(error) or type(error).__name__}

    print(json.dumps(result))

    return 1 if "error" in result else 0


def register(ctx) -> None:
    ctx.register_cli_command(
        name="achilles", help="Message search and rewind for the Achilles app",
        setup_fn=_setup, handler_fn=_handle)
