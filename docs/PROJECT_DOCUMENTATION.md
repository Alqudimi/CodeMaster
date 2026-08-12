# Project documentation

## Architecture

The FastAPI server in `main.py` serves static pages and JSON endpoints. Challenge definitions are loaded from `challenges.py` and `challenges.json`; submissions are delegated to `code_runner.py`; and anonymous progress is stored under `user_progress/` using a session-generated identifier.

## User flow

A browser loads the page from `/`, requests challenge summaries from `/api/challenges`, opens a challenge page, submits code, and receives the execution result. Progress is persisted in a JSON file associated with the user's session.

## Security requirements

The code runner is the primary security boundary. Execute untrusted code only in a dedicated sandbox with strict CPU, memory, time, filesystem, and network restrictions. Replace the default session secret before deployment and disable debug behavior.

## Maintenance

Keep challenge identifiers stable, validate challenge input, test runner failure modes, and add regression tests for progress persistence and API responses.
