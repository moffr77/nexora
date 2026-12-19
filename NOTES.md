# NEXORA — notes for whoever builds the next release

## versionCode must always increase

Every published APK carries an Android `versionCode`. A phone only installs an APK whose
`versionCode` is **greater** than the one already installed; anything lower is treated as a
downgrade and refused.

**v2.3.8 was published with `versionCode = 20308`** (the version name 2.3.8 was typed into the
code field). Every release after it used 239, 240, ... 246, which are all **lower** than 20308.

Consequences:
- Anyone who installed **v2.3.8** could not update to v2.3.9 ... v2.4.6. They had to uninstall
  and install again once.
- **v2.4.7 (versionCode 20309) fixes the sequence.** From here on, keep the codes above 20308
  and strictly increasing (20310, 20311, ...).

## Check before every publish

```
bash scripts/check_versioncodes.sh
```

It is committed in this repo (`scripts/check_versioncodes.sh`). It downloads every published APK from GitHub in publication order, reads the real `versionCode`
with `aapt2 dump badging`, prints the sequence and exits non-zero if any code is not greater
than the one before it. Run it before tagging a release and paste its output with the release
report.

## Build

```
cd /tmp/apk && ./build.sh <versionName> <versionCode>
```

The signing certificate SHA-256 must stay
`12debd5463fdcdc3a51f8317b54b6464fec28bf8521bf70724e46af99fcadc17`
(otherwise the APK will not install over an existing copy).
