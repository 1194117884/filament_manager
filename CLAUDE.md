# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Before writing any code

Read the exact versioned Expo docs at https://docs.expo.dev/versions/v57.0.0/ — Expo SDK 57 + React Native 0.86 + React 19.

## Commands

```bash
npm install                   # Install dependencies
npx expo start                # Start dev server
npx expo run:ios              # iOS development build (requires macOS + Xcode)
npx expo run:android          # Android development build (requires Android SDK)
npx tsc --noEmit              # Type-check
npx expo lint                 # Lint
npx expo export --platform ios     # Production build check (iOS)
npx expo export --platform android # Production build check (Android)
```

Cannot run in Expo Go — the app uses native modules (NFC, camera, media library). Use `npx expo run:ios` / `npx expo run:android` or EAS Build.

## Architecture

**Path alias**: `@/` maps to `src/` (configured in `tsconfig.json`).

**Routing**: expo-router file-based routing. Root layout at `src/app/_layout.tsx` wraps everything in `SQLiteProvider` (database: `filament.db`) and a `Stack` navigator. Tabs live in `src/app/(tabs)/` with four screens: spools (index), scan, stats, settings. Stack screens for spool CRUD, marker detail, and label generation are registered in the root layout.

**Database layer** (`src/db/`):
- `schema.ts` — DDL (4 tables: `spools`, `consumptions`, `markers`, `bindings`) and schema version constant
- `index.ts` — `initDatabase()` called by `SQLiteProvider.onInit`; handles schema creation and v1→v2 migration (old `tags` table → `markers` table)
- `repository.ts` — all data access functions. Every function takes `SQLiteDatabase` as the first parameter. Column names are snake_case in SQL but camelCase in TypeScript — the repository layer handles the mapping via column aliases in SELECT statements

**Hooks** (`src/hooks/`):
- `use-db.ts` — `useDb()` returns the SQLite database instance from `useSQLiteContext()`
- `use-data.ts` — data-loading hooks (`useSpools`, `useSpool`, `useConsumptions`, `useStats`, `useMarkers`, `useMarker`). Each hook uses `useFocusEffect` to auto-reload when the screen gains focus, and exposes a `reload()` function for imperative refresh after mutations
- `use-nfc.ts` — `useNfc()` wraps react-native-nfc-manager: checks support, reads NDEF tags, writes NDEF tags, with error handling
- `use-theme.ts` — `useTheme()` returns the light or dark color tokens from `constants/theme.ts`

**Theme system**: `constants/theme.ts` defines `Colors.light` and `Colors.dark` objects with semantic tokens (`text`, `background`, `backgroundElement`, `backgroundSelected`, `textSecondary`). Components use `ThemedText` and `ThemedView` which consume the theme via `useTheme()`. The `Spacing` constant defines a spacing scale.

**Core domain model** (`src/types.ts`): `Spool` (filament spool, tracked by weight), `Consumption` (usage/adjust records), `Marker` (NFC tag / barcode / QR — a unified "physical identity"), `Binding` (time-ranged link between marker and spool, preserving full history). See `docs/data-model.md` for the full ER diagram and table schemas.

**Key business flow — replacing a spool** (`replaceSpool` in `repository.ts`): marks the old spool as `empty`, creates a new spool, then re-binds all currently-active markers from the old spool to the new one. The old bindings get `unbound_at` set to now; new bindings are created with `unbound_at = NULL`. This preserves the full binding history on each marker.

**NFC encoding**: NFC tags store the string `FMR:<uuid>` (prefix defined in `lib/nfc.ts`). Since iPhone cannot read the factory UID, the app writes this identifier and reads it back. Barcodes/QR codes are read-only — the scanned string is registered as-is.

**UI components**: `components/ui.tsx` contains the design system primitives (`Card`, `ProgressBar`, `Chip`/`ChipRow`, `TextField`, `NumberField`, `PrimaryButton`, `Sheet`, `ColorSwatch`, `SectionTitle`, `EmptyState`). `SpoolForm` is a reusable form for creating/editing spools. `BindSpoolSheet` is a bottom sheet for picking a spool to bind a marker to.

**Known issue**: `label.tsx` imports `expo-media-library` and `expo-sharing` which require native modules. The `ExpoMediaLibraryNext` native module error occurs when the native side isn't built — this is expected in dev and requires a full `npx expo run:ios`/`run:android` build.