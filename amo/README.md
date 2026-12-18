# VoiceNote 0.5.3 · Firefox desktop

Free and open source under MIT. No account, subscription, analytics, cloud API or external model fetch at runtime. Third-party licenses are included in vendor.

## Build for Mozilla reviewers

On Ubuntu 24.04 with Node 22+, curl, tar, zip and internet access, start in a fresh source tree. Run from the project root:

    node amo/build.mjs
    (cd amo-dist && zip -qr ../VoiceNote-0.5.3.zip .)

The first command verifies downloads against checksums.json. The second creates the upload ZIP with manifest.json at its root. No npm dependencies are installed for the build. Ignore the standalone distribution in extension/vendor. Only amo-dist is shipped.

The build uses the unmodified browser distribution of @xenova/transformers 2.17.2 from npm, including ONNX Runtime Web 1.14.0 WASM. The URLs and pinned model revision are in build.mjs. See THIRD_PARTY.md and vendor notices. No JavaScript or WebAssembly code is fetched at runtime.

## Review

Load amo-dist/manifest.json temporarily in Firefox 140+. Click the toolbar icon and pick a short Portuguese audio file, then click Transcrever. No login required. For the WhatsApp Web integration, sign into web.whatsapp.com, reload, play a voice note and open the message menu. Transcrever áudio appears below Baixar. The MAIN world script observes playback on detached audio players to associate a local blob URL with the selected message. Play starts local transcription by default. Disable it via the toolbar page. The menu can start and pause playback, which may mark the note as heard. Results remain inline until reload. Only the auto preference uses local extension storage. Audio is never sent to a server. Fallback file selection is available if a URL cannot be read.



Whisper Small weights are SHA-256 verified before packaging. Each ONNX file is bundled as numbered parts of up to 32 MiB. The worker reads them in order via fragments.js and weights.js from extension URLs only.

The store build uses gzip for model data only. Each ONNX fragment is checked against the original bytes after decompression during the build. The worker uses DecompressionStream locally. All executable files are unchanged by this compression step. Build on Linux with Node 24 from nodejs.org and install curl and tar with apt. Run node amo/build.mjs in a clean source directory. The resulting extension is in amo-dist.
