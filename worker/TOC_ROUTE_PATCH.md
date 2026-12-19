# TOC route — a book's index is never the answer to a topic question

**Symptom.** Ask about «الهمزة المتطرفة» in a book that has a lesson map and the app replies with
`الكتاب ده «اللغة العربية» ودروسه: • الدرس الأول … • الدرس الثاني اغلي من الذهب (ص 20–35) …` — the
table of contents presented as the answer.

**Cause.** `bookHint()` returns `{kind:'lessonmap'}` for any book with a `lessons:<book>` map, and the
chat handler replaced the whole answer with it whenever the question "looked in book" or had no
coverage. So every topic question in a mapped book became an index.

## Fix

### 1. detector (place before `lessonFor`)
```js
function isTocAsk(q) {
  /* the book's index is an answer ONLY when the student asks for the index */
  var t = " " + norm(q).replace(/\s+/g, " ") + " ";
  var W = ["فهرس", "فهرست", "محتويات الكتاب", "خريطة الكتاب", "قائمة الدروس", "الدروس اللي في الكتاب",
           "ايه الدروس", "الكتاب فيه ايه", "فيه ايه في الكتاب", "ابدأ منين", "ابدا منين", "نبدا منين",
           "منين ابدأ", "منين ابدا", "الوحدات والدروس", "دروس الكتاب", "عندك ايه دروس"];
  for (var i = 0; i < W.length; i++) if (t.indexOf(norm(W[i])) >= 0) return true;
  return false;
}
```

### 2. TOC-ROUTE — route an index question to the index even when pages were found
```js
if (refused || !ctx || isTocAsk(q)) {
  /* TOC-ROUTE: an explicit index question is answered with the index even when pages were found */
  var hint = await bookHint(env, bookId, q, picked, texts);
```

### 3. TOC-ASK-ONLY / TOC-BLOCK — replace the old unconditional replacement
```js
  var wantsToc = isTocAsk(q);
  if (hint && hint.text && hint.kind === 'lessonmap' && wantsToc) {
    /* TOC-ASK-ONLY: the student asked for the book's index, so the index is the answer */
    refused = false;
    answer = hint.text;
    if (hint.picked && hint.picked.length) picked = hint.picked;
  } else if (hint && hint.text && hint.kind === 'lessonmap') {
    /* TOC-BLOCK: a topic question is never answered with a table of contents: keep the honest
       refusal and put the lesson list BELOW it as a separate block. */
    refused = true;
    answer = refusalText(bookId, q);
    picked = [];
    try { var PTR0 = await crossPointer(env, bookId, q); if (PTR0) answer = answer + "\n\n" + PTR0; } catch (e) {}
    answer = answer + "\n\n— — —\n" + hint.text;
  } else if (looksInBook && hint && hint.text) {
```

## Measured before/after
Local arm, real index, Arabic prep-3 book with its 15-lesson map:

| case | before | after |
| --- | --- | --- |
| topic question, index present | answer citing ص 119/110 | same (unchanged) |
| topic question, index missing | **bare index as the answer** | honest refusal + separate block |
| explicit index question | refusal + one lesson line | the index, as asked |
| off-book question | refusal | refusal + separate block |

Test: `tests/toc_route.test.mjs` — 4 assertions on the real worker code with a fixture lesson map so
the branch actually executes. Old build: FAIL 3/4. Patched build: PASS 4/4.
