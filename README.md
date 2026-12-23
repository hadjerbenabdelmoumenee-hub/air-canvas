# ✋ Air Canvas

Draw in the air with your finger. Hand tracking runs in your browser.

## Gestures
| Gesture | Action |
|---|---|
| Index finger | Draw |
| Index and middle fingers | Move, or pick a color at the top |
| Open hand | Erase |

## How it works
MediaPipe Hand Landmarker finds 21 points on the hand in each video frame.
Simple distance rules turn them into gestures, and the pen position is
smoothed to reduce jitter. Video is processed on your device.

## Built with
HTML, CSS, JavaScript, Canvas and MediaPipe Tasks Vision

## Run it
Use a local server such as VS Code Live Server, then allow camera access.
An internet connection is needed to load the library and model.

## Limitations
- Tracks one hand
- Poor lighting and fast movement reduce accuracy
- Gesture rules can be confused by some hand angles.