# Graph Report - ai-response  (2026-12-10)

## Corpus Check
- 7 files · ~49,149 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 119 nodes · 139 edges · 11 communities
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c257940b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- manifest.json
- compilerOptions
- index.ts
- processDonation
- build.mjs
- handleDonationRecord
- StreamKit+ Addon — Agent Guide
- buildSystemPrompt
- AI Donation Responses

## God Nodes (most connected - your core abstractions)
1. `processDonation()` - 12 edges
2. `handleDonationRecord()` - 8 edges
3. `StreamKit+ Addon — Agent Guide` - 8 edges
4. `compilerOptions` - 7 edges
5. `AI Donation Responses` - 7 edges
6. `permissions` - 6 edges
7. `buildSystemPrompt()` - 5 edges
8. `scripts` - 4 edges
9. `loadSettings()` - 4 edges
10. `readHistory()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `processDonation()` --calls--> `loadSettings()`  [EXTRACTED]
  src/index.ts → src/index.ts  _Bridges community 6 → community 4_
- `processDonation()` --calls--> `buildSystemPrompt()`  [EXTRACTED]
  src/index.ts → src/index.ts  _Bridges community 8 → community 4_
- `handleDonationRecord()` --calls--> `meetsMinimum()`  [EXTRACTED]
  src/index.ts → src/index.ts  _Bridges community 3 → community 6_

## Import Cycles
- None detected.

## Communities (11 total, 0 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.12
Nodes (15): description, devDependencies, esbuild, @rocketman-streamkit/types, typescript, esbuild, name, private (+7 more)

### Community 1 - "manifest.json"
Cohesion: 0.10
Nodes (20): app_version, author, description, en, ru, uk, icon, id (+12 more)

### Community 2 - "compilerOptions"
Cohesion: 0.13
Nodes (14): dist, ES2020, node_modules, @rocketman-streamkit/types/addon.d.ts, ./src/**/*.ts, compilerOptions, lib, noEmit (+6 more)

### Community 3 - "index.ts"
Cohesion: 0.14
Nodes (15): AddonParams, AddonStorageState, buildSettingsSchema(), convertAmount(), currentSettings, DonationSnapshot, FALLBACK_CURRENCY_OPTIONS, LANGUAGE_DISPLAY_NAMES (+7 more)

### Community 4 - "processDonation"
Cohesion: 0.29
Nodes (8): cleanLlmReply(), estimateMaxTokens(), extractTaggedReply(), isUsableSpokenReply(), normalizeReplyLengthSettings(), processDonation(), resolveReplyLanguage(), ttsLanguageForReply()

### Community 5 - "build.mjs"
Cohesion: 0.33
Nodes (6): dist, isWatch, root, runBuild(), scheduleRebuild(), src

### Community 6 - "handleDonationRecord"
Cohesion: 0.32
Nodes (8): appendHistory(), enqueueDonation(), extractMessageText(), handleDonationRecord(), init(), loadSettings(), normalizeCurrencyCode(), readHistory()

### Community 7 - "StreamKit+ Addon — Agent Guide"
Cohesion: 0.13
Nodes (14): Addon categories (`manifest.type`), Context7 in Cursor / IDE, Development, Missing API in TypeScript addons, npm typings, Official documentation, Permissions, Release (+6 more)

### Community 8 - "buildSystemPrompt"
Cohesion: 0.50
Nodes (4): buildElevenLabsPromptAddon(), buildSystemPrompt(), formatDonationLine(), languageDisplayName()

### Community 9 - "AI Donation Responses"
Cohesion: 0.25
Nodes (7): AI Donation Responses, Build, Development, Features, Permissions, Release, Settings tips

## Knowledge Gaps
- **68 isolated node(s):** `id`, `en`, `ru`, `uk`, `en` (+63 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 71 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What connects `id`, `en`, `ru` to the rest of the system?**
  _68 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `manifest.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14166666666666666 - nodes in this community are weakly interconnected._
- **Should `StreamKit+ Addon — Agent Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._