---
title: "Skills"
year: "2026"
desc: "Personal AI coding agent skills installable via npx skills add."
repoUrl: "https://github.com/shouryan01/skills"
order: 8
---

A collection of personal AI coding agent skills packaged for installation with [`skills`](https://github.com/vercel-labs/skills) ([skills.sh](https://skills.sh)).

## Included Skills

- **[`grill-me`](https://github.com/shouryan01/skills/blob/main/skills/grill-me/SKILL.md)** — Stress-tests a plan, decision, or idea one question at a time using the interactive question tool (with a plain-text fallback). Adapted from [grilling](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md).
- **[`to-spec`](https://github.com/shouryan01/skills/blob/main/skills/to-spec/SKILL.md)** — Turns the current conversation into a structured spec saved to the spec folder, with no interview.
- **[`prototype`](https://github.com/shouryan01/skills/blob/main/skills/prototype/SKILL.md)** — Guides fast throwaway prototypes for testing logic or UI.

## Installing

```bash
# Install all skills interactively
npx skills add shouryan01/skills

# List available skills
npx skills add shouryan01/skills --list

# Install a specific skill
npx skills add shouryan01/skills --skill <skill-name>

# Install globally
npx skills add shouryan01/skills -g
```
