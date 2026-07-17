<!-- SEED: re-run $impeccable document once there's code to capture the actual tokens and components. -->
---
name: Movie Site
description: A friendly, intelligent movie discovery experience that gets viewers to the right film faster.
---

# Design System: Movie Site

## Overview

**Creative North Star: "The Personal Screening Room"**

The interface should feel like a thoughtful host who understands the viewer: welcoming, cinematic, and focused on the next good choice. Netflix supplies confidence at scale, Stremio contributes direct access to content, and Apple TV provides calm visual discipline; none should be copied literally.

Motion is responsive rather than theatrical. Feedback and transitions should clarify state and direction without delaying the user's path from discovery to playback. The experience must never feel like TikTok or turn movie discovery into a popularity-driven social feed.

**Key Characteristics:**

- Friendly guidance with clear recommendations.
- Restrained surfaces with one recognizable red accent.
- Direct movement from discovery to playback.
- Familiar controls that meet WCAG 2.1 AA.

## Colors

The palette is restrained: neutral surfaces carry the product while a warm cinematic red anchors actions, selections, and meaningful state.

- **Primary anchor:** `rgb(229, 9, 20)` supplied as the brand reference; resolve to the canonical OKLCH token during implementation.
- **Background, surface, ink, muted, and semantic colors:** [to be resolved during implementation with WCAG 2.1 AA contrast verification].

**The Ten Percent Rule.** Saturated red occupies no more than 10% of a screen and is reserved for primary actions, current selection, and state indicators.

**The Neutral Stage Rule.** Backgrounds remain chromatically neutral so warmth comes from the brand red, not from cream or beige surfaces.

## Typography

Use one friendly sans-serif family across display, headings, body copy, labels, and controls. The exact family and scale are [to be chosen during implementation].

Hierarchy should be compact and dependable rather than theatrical. UI labels and controls must remain highly legible; longer descriptions should stay within 65–75 characters per line.

**The One Voice Rule.** One type family carries the entire product; hierarchy comes from size, weight, and spacing rather than decorative font switching.

## Elevation

The system is flat by default. Tonal surface changes establish structure; restrained elevation may appear only when interaction or layering requires it, such as menus, dialogs, and active hover feedback.

**The State Before Decoration Rule.** Elevation communicates hierarchy or interaction and is never added merely to make a surface look premium.

## Do's and Don'ts

### Do:

- **Do** use red sparingly to make the next meaningful action obvious.
- **Do** provide responsive feedback for hover, focus, selection, loading, and playback state.
- **Do** preserve familiar web controls and verify every interaction against WCAG 2.1 AA.
- **Do** keep discovery focused on relevance to the viewer rather than raw content volume.

### Don't:

- **Don't** imitate TikTok's vertical, attention-maximizing social feed.
- **Don't** turn the experience into a social network focused on likes, comments, or user popularity.
- **Don't** use decorative motion, orchestrated page-load sequences, or autoplay effects that interrupt the user's task.
- **Don't** cover inactive controls and neutral surfaces with full-saturation red.
