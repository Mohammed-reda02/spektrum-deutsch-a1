# Phase 4 — Content Protection Audit (test branch)

Status: inspection and backup completed. No application code, source JSON, or Firebase database has been changed.

## Branch constraint
All work for this phase is restricted to `test`. Do not merge to `main` or deploy from this branch unless the project owner explicitly requests it.

## Backups created
The following exact files were copied from `test` before migration work:

- `backups/phase4-before-migration/index.html.backup`
- `backups/phase4-before-migration/data__book__Kapitel.json.backup`
- `backups/phase4-before-migration/data__quiz__Fragen.json.backup`
- `backups/phase4-before-migration/data__shortcuts__shortcuts.json.backup`

Original blob SHAs at the time of backup:

- `index.html`: `62cfb6cd5e684a2844f9fb45f7f21cf3ebb3e0ae`
- `Kapitel.json`: `138bc85ea89a66fcfe081545b4447d6ef97f652b`
- `Fragen.json`: `dd4a241154f3da35b5979b7c7e55514cb4f2e8fe`
- `shortcuts.json`: `c8f66f5b1b9fe2effcc027ce9e0193979e4d4cda`

## Data inventory

### data/book/Kapitel.json
- JSON array containing 12 chapters (K1–K12).
- 64 grammar rules, 47 dialogues, 103 structures, and 201 examples.
- Chapter-level fields: `id`, `code`, `titleDe`, `titleAr`, `curriculumTopics`, `introAr`, `rules`, `dialogues`, `structures`.
- Rule objects include explanations in Arabic and German, examples, tables, sentence-building data, shortcuts, and titles.
- Proposed public fields: chapter identifiers/codes/titles and curriculum/topic labels needed for a public chapter index.
- Proposed protected fields: `introAr`, all `rules` (including rule titles, explanations, examples, tables, Satzbau and shortcuts), `dialogues`, and `structures`.
- This is a proposed split only; the source JSON has not been modified.

### data/quiz/Fragen.json
- Object with chapter keys K1–K12.
- 380 questions total.
- Question data includes prompt, options, correct answer, and explanation; many include difficulty/category.
- Proposal: treat the complete question bank as protected, including answers and explanations. Do not leave answer keys in public metadata.

### data/shortcuts/shortcuts.json
- Contains a `general` collection with a title, detailed body, and example field, plus a `k1` collection.
- Proposal: shortcut titles may be included in public navigation only if needed; shortcut bodies and examples remain protected.

## Existing application dependencies found in index.html

- `loadBookData()` fetches `data/book/Kapitel.json` and maps the full chapter content into `bookData`.
- It fetches `data/quiz/Fragen.json` and maps all questions into `quizBank`.
- Shortcut data is loaded from the GitHub repository.
- Several views consume `bookData` for rules, dialogues, structures and chapter navigation.
- Quiz UI consumes `quizBank`.
- Admin/publishing code uses GitHub API paths and `GH_CONFIG.BRANCH`.
- Important: `GH_CONFIG.BRANCH` currently equals `main` in the inspected `test` version. This must be changed to `test` before any future admin publishing tests; no code change has been made yet.
- The export function serializes in-memory book/quiz/shortcut content into an HTML export. This path must be reviewed so it cannot re-expose protected data in a public artifact.

## Firebase and repository configuration findings

- Firebase app/auth/Firestore initialization exists in `index.html`.
- Existing progress path is `users/{uid}/data/progress`.
- Current Firebase client code imports `getDoc` and `setDoc` for progress.
- The recursive file listing of the `test` branch showed only the application HTML and three JSON data files; no checked-in `firestore.rules`, `firebase.json`, or Firebase deployment configuration was found.
- The current code proves that Firebase client SDK initialization is present; it does not prove that Firestore Security Rules are correctly configured or deployed.
- Firebase web configuration values in the HTML are client configuration, not Admin SDK credentials. No Admin SDK secret should ever be placed in the browser.

## Proposed migration sequence (not yet executed)

1. Confirm the Firebase project and inspect the currently deployed Firestore Security Rules in the Firebase Console.
2. Design a minimal public chapter index and a protected content document structure, preserving original content fields without rewriting educational text.
3. Prepare a migration/import file from the backed-up JSON, then review its document count and sample records before uploading.
4. Configure and test Firestore Security Rules so unauthenticated reads fail and authenticated student reads succeed. User progress must remain isolated by UID.
5. Update the HTML loader to fetch protected content only after Firebase authentication is ready.
6. Review all alternate content paths: GitHub Raw URLs, direct JSON URLs, admin publishing, HTML export, browser caches, and any generated artifacts.
7. Only after the new source is verified, remove protected data from the public JSON files on `test`.
8. Test signed-out direct access, signed-in content loading, quizzes, shortcuts, dialogues, structures, search, print/export, and admin workflows.

## Important unresolved dependency

The repository inspection cannot reveal the live Firestore Security Rules. Before migrating any protected data, the owner must provide/inspect the current Rules in Firebase Console (or share their text). Do not assume default or deployed rules are safe.

## Current result
- Backups: completed on `test`.
- Source data analysis: completed.
- Firebase Rules verification: pending.
- Content migration: not started.
- HTML loader changes: not started.
- Public JSON removal: not started.
- Tests: no migration tests run because no migration has been applied.


## Firestore Security Rules review (owner-provided rules)

The owner provided the currently configured rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /users/{uid}/data/progress {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Findings:
- The existing progress document is readable/writable only by the authenticated owner UID. This matches the intended per-student progress isolation.
- There is no matching rule for `protectedContent`. Firestore's default is deny, so client reads/writes to that collection are currently denied unless another matching rule exists elsewhere in the deployed ruleset.
- This is a safe starting position for protected content: it is not yet exposed by these rules.
- The current rules do not yet enable authenticated students to read protected lesson content.

Proposed rule to add after confirming the exact collection/document model:

```javascript
match /protectedContent/{contentId} {
  allow read: if request.auth != null;
  allow write: if false;
}
```

This would allow any signed-in Google/Firebase user to read protected content, consistent with the currently approved no-activation-key access model. It would not allow client-side writes. Content publishing would need a separate trusted/admin-only path.

Do not deploy this proposed rule until the final content schema and admin publishing workflow are reviewed. Also confirm that the Firebase Console rules shown by the owner are the complete deployed ruleset, not a partial excerpt.
