# How it works

The Vue frontend reads `<script setup lang="ts">`, checks expressions against Vue and imported TypeScript types, and processes the template. The shared UI package resolves component names, layout and style. It produces a versioned JSON IR containing state, views, events, statements, dependencies and source locations.

| Authoring source | Status    |
| ---------------- | --------- |
| Vue              | Available |
| React            | Planned   |
| Dart             | Planned   |

Both native backends consume the same IR. SwiftUI targets iOS and macOS. Compose targets Android and desktop.

## Compiler packages

| Package               | Responsibility                                                               |
| --------------------- | ---------------------------------------------------------------------------- |
| `typewing-vue`        | Vue SFCs, directives, interpolation, refs and component bindings             |
| `typewing-typescript` | Typed expressions and statements, numeric inference                          |
| `typewing-ui`         | Public components, their attributes, layout rules and scoped style           |
| `typewing-ir`         | Typed data exchanged between frontend and backends                           |
| `typewing-swiftui`    | Swift views, models, helpers and Apple application hosts                     |
| `typewing-compose`    | Kotlin composables, observable models, controls and Gradle application hosts |
| `typewing`            | Compiler API, CLI, source and target selection                               |
| `create-typewing`     | Project creator and example source                                           |

The compiler packages use the `@rafaelaugusto` scope. The shared UI package depends on the IR. Each native backend also depends only on the IR. This leaves Vue directives in the Vue package and lets a future JSX frontend reuse the same vocabulary and target code.
