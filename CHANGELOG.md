# CHANGELOG

## 1.0.2 &mdash; 2026-12-17
* `STATUS_DENIED`, `STATUS_RESTRICTED` and `status()` document what Android answers: `STATUS_DENIED` when the user has restricted the app's background activity (Android 9+), else `STATUS_AVAILABLE`, and never `STATUS_RESTRICTED`. Documentation only. (WO-015)
* `configure()` documents what it does on Android for a background-restricted app (Android 9+): it still schedules the fetch, and from tsbackgroundfetch 4.1.2 the plugins' `configure()` passes `STATUS_DENIED` on. React Native's (after 4.5.1) and Capacitor's (after 8.2.0) resolve with it, and Cordova's rejects with it. Documentation only. (WO-015)
* `scheduleTask()`, `TaskConfig.periodic`, `configure()`'s `onTimeout` and `HeadlessEvent.timeout` document that on Android, from tsbackgroundfetch 4.1.2, `JobScheduler` runs a one-shot task again after it stops the task's run, so a one-shot task's timeout is not always its last event; `scheduleTask()` and `TaskConfig.periodic` add that `stop(taskId)` cancels that run. Documentation only. (WO-019)
* The `configure()` examples catch its rejection: each plugin's rejects on iOS when background fetch is unavailable, and Cordova's also on Android from tsbackgroundfetch 4.1.2 when the app is background-restricted. Documentation only. (WO-015)
* The `scheduleTask()` examples catch its rejection, which iOS gives when it refuses the task. Documentation only.

## 1.0.1 &mdash; 2026-11-13
* Loading the package no longer throws `ReferenceError: BackgroundFetch is not defined`. 1.0.0's JavaScript entry exported the `BackgroundFetch` class, which only exists as a type declaration. That broke any build that loads the package at run time, such as esbuild, Vite, or Babel or SWC compiling TypeScript one file at a time, when the source had a plain `import { … }` or `export { … } from` of these types. The package now ships only its type declarations (`dist/*.d.ts`, unchanged) and a JavaScript entry (`index.js`) with no code: it declares each exported name as `undefined`, so webpack and Node's ES module loader also accept a plain named import of these types.

## 1.0.0 &mdash; 2026-04-13
* Initial release: the shared TypeScript types of the Background Fetch SDK (`BackgroundFetchConfig`, `TaskConfig`, `HeadlessEvent`, `BackgroundFetchStatus`, `NetworkType` and the `BackgroundFetch` API), used by `react-native-background-fetch`, `@transistorsoft/capacitor-background-fetch` and `cordova-plugin-background-fetch`.
