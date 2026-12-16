import { BackgroundFetchStatus, NetworkType } from './types';
import { BackgroundFetchConfig, TaskConfig, HeadlessEvent } from './interfaces';

export { BackgroundFetchConfig, TaskConfig, HeadlessEvent, BackgroundFetchStatus, NetworkType };

/**
 * BackgroundFetch is a cross-platform module for receiving periodic callbacks while
 * your app is running in the background or terminated.
 *
 * ## How it works
 *
 * iOS and Android each expose a native background-execution mechanism:
 *
 * - **iOS** — The OS wakes your app at system-determined intervals (minimum ~15 min)
 *   via the `BGAppRefreshTask` API.  The exact timing is controlled by the OS based
 *   on usage patterns and battery state.
 * - **Android** — Uses `JobScheduler` (API 21+) or `AlarmManager` to schedule
 *   periodic callbacks.  Additional constraints (network, charging, idle) can be set
 *   via [[BackgroundFetchConfig]].
 *
 * ## Basic usage
 *
 * @example
 * ```ts
 * import BackgroundFetch from 'react-native-background-fetch';
 *
 * const status = await BackgroundFetch.configure({
 *   minimumFetchInterval: 15,
 * }, async (taskId) => {
 *   console.log('[BackgroundFetch] event received, taskId:', taskId);
 *   // ⚠️ You MUST call finish() when your task is complete.
 *   BackgroundFetch.finish(taskId);
 * }, (taskId) => {
 *   console.log('[BackgroundFetch] TIMEOUT, taskId:', taskId);
 *   BackgroundFetch.finish(taskId);
 * }).catch((reason) => {
 *   console.warn('[BackgroundFetch] configure() rejected:', reason);
 *   return BackgroundFetch.status();
 * });
 *
 * console.log('[BackgroundFetch] status:', status);
 * ```
 */
declare class BackgroundFetch {
  // ── Status constants ────────────────────────────────────────────────

  /**
   * Background fetch updates are unavailable and the user cannot enable them again.
   * For example, this status can occur when parental controls are in effect.
   * iOS only: Android never answers it.
   *
   * Value: `0`
   */
  static STATUS_RESTRICTED: BackgroundFetchStatus;

  /**
   * The user explicitly disabled background behavior for this app or for the whole system.
   *
   * On Android 9+, the user has restricted the app's background activity. From about a minute after
   * the app leaves the foreground, Android then runs none of its fetch events or scheduled tasks, and
   * it runs the ones it held as soon as the user lifts the restriction.
   *
   * Value: `1`
   */
  static STATUS_DENIED: BackgroundFetchStatus;

  /**
   * Background fetch is available and enabled.
   *
   * Value: `2`
   */
  static STATUS_AVAILABLE: BackgroundFetchStatus;

  // ── Network type constants ──────────────────────────────────────────

  /**
   * [Android only] No network constraint.  The task will run regardless of network state.
   *
   * Value: `0`
   */
  static NETWORK_TYPE_NONE: NetworkType;

  /**
   * [Android only] The task requires any active network connection.
   *
   * Value: `1`
   */
  static NETWORK_TYPE_ANY: NetworkType;

  /**
   * [Android only] The task requires an unmetered (e.g. Wi-Fi) network connection.
   *
   * Value: `2`
   */
  static NETWORK_TYPE_UNMETERED: NetworkType;

  /**
   * [Android only] The task requires a non-roaming network connection.
   *
   * Value: `3`
   */
  static NETWORK_TYPE_NOT_ROAMING: NetworkType;

  /**
   * [Android only] The task requires a cellular (mobile data) network connection.
   *
   * Value: `4`
   */
  static NETWORK_TYPE_CELLULAR: NetworkType;

  // ── Methods ─────────────────────────────────────────────────────────

  /**
   * Configure the plugin and begin listening for background-fetch events.
   *
   * Calling `configure` automatically starts background-fetch (equivalent to calling
   * [[start]] immediately after configuration).
   *
   * On Android, when the user has restricted the app's background activity (Android 9+), `configure`
   * still schedules the fetch, and from tsbackgroundfetch 4.1.2 [[status]] answers
   * [[BackgroundFetch.STATUS_DENIED]] (`1`). The plugins' `configure` passes that status on: React
   * Native's (after 4.5.1) and Capacitor's (after 8.2.0) resolve with it, and Cordova's rejects with
   * it. Earlier React Native and Capacitor releases resolve [[BackgroundFetch.STATUS_AVAILABLE]]
   * there: call [[status]] to read it once the app builds with tsbackgroundfetch 4.1.2 (React
   * Native 4.4.1+ and Capacitor 8.1.1+ pick it up through their `4.1.+` default).
   *
   * @param config  Plugin configuration options.
   * @param onEvent Callback fired when a background-fetch event is received.  The
   *   `taskId` string identifies which task fired — pass it to [[finish]] when done.
   * @param onTimeout Optional callback fired when the OS signals that remaining
   *   background time is about to expire.  Call [[finish]] immediately.  On Android, a
   *   one-shot task's timeout is not always its last event: when `JobScheduler` stopped the
   *   run, from tsbackgroundfetch 4.1.2 it runs the task again later (see [[scheduleTask]]).
   * @returns A `Promise` resolving to the current [[BackgroundFetchStatus]].
   *
   * @example
   * ```ts
   * const status = await BackgroundFetch.configure({
   *   minimumFetchInterval: 15,
   *   stopOnTerminate: false,   // Android
   *   startOnBoot: true,        // Android
   * }, async (taskId) => {
   *   console.log('[BackgroundFetch] event, taskId:', taskId);
   *   BackgroundFetch.finish(taskId);
   * }, (taskId) => {
   *   console.log('[BackgroundFetch] TIMEOUT, taskId:', taskId);
   *   BackgroundFetch.finish(taskId);
   * }).catch((reason) => {
   *   console.warn('[BackgroundFetch] configure() rejected:', reason);
   *   return BackgroundFetch.status();
   * });
   * ```
   */
  static configure(
    config: BackgroundFetchConfig,
    onEvent: (taskId: string) => void,
    onTimeout?: (taskId: string) => void
  ): Promise<BackgroundFetchStatus>;

  /**
   * Schedule a custom one-shot or periodic background task in addition to the default
   * fetch callback registered with [[configure]].
   *
   * Custom tasks fire the same `onEvent` callback registered in [[configure]], with
   * their unique `taskId`.  Use [[finish]] with that `taskId` to signal completion.
   *
   * On Android, when `JobScheduler` stops a one-shot task's run before you finish it, you get that
   * run's timeout. Finish it as usual: from tsbackgroundfetch 4.1.2, `JobScheduler` runs the task
   * again later and that run fires your `onEvent` callback (or, if the app has been terminated, your
   * headless task, when the task was scheduled with `stopOnTerminate: false` and
   * `enableHeadless: true`), so a one-shot task's timeout is not always its last event. To cancel
   * that run, call [[stop]] with the `taskId`.
   *
   * @param config  Task configuration, including a unique [[TaskConfig.taskId]] and
   *   a minimum [[TaskConfig.delay]] in milliseconds.
   * @returns A `Promise` resolving to `true` if the task was successfully scheduled.
   *
   * @example
   * ```ts
   * // Schedule a one-shot task to fire at least 5 seconds from now.
   * await BackgroundFetch.scheduleTask({
   *   taskId: 'com.foo.customtask',
   *   delay: 5000,
   *   forceAlarmManager: true,  // Android: bypass JobScheduler
   * }).catch((reason) => {
   *   console.warn('[BackgroundFetch] scheduleTask() rejected:', reason);
   * });
   *
   * // Schedule a periodic task to fire approximately every 10 minutes.
   * await BackgroundFetch.scheduleTask({
   *   taskId: 'com.foo.periodic',
   *   delay: 600000,
   *   periodic: true,
   * }).catch((reason) => {
   *   console.warn('[BackgroundFetch] scheduleTask() rejected:', reason);
   * });
   * ```
   */
  static scheduleTask(config: TaskConfig): Promise<boolean>;

  /**
   * Start subscribing to background-fetch events.
   *
   * `start` is automatically called by [[configure]].  Call it explicitly only if
   * you have previously called [[stop]].
   *
   * @returns A `Promise` resolving to the current [[BackgroundFetchStatus]].
   *
   * @example
   * ```ts
   * const status = await BackgroundFetch.start();
   * console.log('[BackgroundFetch] started, status:', status);
   * ```
   */
  static start(): Promise<BackgroundFetchStatus>;

  /**
   * Stop subscribing to background-fetch events.
   *
   * If a `taskId` is provided, only that specific task is cancelled.  If no `taskId`
   * is provided, *all* background-fetch and scheduled tasks are cancelled.
   *
   * @param taskId Optional identifier of the specific task to stop.
   * @returns A `Promise` resolving to `true` on success.
   *
   * @example
   * ```ts
   * // Stop all background-fetch events.
   * await BackgroundFetch.stop();
   *
   * // Stop a single scheduled task.
   * await BackgroundFetch.stop('com.foo.customtask');
   * ```
   */
  static stop(taskId?: string): Promise<boolean>;

  /**
   * Signal to the OS that your background task is complete.
   *
   * ⚠️ You **must** call `finish` within your `onEvent` callback.  Failure to call
   * `finish` will result in the OS throttling future background events for your app.
   * On iOS, your app may be terminated.
   *
   * @param taskId The identifier of the task that fired the event.  Obtained from
   *   the first argument of the `onEvent` callback in [[configure]], or from
   *   [[HeadlessEvent.taskId]] in a headless task.
   *
   * @example
   * ```ts
   * BackgroundFetch.configure({}, async (taskId) => {
   *   // ... do your work ...
   *   BackgroundFetch.finish(taskId);  // <-- required
   * }).catch((reason) => {
   *   console.warn('[BackgroundFetch] configure() rejected:', reason);
   * });
   * ```
   */
  static finish(taskId: string): void;

  /**
   * Query the current authorization status of the Background Fetch API.
   *
   * On Android, [[BackgroundFetch.STATUS_DENIED]] when the user has restricted the app's background
   * activity (Android 9+), and [[BackgroundFetch.STATUS_AVAILABLE]] otherwise: never
   * [[BackgroundFetch.STATUS_RESTRICTED]]. Before tsbackgroundfetch 4.1.2, Android answered
   * [[BackgroundFetch.STATUS_AVAILABLE]] always.
   *
   * @returns A `Promise` resolving to a [[BackgroundFetchStatus]] value.
   *
   * @example
   * ```ts
   * const status = await BackgroundFetch.status();
   * switch (status) {
   *   case BackgroundFetch.STATUS_RESTRICTED:
   *     console.log('Background fetch restricted (e.g. parental controls)');
   *     break;
   *   case BackgroundFetch.STATUS_DENIED:
   *     console.log('Background fetch disabled by user');
   *     break;
   *   case BackgroundFetch.STATUS_AVAILABLE:
   *     console.log('Background fetch is enabled');
   *     break;
   * }
   * ```
   */
  static status(callback?: (status: BackgroundFetchStatus) => void): Promise<BackgroundFetchStatus>;

  /**
   * [Android only] Register a function to execute when the app is terminated while
   * background-fetch events are still active.
   *
   * Requires [[AbstractConfig.stopOnTerminate]] `false` and
   * [[AbstractConfig.enableHeadless]] `true`.
   *
   * The headless task is executed in a separate JS context outside of React Native.
   * Avoid importing modules that depend on the React Native runtime.
   *
   * @param task An `async` function that receives a [[HeadlessEvent]] and returns a
   *   `Promise`.  Must call [[finish]] before resolving.
   *
   * @example
   * ```ts
   * // index.js — register at the app entry point, outside any component.
   * import BackgroundFetch from 'react-native-background-fetch';
   *
   * const BackgroundFetchHeadlessTask = async (event: HeadlessEvent) => {
   *   const taskId = event.taskId;
   *   const isTimeout = event.timeout;
   *
   *   if (isTimeout) {
   *     BackgroundFetch.finish(taskId);
   *     return;
   *   }
   *   console.log('[BackgroundFetch] headless event, taskId:', taskId);
   *   // ... perform your work ...
   *   BackgroundFetch.finish(taskId);
   * };
   *
   * BackgroundFetch.registerHeadlessTask(BackgroundFetchHeadlessTask);
   * ```
   */
  static registerHeadlessTask(task: (event: HeadlessEvent) => Promise<void>): void;
}

export default BackgroundFetch;
