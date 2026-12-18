# NEXORA

تطبيق مذاكرة للمنهج المصري: دروس مكتوبة بالكامل، أسئلة بتصحيح آلي، و«اسأل أي حاجة» بيجاوب من كتاب الوزارة نفسه وبيعرض الصفحة.

A study app for the Egyptian national curriculum. Lessons are written by hand, questions are graded in the app, and the ask-anything path answers **from the textbook itself**, showing the page it came from. The page number always comes from the book, never from a model.

## What is in here

| path | what it is |
|---|---|
| `VERSION` | the one place a version number lives. Every build path reads it. |
| `app/` | the web app that ships inside the APK: `app.js`, `styles.css`, `index.html`, the catalogue and the lesson index |
| `worker/` | the Cloudflare Worker that answers questions: `worker.src.js` is the source, `worker.build.js` is the generated bundle that gets deployed |
| `android/` | the thin WebView shell: manifest, resources, Java |
| `build.sh` | builds with no arguments, reading `VERSION` |
| `tests/` | the jsdom suite, the caret check, and the citation unit test |
| `tools/` | the generators that produced the lesson index and the printed-page map |

## Build

```bash
./build.sh
```

It reads `VERSION`, derives `versionCode` from it, injects `APP_VER` into `app.js`, regenerates the cache-buster, and **fails if the version in the artifact disagrees with `VERSION` or with the git tag**. Toolchain paths come from `NEXORA_SDK` (default `/tmp/sdk`): `aapt2`, `d8`, `android.jar`, `ecj.jar`.

Signing keys are **not** in this repository. CI supplies them as secrets.

## Tests

```bash
node tests/test.js          # the app suite
node tests/caretcheck.js    # every caret becomes a real exponent
node tests/cites.test.js    # a citation must be a verified substring of the page
```

## How the ask-anything path answers

1. The question is normalised (Arabic diacritics, alef/ya/ta-marbuta variants).
2. It is expanded, not translated: subject terms are looked up in a verified Arabic↔English glossary, so an Arabic question also searches the English term.
3. If the question is Arabic and the open book is printed in another language, **the Arabic edition of the same subject is searched and its page returned** — that is the same curriculum in the language the student reads.
4. The page is ranked from the book's own index, then re-ranked on the page text.
5. The answer is the passage plus its printed page number. An explanation is optional, requires a tap, and **must quote a sentence that is verified to appear in that page** — an explanation that cannot quote is discarded.

## Numbers

Measured on questions written the way a student writes them, not on phrases lifted from the index:

- all books: **25/35 = 71%**
- Arabic books: 14/16 = 88%
- books printed in another language: 11/19 = 58%
- Arabic science questions about foreign-language books, after the Arabic-edition fix: 18/20 = 90%

The four failures that remain on foreign-language books are Italian and French literature: an Arabic question about Italian literature has no answer in a library that has no Arabic Italian literature, and the app says so instead of guessing.
