# SELF AWARE

A small browser VR / PC game. Low-poly humans know they are in a game and talk about it. You have a blade.

The gore is stylized: flat red cubes, flying blocky limbs and simple floor stains. It is not realistic gore.

## VR and PC mode

- On load, the game checks `navigator.xr.isSessionSupported('immersive-vr')`.
- If a VR headset is found, you can pick **Enter VR** or **Play on PC**.
- If no headset is found, the game goes to **PC mode** and says so.
- VR needs a secure page (HTTPS, like GitHub Pages) and a WebXR browser (Meta Quest Browser, Chrome/Edge with SteamVR, Wolvic...).

## Controls

**VR:** left thumbstick to move, trigger on either controller to swing. Haptic pulse on hit.

**PC:** WASD / arrows to move, mouse to look, click to swing, Shift to run, Esc to release the mouse.

## Run locally

```sh
python3 -m http.server 8080
```

Open http://127.0.0.1:8080/
