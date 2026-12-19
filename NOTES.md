
## 2026-12-19 — the book index must never be served as an answer (TOC route)

Symptom: a student asked about «الهمزة المتطرفة» in a book that has a lesson map and got
`الكتاب ده «اللغة العربية» ودروسه: • الدرس الأول … • الدرس الثاني اغلي من الذهب (ص 20–35) …`
i.e. the book's table of contents presented as the answer.

Cause: `bookHint()` returns `{kind:'lessonmap'}` for any book that has a `lessons:<book>` map,
and the chat handler replaced the whole answer with it whenever the question "looked in book"
or had no coverage. Every topic question in a mapped book became an index.

Fix (three places, marked TOC-ROUTE / TOC-ASK-ONLY / TOC-BLOCK):
1. `isTocAsk(q)` — the index is an answer only for an explicit index question
   (فهرس / محتويات الكتاب / قائمة الدروس / الدروس اللي في الكتاب / أبدأ منين …).
2. An explicit index question is routed to the index even when pages were found (TOC-ROUTE).
3. A topic question never gets a bare index: the honest refusal stays first, and the lesson
   list follows as a separate block after `— — —` (TOC-BLOCK).

Measured before/after (local arm, real index /tmp/xidx_noPre, Arabic prep3 + its 15-lesson map):
- topic question, index present: before = answer with ص 119/110 · after = same (unchanged)
- topic question, index missing: before = bare index as the answer · after = refusal + block
- index question: before = refusal + lesson line · after = the index, as asked
- off-book question: before = refusal · after = refusal + separate block

Test: `node tests/toc_route.test.mjs` — 4 assertions on the real worker code with a fixture
lesson map, so the branch actually executes (a dormant path is dead code that breaks silently).
Before the fix it fails 3 of 4; after it passes 4/4.

## 2026-12-19 — book names must come from the catalog, and a guard enforces it

The worker's `BOOKMETA` (grade, family, displayed title) is filled at build time. 36 of its titles
did not match `app/data/catalog.json`, including two that a student would read as a lie:
`الكمبيوتر وتكنولوجيا المعلومات والاتصالا` (cut mid-word) and the English ICT book showing the
Arabic name with no `(بالإنجليزية)`.

Fix: every title in `BOOKMETA` is now taken verbatim from the catalog (`s`). Grade and family are
untouched. 295 books, 0 mismatches.

Guard: `node tests/book_names.test.mjs [build]` — fails when any book id in `BOOKMETA` is missing
from the catalog, any catalog book is missing from `BOOKMETA`, or any title differs by a single
character. Before the fix: FAIL 36. After: PASS 295.

Any future build step that fills `/*BOOKMETA*/` must take the name from the catalog; if it emits
anything else, this test fails the build rather than shipping a wrong subject label.
