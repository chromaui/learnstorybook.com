---
title: 'Documentation'
tocTitle: 'Documentation'
description: "Write impactful documentation that improves your agents' performance"
---

- Brief intro to docs benefits and chapter

- How to add documentation to your Storybook
  - The MDX format (and limitations, custom blocks not translated, addressed in 11.1/2)
    - RFC: How to support DocBlocks and custom MDX in agent outputs
  - CSF autodocs and the MCP
  - How to load .md files

- How documentation benefits agents
  - General findings (cost, time, quality)
    - **8. Written documentation drives the speed gain. Stories and docgen alone do not**
    - **11. Small, focused doc sets cut task time by a third, and most also cut cost**
    - **15. Documentation helps with bug fixing / UI improvement tasks**
    - **18. Docgen get the design system used; documentation gets it used correctly**
  - Diminishing returns with too much doc
    - **10. Serving too much content cancels cost and speed benefits**
    - **12. Fast is not automatically cheap: content volume eats the cost savings**
    - **16. Heavy content hurts performance most with bug fixing tasks**

- Most impactful doc to write
  - Dos and donts
  - When to use / when not to use
    - **13. Component-choice guidance produced the simplest code**
  - General guidelines on a11y and brand
    - Specialised tasks for a11y, benefits visible?
    - Brand guideline violations showed up a lot in DS misuse; this is about quality rather than a quant metric
      - **19. Brand compliance improved when Storybook had brand and token guidelines**
  - Mitigated or missing results
    - Decision history / known issues had less impact than thought
    - We did not extensively test design token docs
  - **17. New-UI tasks are where the savings matter most**
  - RFC: How to customise docs served to agents based on task at hand

- Centralise context in a single interface
  - Export your external docs
  - Synchronise it in your GH repo as Markdown
  - Load it into Storybook
  - RFC: Synchronising external KBs

## How SB processes docs

### Load MD pages

### Sync external KB with scripts

### Known limitations

## How documentation benefits agents

#### **8. Written documentation drives the speed gain. Stories and docgen alone do not**

Docs-only Storybook: −30% time (very significant, q = 2×10⁻¹⁷). Stories-only: −5%, and docgen only: −5%, both non-significant. Scope: all jobs pooled (F13 discusses the same metric specifically for UI creation).

#### **10. Serving too much content cancels cost and speed benefits**

Our fullest Storybook instance (full docs + many stories + docgen) wasn't significantly different from no Storybook, even trending towards being more expensive. More content per lookup means more tokens read for the same answer. Scope: all jobs pooled.

### When to use

### Dos and donts

## Unattached MDX docs

### Brand (overperformed in DS misuse metric)

### A11y

### Design tokens

## RFCs

This chapter is in progress. It will cover structuring documentation so that people and agents both consume it well.
