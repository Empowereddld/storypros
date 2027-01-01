# Story illustrations

Use the [Dan and Daria illustration guide](../../../docs/artwork/README.md) for reference pictures and review steps. Keep each story’s artwork under the `id` used in its content JSON.

    dan-and-the-paper-cut/slide-01.webp
    dan-and-the-paper-cut/vocab-calm.webp
    dan-and-the-paper-cut/joke-backyard.webp

`src/services/storyImages.ts` resolves files automatically. Check for a matching `.asset.json` before replacing a picture, since its hosted URL overrides a local file with the same name.
