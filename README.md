# PromptReel AI

A browser-based prompt-to-video studio built with React, TypeScript, Vite, Tailwind CSS, and Lucide.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Free demo mode works without an account or API key. Image generation uses Pollinations.ai; if an image cannot be loaded, the storyboard tries an Unsplash fallback and the video preview draws a local gradient instead.

## Create and edit

Enter an idea, choose an aspect ratio and visual style, then create a five-scene storyboard. Edit the narration and duration, reorder scenes, or ask for a new image. Projects and settings are saved in this browser's local storage.

For AI-written scripts, open **Settings** and add your own Gemini, Groq, or OpenRouter API key. Keys stay in this browser and are sent directly to the selected provider. Settings also lets you choose a narration language and an installed device voice, preview the voice, and adjust its speed. AI-written narration follows the selected language; the offline demo template remains English. Voice availability depends on the browser and operating system.

## Narration and export

The preview's narration control uses the device's Web Speech API; available voices depend on the operating system and browser. Browser `MediaRecorder` records the canvas and burned-in captions locally. **Speech synthesis audio is not exposed as a recordable browser media track**, so exported MP4/WebM files contain visuals and captions but not spoken audio. Export format depends on browser codec support; browsers without MP4 recording use WebM. Keep the tab open while the local render finishes.

Canvas recording and speech availability vary by browser. If a browser cannot export a canvas video, use a current desktop Chrome, Edge, or Safari release. Some mobile browsers require the preview to be played once before they allow recording.
