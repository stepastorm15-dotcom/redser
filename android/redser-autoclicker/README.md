# Redser AutoClicker

Android project scaffold for a floating tap/swipe helper.

## Build
The GitHub Actions workflow `.github/workflows/build-redser-autoclicker.yml` builds a debug APK on GitHub-hosted runners. Run it from Actions → Build Redser AutoClicker APK, then download the `RedserAutoClicker-debug-apk` artifact.

## Current implementation status
This is an early scaffold, not a feature-complete autoclicker. It has a launcher screen, overlay permission flow, accessibility gesture service, floating bubble, basic panel, start/pause/close controls, and placeholder tap/swipe entries. Precise on-screen marker placement, per-action scheduling and timings, robust Shorts end/replay detection, and full device testing are still outstanding.

Android permissions for overlays and Accessibility must be enabled manually by the device owner.