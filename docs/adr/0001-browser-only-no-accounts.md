# ADR-0001: Browser-only MVP with local storage

## Status
Accepted

## Context
This project is for personal use with my kids. Speed of iteration and simplicity matter more than accounts or cross-device sync.

## Decision
Build as a browser-based game with no logins. Save progress locally using localStorage.

## Alternatives considered
- Backend + accounts (too much overhead)
- Electron/Desktop app (more packaging effort)

## Consequences
- Progress is per device/browser
- Very fast to build and test with kids
- We can add accounts later if needed
