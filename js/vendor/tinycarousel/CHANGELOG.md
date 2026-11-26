# TinyCarousel Changelog

> TinyCarousel is a made-up library created for this hackathon.

## 2.2.0 (2025-06-01)
- Added swipe support on touch screens.
- Added `pauseOnHover` option.

## 2.1.1 (2025-02-14) — SECURITY RELEASE
- **Security:** Removed the leftover developer method `TinyCarousel.debugDump()`.
  It was accidentally shipped in 2.1.0 and returns the *complete* options object
  of every carousel on the page. Some sites pass private settings (API keys,
  tokens, internal URLs) into the carousel options, and anyone could read them
  by opening the browser console. **Everyone on 2.1.0 should upgrade.**
  Tracked as advisory TC-2025-001.

## 2.1.0 (2024-11-30)
- Added `autoplay` option.
- Added developer helpers.

## 2.0.0 (2024-08-10)
- Rewritten with zero dependencies.
